package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
)

func handleLessonRequest(e *core.RequestEvent) error {
	videoID := e.Request.PathValue("videoId")
	if !videoIDPattern.MatchString(videoID) {
		return writeAPIError(e, http.StatusBadRequest, "That is not a valid YouTube video ID.")
	}

	query := e.Request.URL.Query()
	languageCode := query.Get("lang")
	if languageCode == "" {
		languageCode = defaultLanguageCode
	}
	language, ok := supportedLanguages[languageCode]
	if !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}
	cacheOnly := query.Get("cacheOnly") == "1"

	cachedRecord, err := findCachedLesson(e.App, videoID, language.Code)
	if err != nil {
		e.App.Logger().Warn("cached lesson lookup failed", "videoId", videoID, "language", language.Code, "error", err)
		return writeAPIError(e, http.StatusInternalServerError, "Could not read the cached lesson.")
	}
	if cachedRecord != nil {
		cachedRecord, err = touchCachedLesson(e.App, cachedRecord)
		if err != nil {
			e.App.Logger().Warn("cached lesson touch failed", "videoId", videoID, "language", language.Code, "error", err)
		}
		return e.JSON(http.StatusOK, cachedLessonResponse(cachedRecord))
	}
	if cacheOnly {
		return e.JSON(http.StatusNotFound, map[string]any{"cached": false, "error": "Not cached."})
	}

	ctx, cancel := context.WithTimeout(e.Request.Context(), lessonFetchTimeout)
	defer cancel()

	info, err := fetchYouTubeInfo(ctx, videoID)
	if err != nil {
		e.App.Logger().Warn("youtube info fetch failed", "videoId", videoID, "error", err)
		return writeAPIError(e, http.StatusBadGateway, "Could not reach YouTube for this video.")
	}

	choices := captionChoices(info, language)
	if len(choices) == 0 {
		return writeAPIError(e, http.StatusUnprocessableEntity, missingCaptionsMessage(info, language))
	}

	captions, captionSource, err := downloadFirstAvailableCaption(ctx, videoID, choices)
	if err != nil {
		e.App.Logger().Warn("caption download failed", "videoId", videoID, "language", language.Code, "error", err)
		if errors.Is(err, errYouTubeRateLimit) {
			return writeAPIError(e, http.StatusTooManyRequests, "YouTube rate-limited transcript downloads. Please try again in a moment.")
		}
		return writeAPIError(e, http.StatusBadGateway, "Could not download the transcript from YouTube.")
	}

	channel := info.Channel
	if channel == "" {
		channel = info.Uploader
	}

	response := lessonResponse{
		VideoID:       videoID,
		Title:         info.Title,
		Channel:       channel,
		Duration:      info.Duration,
		Language:      language.Name,
		LanguageCode:  language.Code,
		CaptionSource: captionSource,
		Captions:      captions,
		Cached:        false,
	}
	if err := saveCachedLesson(e.App, response); err != nil {
		e.App.Logger().Warn("cached lesson save failed", "videoId", videoID, "language", language.Code, "error", err)
	}

	return e.JSON(http.StatusOK, response)
}

func missingCaptionsMessage(info ytVideoInfo, language lessonLanguage) string {
	message := fmt.Sprintf("This video has no %s captions or auto-generated %s captions.", language.Name, language.Name)
	available := availableCaptionLanguages(info)
	if len(available) == 0 {
		return message
	}
	return fmt.Sprintf("%s Available captions: %s.", message, strings.Join(available, ", "))
}

func downloadFirstAvailableCaption(
	ctx context.Context,
	videoID string,
	choices []captionChoice,
) (json.RawMessage, string, error) {
	var lastErr error
	for _, choice := range choices {
		body, err := downloadCaptionJSON(ctx, videoID, choice)
		if err == nil {
			return body, choice.Source, nil
		}
		lastErr = err
	}
	return nil, "", lastErr
}

func fetchYouTubeInfo(ctx context.Context, videoID string) (ytVideoInfo, error) {
	watchURL := "https://www.youtube.com/watch?v=" + videoID
	cmd := exec.CommandContext(
		ctx,
		"yt-dlp",
		"--skip-download",
		"--dump-single-json",
		"--no-warnings",
		"--no-playlist",
		watchURL,
	)

	var stdout bytes.Buffer
	var stderr bytes.Buffer
	cmd.Stdout = &stdout
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		details := strings.TrimSpace(stderr.String())
		if details == "" {
			details = err.Error()
		}
		return ytVideoInfo{}, fmt.Errorf("yt-dlp: %s", details)
	}

	var info ytVideoInfo
	if err := json.Unmarshal(stdout.Bytes(), &info); err != nil {
		return ytVideoInfo{}, fmt.Errorf("decode yt-dlp output: %w", err)
	}
	return info, nil
}

func captionChoices(info ytVideoInfo, language lessonLanguage) []captionChoice {
	// Human-made subtitles are preferred; native auto-generated captions are the fallback.
	// Auto-translated tracks (tlang=...) are ignored because they do not match the spoken
	// audio and YouTube aggressively rate-limits them with HTTP 429.
	choices := make([]captionChoice, 0, 2)
	if trackLanguage, trackURL, ok := findJSON3Track(info.Subtitles, language, false); ok {
		choices = append(choices, captionChoice{Language: trackLanguage, Source: captionSourceManual, URL: trackURL})
	}
	if trackLanguage, trackURL, ok := findJSON3Track(info.AutomaticCaptions, language, true); ok {
		choices = append(choices, captionChoice{Language: trackLanguage, Source: captionSourceAuto, URL: trackURL})
	}
	return choices
}

func firstUsableJSON3URL(formats []ytCaptionFormat, skipAutoTranslated bool) (string, bool) {
	for _, format := range formats {
		isJSON3 := format.Ext == "json3" && format.URL != ""
		if !isJSON3 {
			continue
		}
		if skipAutoTranslated && isAutoTranslatedURL(format.URL) {
			continue
		}
		return format.URL, true
	}
	return "", false
}

func findJSON3Track(tracks map[string][]ytCaptionFormat, language lessonLanguage, skipAutoTranslated bool) (string, string, bool) {
	for _, trackLanguage := range languageTrackKeys(tracks, language) {
		if trackURL, ok := firstUsableJSON3URL(tracks[trackLanguage], skipAutoTranslated); ok {
			return trackLanguage, trackURL, true
		}
	}
	return "", "", false
}

func isAutoTranslatedURL(rawURL string) bool {
	parsed, err := url.Parse(rawURL)
	if err != nil {
		return false
	}
	return parsed.Query().Get("tlang") != ""
}

func availableCaptionLanguages(info ytVideoInfo) []string {
	seen := make(map[string]struct{})
	addFrom := func(tracks map[string][]ytCaptionFormat, skipAutoTranslated bool) {
		for tag, formats := range tracks {
			if _, ok := firstUsableJSON3URL(formats, skipAutoTranslated); !ok {
				continue
			}
			base := baseLanguageCode(tag)
			if lang, ok := supportedLanguages[base]; ok {
				seen[lang.Name] = struct{}{}
			}
		}
	}

	addFrom(info.Subtitles, false)
	addFrom(info.AutomaticCaptions, true)

	names := make([]string, 0, len(seen))
	for name := range seen {
		names = append(names, name)
	}
	sort.Strings(names)
	return names
}

func languageTrackKeys(tracks map[string][]ytCaptionFormat, language lessonLanguage) []string {
	keys := make([]string, 0, len(tracks))
	for key := range tracks {
		if isLanguageTag(key, language.Code) {
			keys = append(keys, key)
		}
	}

	sort.Slice(keys, func(i, j int) bool {
		leftRank := languageTrackRank(keys[i], language)
		rightRank := languageTrackRank(keys[j], language)
		if leftRank != rightRank {
			return leftRank < rightRank
		}
		return keys[i] < keys[j]
	})
	return keys
}

func baseLanguageCode(tag string) string {
	return strings.SplitN(strings.ToLower(tag), "-", 2)[0]
}

func isLanguageTag(tag string, languageCode string) bool {
	return baseLanguageCode(tag) == languageCode
}

func languageTrackRank(tag string, language lessonLanguage) int {
	lowerTag := strings.ToLower(tag)
	for index, preferred := range language.PreferredTags {
		if lowerTag == preferred {
			return index
		}
	}
	return len(language.PreferredTags)
}

func downloadCaptionJSON(ctx context.Context, videoID string, caption captionChoice) (json.RawMessage, error) {
	var directErr error
	if caption.URL != "" {
		body, err := downloadCaptionURL(ctx, caption.URL)
		if err == nil {
			return body, nil
		}
		if ctx.Err() != nil {
			return nil, err
		}
		directErr = err
	}

	body, err := downloadCaptionWithYtDlp(ctx, videoID, caption)
	if err == nil {
		return body, nil
	}

	directWasRateLimited := directErr != nil && errors.Is(directErr, errYouTubeRateLimit)
	fallbackWasRateLimited := errors.Is(err, errYouTubeRateLimit)
	if directWasRateLimited && !fallbackWasRateLimited {
		return nil, fmt.Errorf("%w: %v", errYouTubeRateLimit, err)
	}
	return nil, err
}

// captionHTTPClient dials IPv6 addresses first. YouTube rate-limits caption
// downloads from IPv4 networks, so container deployments on IPv6-enabled
// Docker networks must prefer IPv6 even when the resolver lists IPv4 first.
var captionHTTPClient = &http.Client{
	Transport: &http.Transport{
		Proxy:               http.ProxyFromEnvironment,
		ForceAttemptHTTP2:   true,
		DialContext:         dialPreferIPv6,
		TLSHandshakeTimeout: 10 * time.Second,
	},
}

func dialPreferIPv6(ctx context.Context, _, addr string) (net.Conn, error) {
	host, port, err := net.SplitHostPort(addr)
	if err != nil {
		return nil, err
	}
	dialer := &net.Dialer{Timeout: 10 * time.Second}
	if ip := net.ParseIP(host); ip != nil {
		return dialer.DialContext(ctx, "tcp", addr)
	}

	addresses, err := net.DefaultResolver.LookupIPAddr(ctx, host)
	if err != nil {
		return nil, err
	}
	ipv6 := make([]net.IPAddr, 0, len(addresses))
	ipv4 := make([]net.IPAddr, 0, len(addresses))
	for _, address := range addresses {
		if address.IP.To4() == nil {
			ipv6 = append(ipv6, address)
		} else {
			ipv4 = append(ipv4, address)
		}
	}

	var lastErr error
	for _, address := range append(ipv6, ipv4...) {
		conn, err := dialer.DialContext(ctx, "tcp", net.JoinHostPort(address.IP.String(), port))
		if err == nil {
			return conn, nil
		}
		lastErr = err
	}
	if lastErr == nil {
		lastErr = fmt.Errorf("no addresses found for %s", host)
	}
	return nil, lastErr
}

func downloadCaptionURL(ctx context.Context, captionURL string) (json.RawMessage, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, captionURL, nil)
	if err != nil {
		return nil, err
	}

	resp, err := captionHTTPClient.Do(req)
	if err != nil {
		return nil, err
	}
	defer resp.Body.Close()

	if resp.StatusCode == http.StatusTooManyRequests {
		return nil, fmt.Errorf("%w: HTTP 429", errYouTubeRateLimit)
	}
	if resp.StatusCode != http.StatusOK {
		return nil, fmt.Errorf("caption URL returned HTTP %d", resp.StatusCode)
	}

	body, err := io.ReadAll(io.LimitReader(resp.Body, maxCaptionBytes))
	if err != nil {
		return nil, err
	}
	if len(bytes.TrimSpace(body)) == 0 || !json.Valid(body) {
		return nil, fmt.Errorf("downloaded subtitle is not valid JSON")
	}
	return json.RawMessage(body), nil
}

func downloadCaptionWithYtDlp(ctx context.Context, videoID string, caption captionChoice) (json.RawMessage, error) {
	// YouTube rate-limits caption downloads from IPv4 networks, so try IPv6
	// first and fall back to yt-dlp's default resolution when IPv6 is absent.
	body, ipv6Err := runCaptionYtDlp(ctx, videoID, caption, true)
	if ipv6Err == nil {
		return body, nil
	}
	if ctx.Err() != nil {
		return nil, ipv6Err
	}

	body, fallbackErr := runCaptionYtDlp(ctx, videoID, caption, false)
	if fallbackErr == nil {
		return body, nil
	}
	if errors.Is(ipv6Err, errYouTubeRateLimit) && !errors.Is(fallbackErr, errYouTubeRateLimit) {
		return nil, ipv6Err
	}
	return nil, fallbackErr
}

func runCaptionYtDlp(ctx context.Context, videoID string, caption captionChoice, forceIPv6 bool) (json.RawMessage, error) {
	tempDir, err := os.MkdirTemp("", "kijk-caption-*")
	if err != nil {
		return nil, err
	}
	defer os.RemoveAll(tempDir)

	args := []string{
		"--skip-download",
		"--no-warnings",
		"--no-playlist",
		"--sub-langs", caption.Language,
		"--sub-format", "json3",
		"-o", filepath.Join(tempDir, "%(id)s"),
	}
	if forceIPv6 {
		args = append(args, "--force-ipv6")
	}
	if caption.Source == captionSourceManual {
		args = append(args, "--write-subs")
	} else {
		args = append(args, "--write-auto-subs")
	}
	args = append(args, "https://www.youtube.com/watch?v="+videoID)

	cmd := exec.CommandContext(ctx, "yt-dlp", args...)
	var stderr bytes.Buffer
	cmd.Stderr = &stderr

	if err := cmd.Run(); err != nil {
		details := strings.TrimSpace(stderr.String())
		if details == "" {
			details = err.Error()
		}
		if strings.Contains(details, "HTTP Error 429") {
			return nil, fmt.Errorf("%w: yt-dlp subtitle download: %s", errYouTubeRateLimit, details)
		}
		return nil, fmt.Errorf("yt-dlp subtitle download: %s", details)
	}

	entries, err := os.ReadDir(tempDir)
	if err != nil {
		return nil, err
	}

	for _, entry := range entries {
		if entry.IsDir() || !strings.HasSuffix(entry.Name(), ".json3") {
			continue
		}
		body, err := os.ReadFile(filepath.Join(tempDir, entry.Name()))
		if err != nil {
			return nil, err
		}
		if !json.Valid(body) {
			return nil, fmt.Errorf("downloaded subtitle is not valid JSON")
		}
		return json.RawMessage(body), nil
	}

	return nil, fmt.Errorf("yt-dlp did not write a json3 subtitle file")
}

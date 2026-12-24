package main

import (
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"io"
	"net/http"
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
	"regexp"
	"sort"
	"strings"
	"time"

	"github.com/pocketbase/pocketbase/core"
)

const (
	lessonFetchTimeout  = 60 * time.Second
	defaultLanguageCode = "en"
)

var (
	videoIDPattern      = regexp.MustCompile(`^[A-Za-z0-9_-]{11}$`)
	errYouTubeRateLimit = errors.New("youtube rate limited caption download")
)

type lessonLanguage struct {
	Code          string
	Name          string
	PreferredTags []string
}

var supportedLanguages = map[string]lessonLanguage{
	"zh": {
		Code:          "zh",
		Name:          "Chinese",
		PreferredTags: []string{"zh", "zh-orig", "zh-hans", "zh-cn", "zh-sg", "zh-hant", "zh-tw", "zh-hk"},
	},
	"nl": {
		Code:          "nl",
		Name:          "Dutch",
		PreferredTags: []string{"nl", "nl-orig", "nl-nl", "nl-be"},
	},
	"en": {
		Code:          "en",
		Name:          "English",
		PreferredTags: []string{"en", "en-orig", "en-us", "en-gb"},
	},
}

type ytCaptionFormat struct {
	Ext string `json:"ext"`
	URL string `json:"url"`
}

type ytVideoInfo struct {
	ID                string                       `json:"id"`
	Title             string                       `json:"title"`
	Channel           string                       `json:"channel"`
	Uploader          string                       `json:"uploader"`
	Duration          float64                      `json:"duration"`
	Subtitles         map[string][]ytCaptionFormat `json:"subtitles"`
	AutomaticCaptions map[string][]ytCaptionFormat `json:"automatic_captions"`
}

type captionChoice struct {
	Language string
	Source   string
	URL      string
}

type lessonResponse struct {
	VideoID       string          `json:"videoId"`
	Title         string          `json:"title"`
	Channel       string          `json:"channel"`
	Duration      float64         `json:"duration"`
	Language      string          `json:"language"`
	LanguageCode  string          `json:"languageCode"`
	CaptionSource string          `json:"captionSource"`
	Captions      json.RawMessage `json:"captions"`
	Cached        bool            `json:"cached"`
}

func handleLessonRequest(e *core.RequestEvent) error {
	videoID := e.Request.PathValue("videoId")
	if !videoIDPattern.MatchString(videoID) {
		return writeLessonError(e, http.StatusBadRequest, "That is not a valid YouTube video ID.")
	}

	query := e.Request.URL.Query()
	languageCode := query.Get("lang")
	if languageCode == "" {
		languageCode = defaultLanguageCode
	}
	language, ok := supportedLanguages[languageCode]
	if !ok {
		return writeLessonError(e, http.StatusBadRequest, "Unsupported language.")
	}
	cacheOnly := query.Get("cacheOnly") == "1"

	cachedRecord, err := findCachedLesson(e.App, videoID, language.Code)
	if err != nil {
		e.App.Logger().Warn("cached lesson lookup failed", "videoId", videoID, "language", language.Code, "error", err)
		return writeLessonError(e, http.StatusInternalServerError, "Could not read the cached lesson.")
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
		return writeLessonError(e, http.StatusBadGateway, "Could not reach YouTube for this video.")
	}

	choices := captionChoices(info, language)
	if len(choices) == 0 {
		message := fmt.Sprintf("This video has no %s captions or auto-generated %s captions.", language.Name, language.Name)
		if available := availableCaptionLanguages(info); len(available) > 0 {
			message = fmt.Sprintf("%s Available captions: %s.", message, strings.Join(available, ", "))
		}
		return writeLessonError(e, http.StatusUnprocessableEntity, message)
	}

	var captions json.RawMessage
	var captionSource string
	var downloadErr error
	for _, choice := range choices {
		body, err := downloadCaptionJSON(ctx, videoID, choice)
		if err == nil {
			captions = body
			captionSource = choice.Source
			downloadErr = nil
			break
		}
		downloadErr = err
	}

	if downloadErr != nil {
		e.App.Logger().Warn("caption download failed", "videoId", videoID, "language", language.Code, "error", downloadErr)
		if errors.Is(downloadErr, errYouTubeRateLimit) {
			return writeLessonError(e, http.StatusTooManyRequests, "YouTube rate-limited transcript downloads. Please try again in a moment.")
		}
		return writeLessonError(e, http.StatusBadGateway, "Could not download the transcript from YouTube.")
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

func writeLessonError(e *core.RequestEvent, status int, message string) error {
	return e.JSON(status, map[string]string{"error": message})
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
		choices = append(choices, captionChoice{Language: trackLanguage, Source: "manual captions", URL: trackURL})
	}
	if trackLanguage, trackURL, ok := findJSON3Track(info.AutomaticCaptions, language, true); ok {
		choices = append(choices, captionChoice{Language: trackLanguage, Source: "auto captions", URL: trackURL})
	}
	return choices
}

func findJSON3Track(tracks map[string][]ytCaptionFormat, language lessonLanguage, skipAutoTranslated bool) (string, string, bool) {
	for _, trackLanguage := range languageTrackKeys(tracks, language) {
		for _, format := range tracks[trackLanguage] {
			if format.Ext != "json3" || format.URL == "" {
				continue
			}
			if skipAutoTranslated && isAutoTranslatedURL(format.URL) {
				continue
			}
			return trackLanguage, format.URL, true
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
			hasValidJSON3 := false
			for _, format := range formats {
				if format.Ext != "json3" || format.URL == "" {
					continue
				}
				if skipAutoTranslated && isAutoTranslatedURL(format.URL) {
					continue
				}
				hasValidJSON3 = true
				break
			}
			if !hasValidJSON3 {
				continue
			}
			base := strings.SplitN(strings.ToLower(tag), "-", 2)[0]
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

func isLanguageTag(tag string, languageCode string) bool {
	base := strings.SplitN(strings.ToLower(tag), "-", 2)[0]
	return base == languageCode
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
	if directErr != nil && errors.Is(directErr, errYouTubeRateLimit) && !errors.Is(err, errYouTubeRateLimit) {
		return nil, fmt.Errorf("%w: %v", errYouTubeRateLimit, err)
	}
	return nil, err
}

func downloadCaptionURL(ctx context.Context, captionURL string) (json.RawMessage, error) {
	req, err := http.NewRequestWithContext(ctx, http.MethodGet, captionURL, nil)
	if err != nil {
		return nil, err
	}

	resp, err := http.DefaultClient.Do(req)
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

	body, err := io.ReadAll(io.LimitReader(resp.Body, 20<<20))
	if err != nil {
		return nil, err
	}
	if len(bytes.TrimSpace(body)) == 0 || !json.Valid(body) {
		return nil, fmt.Errorf("downloaded subtitle is not valid JSON")
	}
	return json.RawMessage(body), nil
}

func downloadCaptionWithYtDlp(ctx context.Context, videoID string, caption captionChoice) (json.RawMessage, error) {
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
	if caption.Source == "manual captions" {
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

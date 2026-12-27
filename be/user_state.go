package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"math"
	"net/http"
	"strings"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
)

type preferencesPayload struct {
	LanguageCode string `json:"languageCode"`
}

type savedWordPayload struct {
	Key   string `json:"key"`
	Word  string `json:"word"`
	Gloss string `json:"gloss"`
}

type studyStatePayload struct {
	SavedWords  []savedWordPayload `json:"savedWords"`
	Stops       []*float64         `json:"stops"`
	CurrentTime float64            `json:"currentTime"`
}

func emptyStudyState() studyStatePayload {
	return studyStatePayload{
		SavedWords:  []savedWordPayload{},
		Stops:       make([]*float64, maxStudyStops),
		CurrentTime: 0,
	}
}

func roundMillis(value float64) float64 {
	return math.Round(value*1000) / 1000
}

func sanitizeStudyState(input studyStatePayload) studyStatePayload {
	seen := make(map[string]struct{}, len(input.SavedWords))
	words := make([]savedWordPayload, 0, len(input.SavedWords))
	for _, w := range input.SavedWords {
		if w.Key == "" || w.Word == "" {
			continue
		}
		if _, exists := seen[w.Key]; exists {
			continue
		}
		seen[w.Key] = struct{}{}
		words = append(words, savedWordPayload{
			Key:   w.Key,
			Word:  w.Word,
			Gloss: w.Gloss,
		})
	}

	stops := make([]*float64, maxStudyStops)
	limit := len(input.Stops)
	if limit > maxStudyStops {
		limit = maxStudyStops
	}
	for i := 0; i < limit; i++ {
		if input.Stops[i] == nil {
			continue
		}
		v := *input.Stops[i]
		if math.IsNaN(v) || math.IsInf(v, 0) || v < 0 {
			continue
		}
		rounded := roundMillis(v)
		stops[i] = &rounded
	}

	currentTime := input.CurrentTime
	if math.IsNaN(currentTime) || math.IsInf(currentTime, 0) || currentTime < 0 {
		currentTime = 0
	} else {
		currentTime = roundMillis(currentTime)
	}

	return studyStatePayload{
		SavedWords:  words,
		Stops:       stops,
		CurrentTime: currentTime,
	}
}

func isStudyStateEmpty(state studyStatePayload) bool {
	if len(state.SavedWords) > 0 || state.CurrentTime > 0 {
		return false
	}
	for _, stop := range state.Stops {
		if stop != nil {
			return false
		}
	}
	return true
}

func getPreferredLanguage(app core.App) (string, error) {
	record, err := app.FindFirstRecordByFilter(
		appPreferencesCollection,
		"key = {:key}",
		dbx.Params{"key": preferredLanguagePrefKey},
	)
	if errors.Is(err, sql.ErrNoRows) {
		return defaultLanguageCode, nil
	}
	if err != nil {
		return "", err
	}

	code := strings.TrimSpace(record.GetString("value"))
	if _, ok := supportedLanguages[code]; !ok {
		return defaultLanguageCode, nil
	}
	return code, nil
}

func savePreferredLanguage(app core.App, languageCode string) error {
	record, err := app.FindFirstRecordByFilter(
		appPreferencesCollection,
		"key = {:key}",
		dbx.Params{"key": preferredLanguagePrefKey},
	)
	if err != nil && !errors.Is(err, sql.ErrNoRows) {
		return err
	}

	if record == nil {
		collection, err := app.FindCollectionByNameOrId(appPreferencesCollection)
		if err != nil {
			return err
		}
		record = core.NewRecord(collection)
		record.Set("key", preferredLanguagePrefKey)
	}

	record.Set("value", languageCode)
	return app.Save(record)
}

func findStudyStateRecord(app core.App, videoID string, languageCode string) (*core.Record, error) {
	record, err := app.FindFirstRecordByFilter(
		studyStatesCollection,
		"videoId = {:videoId} && languageCode = {:languageCode}",
		dbx.Params{"videoId": videoID, "languageCode": languageCode},
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return record, err
}

func loadStudyState(app core.App, videoID string, languageCode string) (studyStatePayload, error) {
	record, err := findStudyStateRecord(app, videoID, languageCode)
	if err != nil {
		return emptyStudyState(), err
	}
	if record == nil {
		return emptyStudyState(), nil
	}

	var words []savedWordPayload
	_ = record.UnmarshalJSONField("savedWords", &words)

	var stops []*float64
	_ = record.UnmarshalJSONField("stops", &stops)

	return sanitizeStudyState(studyStatePayload{
		SavedWords:  words,
		Stops:       stops,
		CurrentTime: record.GetFloat("currentTime"),
	}), nil
}

func saveStudyState(app core.App, videoID string, languageCode string, state studyStatePayload) (studyStatePayload, error) {
	sanitized := sanitizeStudyState(state)

	existing, err := findStudyStateRecord(app, videoID, languageCode)
	if err != nil {
		return sanitized, err
	}

	if isStudyStateEmpty(sanitized) {
		if existing != nil {
			if err := app.Delete(existing); err != nil {
				return sanitized, err
			}
		}
		return sanitized, nil
	}

	record := existing
	if record == nil {
		collection, err := app.FindCollectionByNameOrId(studyStatesCollection)
		if err != nil {
			return sanitized, err
		}
		record = core.NewRecord(collection)
		record.Set("videoId", videoID)
		record.Set("languageCode", languageCode)
	}

	record.Set("savedWords", sanitized.SavedWords)
	record.Set("stops", sanitized.Stops)
	record.Set("currentTime", sanitized.CurrentTime)

	if err := app.Save(record); err != nil {
		return sanitized, err
	}
	return sanitized, nil
}

func handleGetPreferencesRequest(e *core.RequestEvent) error {
	languageCode, err := getPreferredLanguage(e.App)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not load preferences.")
	}
	return e.JSON(http.StatusOK, preferencesPayload{LanguageCode: languageCode})
}

func handlePutPreferencesRequest(e *core.RequestEvent) error {
	body := http.MaxBytesReader(e.Response, e.Request.Body, 4096)
	var payload preferencesPayload
	if err := json.NewDecoder(body).Decode(&payload); err != nil {
		return writeAPIError(e, http.StatusBadRequest, "Invalid preferences payload.")
	}

	code := strings.TrimSpace(strings.ToLower(payload.LanguageCode))
	if _, ok := supportedLanguages[code]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	if err := savePreferredLanguage(e.App, code); err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not save preferences.")
	}
	return e.JSON(http.StatusOK, preferencesPayload{LanguageCode: code})
}

func handleGetStudyStateRequest(e *core.RequestEvent) error {
	videoID := e.Request.PathValue("videoId")
	if !videoIDPattern.MatchString(videoID) {
		return writeAPIError(e, http.StatusBadRequest, "Invalid YouTube video ID.")
	}

	lang := strings.TrimSpace(strings.ToLower(e.Request.URL.Query().Get("lang")))
	if _, ok := supportedLanguages[lang]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	state, err := loadStudyState(e.App, videoID, lang)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not load study state.")
	}
	return e.JSON(http.StatusOK, state)
}

func handlePutStudyStateRequest(e *core.RequestEvent) error {
	videoID := e.Request.PathValue("videoId")
	if !videoIDPattern.MatchString(videoID) {
		return writeAPIError(e, http.StatusBadRequest, "Invalid YouTube video ID.")
	}

	lang := strings.TrimSpace(strings.ToLower(e.Request.URL.Query().Get("lang")))
	if _, ok := supportedLanguages[lang]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	body := http.MaxBytesReader(e.Response, e.Request.Body, maxStudyStateRequestBytes)
	var payload studyStatePayload
	if err := json.NewDecoder(body).Decode(&payload); err != nil {
		return writeAPIError(e, http.StatusBadRequest, "Invalid study state payload.")
	}

	saved, err := saveStudyState(e.App, videoID, lang, payload)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not save study state.")
	}
	return e.JSON(http.StatusOK, saved)
}

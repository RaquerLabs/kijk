package main

import (
	"database/sql"
	"encoding/json"
	"errors"
	"net/http"
	"strings"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
)

type flashcardSessionPayload struct {
	Queue []string `json:"queue"`
	Index int      `json:"index"`
}

func emptyFlashcardSession() flashcardSessionPayload {
	return flashcardSessionPayload{Queue: []string{}, Index: 0}
}

func sanitizeFlashcardSession(input flashcardSessionPayload) flashcardSessionPayload {
	queue := make([]string, 0, len(input.Queue))
	for _, key := range input.Queue {
		if key == "" {
			continue
		}
		queue = append(queue, key)
	}

	index := input.Index
	if index < 0 {
		index = 0
	}
	if index > len(queue) {
		index = len(queue)
	}

	return flashcardSessionPayload{Queue: queue, Index: index}
}

func isFlashcardSessionEmpty(session flashcardSessionPayload) bool {
	return len(session.Queue) == 0
}

func findFlashcardSessionRecord(app core.App, languageCode string) (*core.Record, error) {
	record, err := app.FindFirstRecordByFilter(
		flashcardSessionsCollection,
		"languageCode = {:languageCode}",
		dbx.Params{"languageCode": languageCode},
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return record, err
}

func loadFlashcardSession(app core.App, languageCode string) (flashcardSessionPayload, error) {
	record, err := findFlashcardSessionRecord(app, languageCode)
	if err != nil {
		return emptyFlashcardSession(), err
	}
	if record == nil {
		return emptyFlashcardSession(), nil
	}

	var session flashcardSessionPayload
	_ = record.UnmarshalJSONField("session", &session)
	return sanitizeFlashcardSession(session), nil
}

func saveFlashcardSession(app core.App, languageCode string, session flashcardSessionPayload) (flashcardSessionPayload, error) {
	sanitized := sanitizeFlashcardSession(session)

	existing, err := findFlashcardSessionRecord(app, languageCode)
	if err != nil {
		return sanitized, err
	}

	if isFlashcardSessionEmpty(sanitized) {
		if existing != nil {
			if err := app.Delete(existing); err != nil {
				return sanitized, err
			}
		}
		return sanitized, nil
	}

	record := existing
	if record == nil {
		collection, err := app.FindCollectionByNameOrId(flashcardSessionsCollection)
		if err != nil {
			return sanitized, err
		}
		record = core.NewRecord(collection)
		record.Set("languageCode", languageCode)
	}

	record.Set("session", sanitized)
	if err := app.Save(record); err != nil {
		return sanitized, err
	}
	return sanitized, nil
}

func handleGetFlashcardSessionRequest(e *core.RequestEvent) error {
	lang := strings.TrimSpace(strings.ToLower(e.Request.PathValue("lang")))
	if _, ok := supportedLanguages[lang]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	session, err := loadFlashcardSession(e.App, lang)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not load the flashcard session.")
	}
	return e.JSON(http.StatusOK, session)
}

func handlePutFlashcardSessionRequest(e *core.RequestEvent) error {
	lang := strings.TrimSpace(strings.ToLower(e.Request.PathValue("lang")))
	if _, ok := supportedLanguages[lang]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	body := http.MaxBytesReader(e.Response, e.Request.Body, maxFlashcardSessionBytes)
	var payload flashcardSessionPayload
	if err := json.NewDecoder(body).Decode(&payload); err != nil {
		return writeAPIError(e, http.StatusBadRequest, "Invalid flashcard session payload.")
	}

	saved, err := saveFlashcardSession(e.App, lang, payload)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not save the flashcard session.")
	}
	return e.JSON(http.StatusOK, saved)
}

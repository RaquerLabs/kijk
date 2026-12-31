package main

import (
	"encoding/json"
	"math"
	"net/http"
	"sort"

	"github.com/pocketbase/pocketbase/core"
)

type wordReviewPayload struct {
	IntervalDays float64 `json:"intervalDays"`
	DueAt        float64 `json:"dueAt"`
	CorrectCount int     `json:"correctCount"`
	WrongCount   int     `json:"wrongCount"`
	Score        int     `json:"score"`
}

type savedWordPayload struct {
	Key          string            `json:"key"`
	Word         string            `json:"word"`
	Gloss        string            `json:"gloss"`
	LanguageCode string            `json:"languageCode"`
	Review       wordReviewPayload `json:"review"`
}

func sanitizeWordReview(review wordReviewPayload) wordReviewPayload {
	sanitized := wordReviewPayload{
		IntervalDays: review.IntervalDays,
		DueAt:        review.DueAt,
		CorrectCount: review.CorrectCount,
		WrongCount:   review.WrongCount,
		Score:        review.Score,
	}
	if math.IsNaN(sanitized.IntervalDays) || math.IsInf(sanitized.IntervalDays, 0) || sanitized.IntervalDays < 0 {
		sanitized.IntervalDays = 0
	}
	if math.IsNaN(sanitized.DueAt) || math.IsInf(sanitized.DueAt, 0) || sanitized.DueAt < 0 {
		sanitized.DueAt = 0
	}
	if sanitized.CorrectCount < 0 {
		sanitized.CorrectCount = 0
	}
	if sanitized.WrongCount < 0 {
		sanitized.WrongCount = 0
	}
	if sanitized.Score < 0 {
		sanitized.Score = 0
	}
	return sanitized
}

func savedWordIdentity(word savedWordPayload) string {
	return word.LanguageCode + "\x00" + word.Key
}

type savedWordsPayload struct {
	Words []savedWordPayload `json:"words"`
}

func sanitizeSavedWords(input []savedWordPayload) []savedWordPayload {
	seen := make(map[string]struct{}, len(input))
	words := make([]savedWordPayload, 0, len(input))

	for _, word := range input {
		if word.Key == "" || word.Word == "" {
			continue
		}
		if _, supported := supportedLanguages[word.LanguageCode]; !supported {
			continue
		}
		identity := savedWordIdentity(word)
		if _, exists := seen[identity]; exists {
			continue
		}
		seen[identity] = struct{}{}
		words = append(words, savedWordPayload{
			Key:          word.Key,
			Word:         word.Word,
			Gloss:        word.Gloss,
			LanguageCode: word.LanguageCode,
			Review:       sanitizeWordReview(word.Review),
		})
	}

	return words
}

func loadSavedWords(app core.App) ([]savedWordPayload, error) {
	records, err := app.FindAllRecords(savedWordsCollection)
	if err != nil {
		return nil, err
	}

	sort.SliceStable(records, func(i, j int) bool {
		return records[i].GetInt("position") < records[j].GetInt("position")
	})

	words := make([]savedWordPayload, 0, len(records))
	for _, record := range records {
		words = append(words, savedWordPayload{
			Key:          record.GetString("key"),
			Word:         record.GetString("word"),
			Gloss:        record.GetString("gloss"),
			LanguageCode: record.GetString("languageCode"),
			Review: wordReviewPayload{
				IntervalDays: record.GetFloat("intervalDays"),
				DueAt:        record.GetFloat("dueAt"),
				CorrectCount: record.GetInt("correctCount"),
				WrongCount:   record.GetInt("wrongCount"),
				Score:        record.GetInt("score"),
			},
		})
	}

	return words, nil
}

func saveSavedWords(app core.App, input []savedWordPayload) ([]savedWordPayload, error) {
	sanitized := sanitizeSavedWords(input)

	err := app.RunInTransaction(func(txApp core.App) error {
		collection, err := txApp.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return err
		}

		existing, err := txApp.FindAllRecords(savedWordsCollection)
		if err != nil {
			return err
		}

		byIdentity := make(map[string]*core.Record, len(existing))
		for _, record := range existing {
			identity := savedWordIdentity(savedWordPayload{
				Key:          record.GetString("key"),
				LanguageCode: record.GetString("languageCode"),
			})
			byIdentity[identity] = record
		}

		kept := make(map[string]struct{}, len(sanitized))
		for index, word := range sanitized {
			identity := savedWordIdentity(word)
			kept[identity] = struct{}{}
			record := byIdentity[identity]
			if record == nil {
				record = core.NewRecord(collection)
				record.Set("key", word.Key)
				record.Set("languageCode", word.LanguageCode)
			}
			record.Set("word", word.Word)
			record.Set("gloss", word.Gloss)
			record.Set("position", index)
			record.Set("intervalDays", word.Review.IntervalDays)
			record.Set("dueAt", word.Review.DueAt)
			record.Set("correctCount", word.Review.CorrectCount)
			record.Set("wrongCount", word.Review.WrongCount)
			record.Set("score", word.Review.Score)
			if err := txApp.Save(record); err != nil {
				return err
			}
		}

		for identity, record := range byIdentity {
			if _, ok := kept[identity]; ok {
				continue
			}
			if err := txApp.Delete(record); err != nil {
				return err
			}
		}

		return nil
	})

	if err != nil {
		return sanitized, err
	}
	return sanitized, nil
}

func handleGetSavedWordsRequest(e *core.RequestEvent) error {
	words, err := loadSavedWords(e.App)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not load saved words.")
	}
	return e.JSON(http.StatusOK, savedWordsPayload{Words: words})
}

func handlePutSavedWordsRequest(e *core.RequestEvent) error {
	body := http.MaxBytesReader(e.Response, e.Request.Body, maxSavedWordsRequestBytes)
	var payload savedWordsPayload
	if err := json.NewDecoder(body).Decode(&payload); err != nil {
		return writeAPIError(e, http.StatusBadRequest, "Invalid saved words payload.")
	}

	saved, err := saveSavedWords(e.App, payload.Words)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not save words.")
	}
	return e.JSON(http.StatusOK, savedWordsPayload{Words: saved})
}

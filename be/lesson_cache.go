package main

import (
	"database/sql"
	"errors"
	"net/http"
	"sort"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
	"github.com/pocketbase/pocketbase/tools/types"
)

const (
	cachedLessonCollection = "cached_lessons"
	cachedLessonIndexSQL   = "CREATE UNIQUE INDEX `idx_cached_lessons_video_language` ON `cached_lessons` (`videoId`, `languageCode`)"
)

type cachedVideoSummary struct {
	VideoID       string  `json:"videoId"`
	LanguageCode  string  `json:"languageCode"`
	Language      string  `json:"language"`
	Title         string  `json:"title"`
	Channel       string  `json:"channel"`
	Duration      float64 `json:"duration"`
	CaptionSource string  `json:"captionSource"`
	LastAccessed  string  `json:"lastAccessedAt"`
}

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(cachedLessonCollection); err == nil {
			return nil
		}

		collection := core.NewCollection(core.CollectionTypeBase, cachedLessonCollection)
		collection.Fields.Add(
			&core.TextField{Name: "videoId", Required: true, Max: 32},
			&core.TextField{Name: "languageCode", Required: true, Max: 8},
			&core.TextField{Name: "language", Required: true, Max: 32},
			&core.TextField{Name: "title", Required: true, Max: 500},
			&core.TextField{Name: "channel", Max: 500},
			&core.NumberField{Name: "duration"},
			&core.TextField{Name: "captionSource", Max: 64},
			&core.JSONField{Name: "captions", Required: true, MaxSize: 20 << 20},
			&core.DateField{Name: "lastAccessedAt", Required: true},
		)
		collection.Indexes = []string{cachedLessonIndexSQL}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(cachedLessonCollection)
		if err != nil {
			return err
		}
		return app.Delete(collection)
	})
}

func findCachedLesson(app core.App, videoID string, languageCode string) (*core.Record, error) {
	record, err := app.FindFirstRecordByFilter(
		cachedLessonCollection,
		"videoId = {:videoId} && languageCode = {:languageCode}",
		dbx.Params{"videoId": videoID, "languageCode": languageCode},
	)
	if errors.Is(err, sql.ErrNoRows) {
		return nil, nil
	}
	return record, err
}

func cachedLessonResponse(record *core.Record) lessonResponse {
	return lessonResponse{
		VideoID:       record.GetString("videoId"),
		Title:         record.GetString("title"),
		Channel:       record.GetString("channel"),
		Duration:      record.GetFloat("duration"),
		Language:      record.GetString("language"),
		LanguageCode:  record.GetString("languageCode"),
		CaptionSource: record.GetString("captionSource"),
		Captions:      []byte(record.GetString("captions")),
		Cached:        true,
	}
}

func touchCachedLesson(app core.App, record *core.Record) (*core.Record, error) {
	record.Set("lastAccessedAt", types.NowDateTime())
	if err := app.Save(record); err != nil {
		return record, err
	}
	return record, nil
}

func saveCachedLesson(app core.App, lesson lessonResponse) error {
	collection, err := app.FindCollectionByNameOrId(cachedLessonCollection)
	if err != nil {
		return err
	}

	record := core.NewRecord(collection)
	record.Set("videoId", lesson.VideoID)
	record.Set("languageCode", lesson.LanguageCode)
	record.Set("language", lesson.Language)
	record.Set("title", lesson.Title)
	record.Set("channel", lesson.Channel)
	record.Set("duration", lesson.Duration)
	record.Set("captionSource", lesson.CaptionSource)
	record.Set("captions", string(lesson.Captions))
	record.Set("lastAccessedAt", types.NowDateTime())

	return app.Save(record)
}

func handleCachedVideosRequest(e *core.RequestEvent) error {
	records, err := e.App.FindAllRecords(cachedLessonCollection)
	if err != nil {
		return writeLessonError(e, http.StatusInternalServerError, "Could not read the cached videos.")
	}

	sort.Slice(records, func(i, j int) bool {
		return records[i].GetDateTime("lastAccessedAt").After(records[j].GetDateTime("lastAccessedAt"))
	})

	videos := make([]cachedVideoSummary, 0, len(records))
	for _, record := range records {
		videos = append(videos, cachedVideoSummary{
			VideoID:       record.GetString("videoId"),
			LanguageCode:  record.GetString("languageCode"),
			Language:      record.GetString("language"),
			Title:         record.GetString("title"),
			Channel:       record.GetString("channel"),
			Duration:      record.GetFloat("duration"),
			CaptionSource: record.GetString("captionSource"),
			LastAccessed:  record.GetDateTime("lastAccessedAt").Time().UTC().Format(time.RFC3339),
		})
	}

	return e.JSON(http.StatusOK, map[string]any{"videos": videos})
}

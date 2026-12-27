package main

import (
	"context"
	"database/sql"
	"errors"
	"net/http"
	"strings"
	"time"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/tools/types"
)

type cachedVideoRow struct {
	VideoID       string         `db:"videoId"`
	LanguageCode  string         `db:"languageCode"`
	Language      string         `db:"language"`
	Title         string         `db:"title"`
	Channel       string         `db:"channel"`
	Duration      float64        `db:"duration"`
	CaptionSource string         `db:"captionSource"`
	LastAccessed  types.DateTime `db:"lastAccessedAt"`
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
	existing, err := findCachedLesson(app, lesson.VideoID, lesson.LanguageCode)
	if err != nil {
		return err
	}

	record := existing
	if record == nil {
		collection, err := app.FindCollectionByNameOrId(cachedLessonCollection)
		if err != nil {
			return err
		}
		record = core.NewRecord(collection)
	}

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

func queryCachedVideoSummaries(ctx context.Context, db dbx.Builder, languageCode string) ([]cachedVideoSummary, error) {
	// Project only summary columns so listing cached videos never loads multi-MB caption blobs.
	var rows []cachedVideoRow
	q := db.Select(
		"videoId",
		"languageCode",
		"language",
		"title",
		"channel",
		"duration",
		"captionSource",
		"lastAccessedAt",
	).From(cachedLessonCollection)

	if languageCode != "" {
		q = q.Where(dbx.HashExp{"languageCode": languageCode})
	}

	err := q.OrderBy("lastAccessedAt DESC").
		WithContext(ctx).
		All(&rows)
	if err != nil {
		return nil, err
	}

	videos := make([]cachedVideoSummary, 0, len(rows))
	for _, row := range rows {
		videos = append(videos, cachedVideoSummary{
			VideoID:       row.VideoID,
			LanguageCode:  row.LanguageCode,
			Language:      row.Language,
			Title:         row.Title,
			Channel:       row.Channel,
			Duration:      row.Duration,
			CaptionSource: row.CaptionSource,
			LastAccessed:  row.LastAccessed.Time().UTC().Format(time.RFC3339),
		})
	}
	return videos, nil
}

func handleCachedVideosRequest(e *core.RequestEvent) error {
	languageCode := strings.TrimSpace(e.Request.URL.Query().Get("lang"))
	videos, err := queryCachedVideoSummaries(e.Request.Context(), e.App.DB(), languageCode)
	if err != nil {
		return writeAPIError(e, http.StatusInternalServerError, "Could not read the cached videos.")
	}
	return e.JSON(http.StatusOK, map[string]any{"videos": videos})
}

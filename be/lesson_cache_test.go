package main

import (
	"context"
	"testing"

	"github.com/pocketbase/dbx"
	_ "modernc.org/sqlite"
)

func TestQueryCachedVideoSummariesOrdersByLastAccessedWithoutCaptions(t *testing.T) {
	db, err := dbx.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open in-memory sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	_, err = db.NewQuery(`
		CREATE TABLE cached_lessons (
			id TEXT PRIMARY KEY DEFAULT ('r'||lower(hex(randomblob(7)))) NOT NULL,
			videoId TEXT NOT NULL,
			languageCode TEXT NOT NULL,
			language TEXT NOT NULL,
			title TEXT NOT NULL,
			channel TEXT NOT NULL,
			duration NUMERIC NOT NULL,
			captionSource TEXT NOT NULL,
			captions JSON DEFAULT NULL,
			lastAccessedAt TEXT NOT NULL
		);

		INSERT INTO cached_lessons (videoId, languageCode, language, title, channel, duration, captionSource, lastAccessedAt) VALUES
			('older123456', 'nl', 'Dutch', 'Older video', 'Channel A', 90, 'auto captions', '2026-12-24 10:00:00.000Z'),
			('newer123456', 'zh', 'Chinese', 'Newer video', 'Channel B', 180, 'manual captions', '2026-12-25 03:30:00.000Z');
	`).Execute()
	if err != nil {
		t.Fatalf("seed cached_lessons: %v", err)
	}

	got, err := queryCachedVideoSummaries(context.Background(), db, "")
	if err != nil {
		t.Fatalf("queryCachedVideoSummaries: %v", err)
	}
	if len(got) != 2 {
		t.Fatalf("expected 2 cached videos, got %d", len(got))
	}
	if got[0].VideoID != "newer123456" || got[1].VideoID != "older123456" {
		t.Fatalf("expected newest video first, got %+v", got)
	}
	if got[0].LastAccessed != "2026-12-25T03:30:00Z" {
		t.Fatalf("expected RFC3339 lastAccessedAt, got %q", got[0].LastAccessed)
	}

	gotZh, err := queryCachedVideoSummaries(context.Background(), db, "zh")
	if err != nil {
		t.Fatalf("queryCachedVideoSummaries(zh): %v", err)
	}
	if len(gotZh) != 1 || gotZh[0].VideoID != "newer123456" {
		t.Fatalf("expected only zh video, got %+v", gotZh)
	}

	gotNl, err := queryCachedVideoSummaries(context.Background(), db, "nl")
	if err != nil {
		t.Fatalf("queryCachedVideoSummaries(nl): %v", err)
	}
	if len(gotNl) != 1 || gotNl[0].VideoID != "older123456" {
		t.Fatalf("expected only nl video, got %+v", gotNl)
	}

	gotEn, err := queryCachedVideoSummaries(context.Background(), db, "en")
	if err != nil {
		t.Fatalf("queryCachedVideoSummaries(en): %v", err)
	}
	if len(gotEn) != 0 {
		t.Fatalf("expected 0 en videos, got %+v", gotEn)
	}
}

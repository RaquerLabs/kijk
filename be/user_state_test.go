package main

import (
	"testing"

	"github.com/pocketbase/pocketbase/core"
	_ "github.com/pocketbase/pocketbase/migrations"
)

func newMigratedTestApp(t *testing.T) core.App {
	t.Helper()
	app := core.NewBaseApp(core.BaseAppConfig{
		DataDir: t.TempDir(),
	})
	if err := app.Bootstrap(); err != nil {
		t.Fatalf("bootstrap app: %v", err)
	}
	t.Cleanup(func() { _ = app.ResetBootstrapState() })

	runner := core.NewMigrationsRunner(app, core.AppMigrations)
	if _, err := runner.Up(); err != nil {
		t.Fatalf("migrate up: %v", err)
	}
	return app
}

func TestPreferredLanguagePersistence(t *testing.T) {
	app := newMigratedTestApp(t)

	got, err := getPreferredLanguage(app)
	if err != nil {
		t.Fatalf("getPreferredLanguage default: %v", err)
	}
	if got != defaultLanguageCode {
		t.Fatalf("expected default %q, got %q", defaultLanguageCode, got)
	}

	if err := savePreferredLanguage(app, "zh"); err != nil {
		t.Fatalf("savePreferredLanguage(zh): %v", err)
	}
	got, err = getPreferredLanguage(app)
	if err != nil {
		t.Fatalf("getPreferredLanguage after zh: %v", err)
	}
	if got != "zh" {
		t.Fatalf("expected zh, got %q", got)
	}

	// Updating overwrites the single preference record cleanly
	if err := savePreferredLanguage(app, "nl"); err != nil {
		t.Fatalf("savePreferredLanguage(nl): %v", err)
	}
	got, err = getPreferredLanguage(app)
	if err != nil {
		t.Fatalf("getPreferredLanguage after nl: %v", err)
	}
	if got != "nl" {
		t.Fatalf("expected nl, got %q", got)
	}
}

func TestStudyStatePersistence(t *testing.T) {
	app := newMigratedTestApp(t)

	empty, err := loadStudyState(app, "dQw4w9WgXcQ", "zh")
	if err != nil {
		t.Fatalf("loadStudyState empty: %v", err)
	}
	if len(empty.SavedWords) != 0 || len(empty.Stops) != maxStudyStops || empty.CurrentTime != 0 {
		t.Fatalf("unexpected empty study state: %+v", empty)
	}

	s1 := 4.25
	s4 := 18.7564
	neg := -5.0
	stops := make([]*float64, maxStudyStops)
	stops[0] = &neg
	stops[1] = &s1
	stops[4] = &s4

	_, err = saveStudyState(app, "dQw4w9WgXcQ", "zh", studyStatePayload{
		SavedWords: []savedWordPayload{
			{Key: "你好", Word: "你好", Gloss: "hello"},
			{Key: "你好", Word: "你好", Gloss: "duplicate"},
			{Key: "", Word: "invalid", Gloss: "skip"},
		},
		Stops:       stops,
		CurrentTime: 32.1234,
	})
	if err != nil {
		t.Fatalf("saveStudyState: %v", err)
	}

	loaded, err := loadStudyState(app, "dQw4w9WgXcQ", "zh")
	if err != nil {
		t.Fatalf("loadStudyState: %v", err)
	}
	if len(loaded.SavedWords) != 1 || loaded.SavedWords[0].Key != "你好" {
		t.Fatalf("expected deduplicated saved words, got %+v", loaded.SavedWords)
	}
	if loaded.Stops[0] != nil || loaded.Stops[1] == nil || *loaded.Stops[1] != 4.25 || loaded.Stops[4] == nil || *loaded.Stops[4] != 18.756 {
		t.Fatalf("unexpected sanitized stops: %+v", loaded.Stops)
	}
	if loaded.CurrentTime != 32.123 {
		t.Fatalf("expected rounded currentTime 32.123, got %v", loaded.CurrentTime)
	}

	// Isolated per language
	otherLang, err := loadStudyState(app, "dQw4w9WgXcQ", "nl")
	if err != nil {
		t.Fatalf("loadStudyState other lang: %v", err)
	}
	if len(otherLang.SavedWords) != 0 || otherLang.CurrentTime != 0 {
		t.Fatalf("expected empty state for other language, got %+v", otherLang)
	}

	// Saving an empty state deletes the database row cleanly
	if _, err := saveStudyState(app, "dQw4w9WgXcQ", "zh", emptyStudyState()); err != nil {
		t.Fatalf("saveStudyState empty delete: %v", err)
	}
	rec, err := findStudyStateRecord(app, "dQw4w9WgXcQ", "zh")
	if err != nil {
		t.Fatalf("findStudyStateRecord after delete: %v", err)
	}
	if rec != nil {
		t.Fatalf("expected study state record to be deleted when empty")
	}
}

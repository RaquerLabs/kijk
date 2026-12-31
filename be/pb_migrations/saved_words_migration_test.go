package pb_migrations

import (
	"testing"

	"github.com/pocketbase/pocketbase/core"
	_ "github.com/pocketbase/pocketbase/migrations"
)

func newTestApp(t *testing.T) core.App {
	t.Helper()
	app := core.NewBaseApp(core.BaseAppConfig{DataDir: t.TempDir()})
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

func TestSavedWordsMigrationCopiesLegacyWordList(t *testing.T) {
	app := newTestApp(t)

	if err := restoreLegacyStudyStateWords(app); err != nil {
		t.Fatalf("restore legacy field: %v", err)
	}

	studyStates, err := app.FindCollectionByNameOrId("study_states")
	if err != nil {
		t.Fatalf("find study_states: %v", err)
	}
	legacy := core.NewRecord(studyStates)
	legacy.Set("videoId", "dQw4w9WgXcQ")
	legacy.Set("languageCode", "nl")
	legacy.Set("savedWords", []map[string]string{
		{"key": "hallo", "word": "hallo", "gloss": "hello"},
	})
	if err := app.Save(legacy); err != nil {
		t.Fatalf("save legacy record: %v", err)
	}

	wordsCollection, err := app.FindCollectionByNameOrId(savedWordsCollection)
	if err != nil {
		t.Fatalf("find saved_words: %v", err)
	}
	if err := copyLegacySavedWords(app, wordsCollection); err != nil {
		t.Fatalf("copyLegacySavedWords: %v", err)
	}

	records, err := app.FindAllRecords(savedWordsCollection)
	if err != nil {
		t.Fatalf("find saved_words records: %v", err)
	}
	if len(records) != 1 || records[0].GetString("key") != "hallo" || records[0].GetString("gloss") != "hello" {
		t.Fatalf("expected legacy word to be copied, got %+v", records)
	}
}

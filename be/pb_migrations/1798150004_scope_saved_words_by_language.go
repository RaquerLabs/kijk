package pb_migrations

import (
	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const (
	fallbackSavedWordsLanguage  = "en"
	preferredLanguagePreference = "preferred_language"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		if collection.Fields.GetByName("languageCode") == nil {
			collection.Fields.Add(&core.TextField{Name: "languageCode", Max: 8})
		}
		collection.RemoveIndex("idx_saved_words_key")
		collection.AddIndex("idx_saved_words_language_key", true, "languageCode, key", "")

		if err := app.Save(collection); err != nil {
			return err
		}

		return backfillSavedWordLanguages(app, preferredSavedWordsLanguage(app))
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		collection.RemoveIndex("idx_saved_words_language_key")
		collection.Fields.RemoveByName("languageCode")
		collection.AddIndex("idx_saved_words_key", true, "key", "")

		return app.Save(collection)
	})
}

// Words saved before the language split have no language; attribute them to the
// language the learner had selected so they stay visible instead of disappearing.
func backfillSavedWordLanguages(app core.App, languageCode string) error {
	records, err := app.FindAllRecords(savedWordsCollection)
	if err != nil {
		return err
	}

	for _, record := range records {
		if record.GetString("languageCode") != "" {
			continue
		}
		record.Set("languageCode", languageCode)
		if err := app.Save(record); err != nil {
			return err
		}
	}

	return nil
}

func preferredSavedWordsLanguage(app core.App) string {
	record, err := app.FindFirstRecordByFilter(
		appPreferencesCollection,
		"key = {:key}",
		dbx.Params{"key": preferredLanguagePreference},
	)
	if err != nil || record == nil {
		return fallbackSavedWordsLanguage
	}

	code := record.GetString("value")
	if code == "" {
		return fallbackSavedWordsLanguage
	}
	return code
}

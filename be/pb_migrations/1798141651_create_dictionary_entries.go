package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const dictionaryEntriesCollection = "dictionary_entries"

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(dictionaryEntriesCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(dictionaryEntriesCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/dictionary/* routes.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "lang", Required: true, Max: 8},
			&core.TextField{Name: "word", Required: true, Max: 64},
			&core.TextField{Name: "gloss", Required: true, Max: 500},
			&core.TextField{Name: "pos", Max: 64},
			&core.TextField{Name: "ipa", Max: 128},
			&core.TextField{Name: "lemma", Max: 64},
			&core.TextField{Name: "note", Max: 500},
			&core.TextField{Name: "also", Max: 2000},
		)
		collection.AddIndex("idx_dictionary_entries_lang_word", true, "lang, word", "")

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(dictionaryEntriesCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

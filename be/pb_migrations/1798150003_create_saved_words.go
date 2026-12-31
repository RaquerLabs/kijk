package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const savedWordsCollection = "saved_words"

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(savedWordsCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(savedWordsCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/words.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "key", Required: true, Max: 500},
			&core.TextField{Name: "word", Required: true, Max: 500},
			&core.TextField{Name: "gloss", Max: 8000},
			&core.TextField{Name: "languageCode", Required: true, Max: 8},
			&core.NumberField{Name: "position"},
		)
		collection.AddIndex("idx_saved_words_language_key", true, "languageCode, key", "")

		if err := app.Save(collection); err != nil {
			return err
		}

		if err := copyLegacySavedWords(app, collection); err != nil {
			return err
		}

		// Replay position and stop slots stay per video; words no longer do.
		return dropLegacyStudyStateWords(app)
	}, func(app core.App) error {
		if err := restoreLegacyStudyStateWords(app); err != nil {
			return err
		}

		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

type legacySavedWord struct {
	Key   string `json:"key"`
	Word  string `json:"word"`
	Gloss string `json:"gloss"`
}

// Copy words saved before the global word list existed so they are not lost on upgrade.
func copyLegacySavedWords(app core.App, collection *core.Collection) error {
	studyStates, err := app.FindCollectionByNameOrId("study_states")
	if err != nil {
		return nil
	}

	records, err := app.FindAllRecords(studyStates)
	if err != nil {
		return err
	}

	seen := make(map[string]struct{})
	position := 0

	for _, record := range records {
		languageCode := record.GetString("languageCode")

		var words []legacySavedWord
		if err := record.UnmarshalJSONField("savedWords", &words); err != nil {
			continue
		}

		for _, word := range words {
			if word.Key == "" || word.Word == "" || languageCode == "" {
				continue
			}
			identity := languageCode + "\x00" + word.Key
			if _, exists := seen[identity]; exists {
				continue
			}
			seen[identity] = struct{}{}

			saved := core.NewRecord(collection)
			saved.Set("key", word.Key)
			saved.Set("word", word.Word)
			saved.Set("gloss", word.Gloss)
			saved.Set("languageCode", languageCode)
			saved.Set("position", position)
			if err := app.Save(saved); err != nil {
				return err
			}
			position++
		}
	}

	return nil
}

func dropLegacyStudyStateWords(app core.App) error {
	studyStates, err := app.FindCollectionByNameOrId("study_states")
	if err != nil || studyStates.Fields.GetByName("savedWords") == nil {
		return nil
	}

	studyStates.Fields.RemoveByName("savedWords")
	return app.Save(studyStates)
}

func restoreLegacyStudyStateWords(app core.App) error {
	studyStates, err := app.FindCollectionByNameOrId("study_states")
	if err != nil || studyStates.Fields.GetByName("savedWords") != nil {
		return nil
	}

	studyStates.Fields.Add(&core.JSONField{Name: "savedWords", MaxSize: 1 << 20})
	return app.Save(studyStates)
}

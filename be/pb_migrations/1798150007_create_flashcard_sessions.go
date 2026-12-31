package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const (
	flashcardSessionsCollection = "flashcard_sessions"
	maxFlashcardSessionBytes    = 1 << 20
)

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(flashcardSessionsCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(flashcardSessionsCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/flashcards/*.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "languageCode", Required: true, Max: 8},
			&core.JSONField{Name: "session", MaxSize: maxFlashcardSessionBytes},
		)
		collection.AddIndex("idx_flashcard_sessions_language", true, "languageCode", "")

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(flashcardSessionsCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

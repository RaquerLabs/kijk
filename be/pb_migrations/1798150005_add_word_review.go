package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

var savedWordReviewFields = []string{"intervalDays", "dueAt", "correctCount", "wrongCount"}

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		for _, name := range savedWordReviewFields {
			if collection.Fields.GetByName(name) != nil {
				continue
			}
			collection.Fields.Add(&core.NumberField{Name: name})
		}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		for _, name := range savedWordReviewFields {
			collection.Fields.RemoveByName(name)
		}

		return app.Save(collection)
	})
}

package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
	m.Register(func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		if collection.Fields.GetByName("score") == nil {
			collection.Fields.Add(&core.NumberField{Name: "score"})
		}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(savedWordsCollection)
		if err != nil {
			return nil
		}

		collection.Fields.RemoveByName("score")
		return app.Save(collection)
	})
}

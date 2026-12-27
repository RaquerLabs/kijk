package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const appPreferencesCollection = "app_preferences"

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(appPreferencesCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(appPreferencesCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/preferences.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "key", Required: true, Max: 64},
			&core.TextField{Name: "value", Required: true, Max: 500},
		)
		collection.AddIndex("idx_app_preferences_key", true, "key", "")

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(appPreferencesCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

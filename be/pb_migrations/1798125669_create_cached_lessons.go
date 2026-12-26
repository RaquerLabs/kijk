package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const (
	cachedLessonsCollection = "cached_lessons"
	maxCachedCaptionBytes   = 20 << 20
)

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(cachedLessonsCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(cachedLessonsCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/* routes.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "videoId", Required: true, Max: 32},
			&core.TextField{Name: "languageCode", Required: true, Max: 8},
			&core.TextField{Name: "language", Required: true, Max: 32},
			&core.TextField{Name: "title", Required: true, Max: 500},
			&core.TextField{Name: "channel", Max: 500},
			&core.NumberField{Name: "duration"},
			&core.TextField{Name: "captionSource", Max: 64},
			&core.JSONField{Name: "captions", Required: true, MaxSize: maxCachedCaptionBytes},
			&core.DateField{Name: "lastAccessedAt", Required: true},
		)
		collection.AddIndex("idx_cached_lessons_video_language", true, "videoId, languageCode", "")

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(cachedLessonsCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

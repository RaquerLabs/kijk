package pb_migrations

import (
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
)

const (
	studyStatesCollection = "study_states"
	maxSavedWordsBytes    = 1 << 20
	maxStudyStopsBytes    = 64 << 10
)

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(studyStatesCollection); err == nil {
			return nil
		}

		collection := core.NewBaseCollection(studyStatesCollection)

		// Keep PocketBase's direct REST API superuser-only; clients use /api/kijk/study/*.
		collection.ListRule = nil
		collection.ViewRule = nil
		collection.CreateRule = nil
		collection.UpdateRule = nil
		collection.DeleteRule = nil

		collection.Fields.Add(
			&core.TextField{Name: "videoId", Required: true, Max: 32},
			&core.TextField{Name: "languageCode", Required: true, Max: 8},
			&core.JSONField{Name: "savedWords", MaxSize: maxSavedWordsBytes},
			&core.JSONField{Name: "stops", MaxSize: maxStudyStopsBytes},
			&core.NumberField{Name: "currentTime"},
		)
		collection.AddIndex("idx_study_states_video_language", true, "videoId, languageCode", "")

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(studyStatesCollection)
		if err != nil {
			return nil
		}
		return app.Delete(collection)
	})
}

package main

import (
	"log"
	"os"
	"path/filepath"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
	"github.com/pocketbase/pocketbase/plugins/migratecmd"
	"github.com/pocketbase/pocketbase/tools/osutils"

	_ "be/pb_migrations"
)

func main() {
	app := pocketbase.New()

	// Keep migrations next to pb_data regardless of the working directory (air vs `go run`).
	migrationsDir := filepath.Join(app.DataDir(), "..", "pb_migrations")
	migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
		Dir:          migrationsDir,
		TemplateLang: migratecmd.TemplateLangGo,
		// Auto-generate Go migrations on Dashboard schema edits during local development.
		Automigrate: osutils.IsProbablyGoRun() || app.IsDev(),
	})

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		se.Router.GET("/api/kijk/lesson/{videoId}", handleLessonRequest)
		se.Router.GET("/api/kijk/videos", handleCachedVideosRequest)
		se.Router.GET("/api/kijk/preferences", handleGetPreferencesRequest)
		se.Router.PUT("/api/kijk/preferences", handlePutPreferencesRequest)
		se.Router.GET("/api/kijk/study/{videoId}", handleGetStudyStateRequest)
		se.Router.PUT("/api/kijk/study/{videoId}", handlePutStudyStateRequest)
		se.Router.GET("/api/kijk/words", handleGetSavedWordsRequest)
		se.Router.PUT("/api/kijk/words", handlePutSavedWordsRequest)
		se.Router.GET("/api/kijk/flashcards/{lang}", handleGetFlashcardSessionRequest)
		se.Router.PUT("/api/kijk/flashcards/{lang}", handlePutFlashcardSessionRequest)
		se.Router.POST("/api/kijk/dictionary/{lang}", handleDictionaryBatchRequest)
		se.Router.GET("/api/kijk/dictionary/{lang}/{word}", handleDictionaryWordRequest)
		se.Router.PUT("/api/kijk/dictionary/{lang}/{word}", handleUpdateDictionaryGlossRequest)

		// pb_public lives next to pb_data, independent of the process working
		// directory (air runs from the repo root, `go run` from be/).
		publicDir := filepath.Join(app.DataDir(), "..", "pb_public")
		se.Router.GET("/{path...}", apis.Static(os.DirFS(publicDir), true))

		return se.Next()
	})

	if err := app.Start(); err != nil {
		log.Fatal(err)
	}
}

package main

import (
	"log"
	"os"
	"path/filepath"

	"github.com/pocketbase/pocketbase"
	"github.com/pocketbase/pocketbase/apis"
	"github.com/pocketbase/pocketbase/core"
)

func main() {
	app := pocketbase.New()

	app.OnServe().BindFunc(func(se *core.ServeEvent) error {
		se.Router.GET("/api/kijk/lesson/{videoId}", handleLessonRequest)
		se.Router.GET("/api/kijk/videos", handleCachedVideosRequest)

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

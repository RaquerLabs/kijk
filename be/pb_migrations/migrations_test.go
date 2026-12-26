package pb_migrations

import (
	"testing"

	"github.com/pocketbase/pocketbase/core"
	_ "github.com/pocketbase/pocketbase/migrations"
)

func TestMigrationsUpAndDown(t *testing.T) {
	app := core.NewBaseApp(core.BaseAppConfig{
		DataDir: t.TempDir(),
	})
	if err := app.Bootstrap(); err != nil {
		t.Fatalf("bootstrap app: %v", err)
	}
	t.Cleanup(func() { _ = app.ResetBootstrapState() })

	runner := core.NewMigrationsRunner(app, core.AppMigrations)
	if _, err := runner.Up(); err != nil {
		t.Fatalf("migrate up: %v", err)
	}

	for _, name := range []string{cachedLessonsCollection, dictionaryEntriesCollection} {
		collection, err := app.FindCollectionByNameOrId(name)
		if err != nil {
			t.Fatalf("expected collection %q to exist: %v", name, err)
		}
		if collection.ListRule != nil || collection.ViewRule != nil ||
			collection.CreateRule != nil || collection.UpdateRule != nil || collection.DeleteRule != nil {
			t.Fatalf("expected collection %q API rules to stay superuser-only (nil)", name)
		}
		if len(collection.Indexes) == 0 {
			t.Fatalf("expected collection %q to have a unique index", name)
		}
	}

	if _, err := runner.Down(2); err != nil {
		t.Fatalf("migrate down: %v", err)
	}

	for _, name := range []string{cachedLessonsCollection, dictionaryEntriesCollection} {
		if _, err := app.FindCollectionByNameOrId(name); err == nil {
			t.Fatalf("expected collection %q to be deleted after migrate down", name)
		}
	}
}

package main

import "testing"

func TestFlashcardSessionPersistence(t *testing.T) {
	app := newMigratedTestApp(t)

	empty, err := loadFlashcardSession(app, "nl")
	if err != nil {
		t.Fatalf("loadFlashcardSession empty: %v", err)
	}
	if len(empty.Queue) != 0 || empty.Index != 0 {
		t.Fatalf("unexpected empty flashcard session: %+v", empty)
	}

	saved, err := saveFlashcardSession(app, "nl", flashcardSessionPayload{
		Queue: []string{"voor", "", "boot", "voor"},
		Index: 2,
	})
	if err != nil {
		t.Fatalf("saveFlashcardSession: %v", err)
	}
	if len(saved.Queue) != 3 || saved.Index != 2 {
		t.Fatalf("expected blank keys to be dropped, got %+v", saved)
	}

	loaded, err := loadFlashcardSession(app, "nl")
	if err != nil {
		t.Fatalf("loadFlashcardSession: %v", err)
	}
	if len(loaded.Queue) != 3 || loaded.Queue[0] != "voor" || loaded.Queue[2] != "voor" || loaded.Index != 2 {
		t.Fatalf("expected session to round-trip, got %+v", loaded)
	}

	other, err := loadFlashcardSession(app, "zh")
	if err != nil {
		t.Fatalf("loadFlashcardSession other language: %v", err)
	}
	if len(other.Queue) != 0 {
		t.Fatalf("expected sessions to be isolated per language, got %+v", other)
	}

	clamped, err := saveFlashcardSession(app, "nl", flashcardSessionPayload{
		Queue: []string{"voor"},
		Index: 99,
	})
	if err != nil {
		t.Fatalf("saveFlashcardSession clamp: %v", err)
	}
	if clamped.Index != 1 {
		t.Fatalf("expected index to clamp to queue length, got %+v", clamped)
	}

	if _, err := saveFlashcardSession(app, "nl", emptyFlashcardSession()); err != nil {
		t.Fatalf("clear flashcard session: %v", err)
	}
	record, err := findFlashcardSessionRecord(app, "nl")
	if err != nil {
		t.Fatalf("findFlashcardSessionRecord after clear: %v", err)
	}
	if record != nil {
		t.Fatalf("expected empty flashcard session record to be deleted")
	}
}

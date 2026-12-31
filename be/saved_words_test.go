package main

import "testing"

func TestSavedWordsPersistence(t *testing.T) {
	app := newMigratedTestApp(t)

	empty, err := loadSavedWords(app)
	if err != nil {
		t.Fatalf("loadSavedWords empty: %v", err)
	}
	if len(empty) != 0 {
		t.Fatalf("expected no saved words, got %+v", empty)
	}

	saved, err := saveSavedWords(app, []savedWordPayload{
		{Key: "你好", Word: "你好", Gloss: "hello", LanguageCode: "zh"},
		{Key: "你好", Word: "你好", Gloss: "duplicate", LanguageCode: "zh"},
		{Key: "", Word: "invalid", Gloss: "skip", LanguageCode: "nl"},
		{Key: "hallo", Word: "hallo", Gloss: "hello", LanguageCode: "nl"},
		{
			Key:          "hallo",
			Word:         "hallo",
			Gloss:        "hallo in English",
			LanguageCode: "en",
			Review: wordReviewPayload{
				IntervalDays: 2,
				DueAt:        1700000000000,
				CorrectCount: 3,
				WrongCount:   1,
				Score:        4,
			},
		},
		{Key: "bonjour", Word: "bonjour", Gloss: "unsupported language", LanguageCode: "fr"},
	})
	if err != nil {
		t.Fatalf("saveSavedWords: %v", err)
	}
	if len(saved) != 3 || saved[0].Key != "你好" || saved[1].LanguageCode != "nl" || saved[2].LanguageCode != "en" {
		t.Fatalf("expected sanitized word list with per-language duplicates, got %+v", saved)
	}

	loaded, err := loadSavedWords(app)
	if err != nil {
		t.Fatalf("loadSavedWords: %v", err)
	}
	if len(loaded) != 3 || loaded[0].Key != "你好" || loaded[1].Key != "hallo" || loaded[2].LanguageCode != "en" {
		t.Fatalf("expected saved words in insertion order, got %+v", loaded)
	}
	if loaded[2].Review.IntervalDays != 2 || loaded[2].Review.DueAt != 1700000000000 ||
		loaded[2].Review.CorrectCount != 3 || loaded[2].Review.WrongCount != 1 ||
		loaded[2].Review.Score != 4 {
		t.Fatalf("expected review progress to persist, got %+v", loaded[2].Review)
	}

	replaced, err := saveSavedWords(app, []savedWordPayload{
		{Key: "hallo", Word: "hallo", Gloss: "hi", LanguageCode: "nl"},
		{Key: "dag", Word: "dag", Gloss: "day", LanguageCode: "nl"},
	})
	if err != nil {
		t.Fatalf("replace saved words: %v", err)
	}
	if len(replaced) != 2 {
		t.Fatalf("expected two replaced words, got %+v", replaced)
	}

	loaded, err = loadSavedWords(app)
	if err != nil {
		t.Fatalf("loadSavedWords after replace: %v", err)
	}
	if len(loaded) != 2 || loaded[0].Key != "hallo" || loaded[0].Gloss != "hi" || loaded[1].Key != "dag" {
		t.Fatalf("expected replaced words in order, got %+v", loaded)
	}

	if _, err := saveSavedWords(app, nil); err != nil {
		t.Fatalf("clear saved words: %v", err)
	}
	loaded, err = loadSavedWords(app)
	if err != nil {
		t.Fatalf("loadSavedWords after clear: %v", err)
	}
	if len(loaded) != 0 {
		t.Fatalf("expected empty saved words after clear, got %+v", loaded)
	}
}

func TestSavedWordsReviewSanitization(t *testing.T) {
	app := newMigratedTestApp(t)

	saved, err := saveSavedWords(app, []savedWordPayload{
		{
			Key:          "voor",
			Word:         "voor",
			Gloss:        "for",
			LanguageCode: "nl",
			Review: wordReviewPayload{
				IntervalDays: -1,
				DueAt:        -5,
				CorrectCount: -2,
				WrongCount:   -3,
				Score:        -4,
			},
		},
	})
	if err != nil {
		t.Fatalf("saveSavedWords: %v", err)
	}
	expectedReview := wordReviewPayload{Score: -4}
	if saved[0].Review != expectedReview {
		t.Fatalf("expected negative score to be kept and other values clamped, got %+v", saved[0].Review)
	}
}

package main

import (
	"context"
	"testing"

	"github.com/pocketbase/dbx"
	_ "modernc.org/sqlite"
)

func createTestPocketBaseDB(t *testing.T) *dbx.DB {
	t.Helper()
	db, err := dbx.Open("sqlite", ":memory:")
	if err != nil {
		t.Fatalf("open in-memory sqlite: %v", err)
	}
	t.Cleanup(func() { _ = db.Close() })

	_, err = db.NewQuery(`
		CREATE TABLE dictionary_entries (
			id TEXT PRIMARY KEY DEFAULT ('r'||lower(hex(randomblob(7)))) NOT NULL,
			lang TEXT DEFAULT '' NOT NULL,
			word TEXT DEFAULT '' NOT NULL,
			gloss TEXT DEFAULT '' NOT NULL,
			pos TEXT DEFAULT '' NOT NULL,
			ipa TEXT DEFAULT '' NOT NULL,
			lemma TEXT DEFAULT '' NOT NULL,
			note TEXT DEFAULT '' NOT NULL,
			also TEXT DEFAULT '' NOT NULL
		);
		CREATE UNIQUE INDEX idx_dictionary_entries_lang_word ON dictionary_entries (lang, word);

		INSERT INTO dictionary_entries (lang, word, gloss, pos, ipa, lemma, note, also) VALUES
			('nl', 'thuis', 'one''s home', 'noun', '/tœy̯s/', '', '', '["at home"]'),
			('nl', 'fietsen', 'to cycle', 'verb', '/ˈfitsə(n)/', '', '', ''),
			('en', 'run', 'to move fast on foot', 'verb', '/rʌn/', '', '', '["to operate"]'),
			('en', 'book', 'a set of printed pages', 'noun', '/bʊk/', '', '', ''),
			('zh', '学习', 'to learn; to study', '', 'xué xí', '', 'Traditional: 學習', '["to emulate"]'),
			('zh', '中文', 'Chinese language', 'proper noun', 'Zhōng wén', '', '', '');
	`).Execute()
	if err != nil {
		t.Fatalf("seed dictionary_entries: %v", err)
	}
	return db
}

func TestLookupDictionaryBatch(t *testing.T) {
	db := createTestPocketBaseDB(t)
	ctx := context.Background()

	nl, err := lookupDictionaryBatch(ctx, db, "nl", []string{"Thuis!", "fietst", "unknownword"})
	if err != nil {
		t.Fatalf("nl lookup: %v", err)
	}
	if nl["thuis"].G != "one's home" || nl["thuis"].IPA != "/tœy̯s/" || len(nl["thuis"].Also) != 1 {
		t.Fatalf("unexpected nl thuis entry: %+v", nl["thuis"])
	}
	if nl["fietst"].G != "to cycle" || nl["fietst"].L != "fietsen" {
		t.Fatalf("expected morphological fallback for fietst -> fietsen, got %+v", nl["fietst"])
	}
	if _, ok := nl["unknownword"]; ok {
		t.Fatalf("did not expect unknownword in result")
	}

	en, err := lookupDictionaryBatch(ctx, db, "en", []string{"Running", "books"})
	if err != nil {
		t.Fatalf("en lookup: %v", err)
	}
	if en["running"].G != "to move fast on foot" || en["running"].L != "run" {
		t.Fatalf("expected running -> run fallback, got %+v", en["running"])
	}
	if en["books"].G != "a set of printed pages" || en["books"].L != "book" {
		t.Fatalf("expected books -> book fallback, got %+v", en["books"])
	}

	zh, err := lookupDictionaryBatch(ctx, db, "zh", []string{"学习。", "学习中文", "你好"})
	if err != nil {
		t.Fatalf("zh lookup: %v", err)
	}
	if zh["学习"].G != "to learn; to study" || zh["学习"].IPA != "xué xí" {
		t.Fatalf("unexpected zh 学习 entry: %+v", zh["学习"])
	}
	if zh["学习中文"].IPA != "xué xí Zhōng wén" {
		t.Fatalf("expected composed pinyin for 学习中文, got %+v", zh["学习中文"])
	}
	if zh["你好"].G != "" {
		t.Fatalf("did not expect gloss for unknown 你好, got %+v", zh["你好"])
	}
}

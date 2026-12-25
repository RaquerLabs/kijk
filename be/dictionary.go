package main

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"
	"unicode"

	"github.com/pocketbase/dbx"
	"github.com/pocketbase/pocketbase/core"
	m "github.com/pocketbase/pocketbase/migrations"
	"golang.org/x/text/unicode/norm"
)

func init() {
	m.Register(func(app core.App) error {
		if _, err := app.FindCollectionByNameOrId(dictionaryCollection); err == nil {
			return nil
		}

		collection := core.NewCollection(core.CollectionTypeBase, dictionaryCollection)
		collection.Fields.Add(
			&core.TextField{Name: "lang", Required: true, Max: 8},
			&core.TextField{Name: "word", Required: true, Max: 64},
			&core.TextField{Name: "gloss", Required: true, Max: 500},
			&core.TextField{Name: "pos", Max: 64},
			&core.TextField{Name: "ipa", Max: 128},
			&core.TextField{Name: "lemma", Max: 64},
			&core.TextField{Name: "note", Max: 500},
			&core.TextField{Name: "also", Max: 2000},
		)
		collection.Indexes = []string{dictionaryIndexSQL}

		return app.Save(collection)
	}, func(app core.App) error {
		collection, err := app.FindCollectionByNameOrId(dictionaryCollection)
		if err != nil {
			return err
		}
		return app.Delete(collection)
	})
}

func normalizeDictionaryWord(langCode string, raw string) string {
	s := norm.NFC.String(strings.TrimSpace(raw))
	if s == "" {
		return ""
	}
	if langCode == "zh" {
		var b strings.Builder
		for _, r := range s {
			if isCJKRune(r) {
				b.WriteRune(r)
			}
		}
		return b.String()
	}

	s = strings.ToLower(strings.ReplaceAll(s, "’", "'"))
	runes := []rune(s)

	// Keep a leading apostrophe for Dutch contractions such as 't, 's, and 'n.
	start := 0
	for start < len(runes) {
		isWordStart := unicode.IsLetter(runes[start]) || runes[start] == '\''
		if isWordStart {
			break
		}
		start++
	}

	end := len(runes)
	for end > start && !unicode.IsLetter(runes[end-1]) {
		end--
	}
	return string(runes[start:end])
}

func isCJKRune(r rune) bool {
	inUnifiedIdeographs := r >= 0x3400 && r <= 0x9FFF
	inCompatibilityIdeographs := r >= 0xF900 && r <= 0xFAFF
	return inUnifiedIdeographs || inCompatibilityIdeographs
}

func hasDoubledFinalLetter(stem string) bool {
	return len(stem) >= 3 && stem[len(stem)-1] == stem[len(stem)-2]
}

func fallbackCandidates(langCode string, word string) []string {
	switch langCode {
	case "en":
		return englishFallbackCandidates(word)
	case "nl":
		return dutchFallbackCandidates(word)
	default:
		return nil
	}
}

func englishFallbackCandidates(word string) []string {
	var out []string
	add := func(candidate string) {
		if len(candidate) >= 2 && candidate != word {
			out = append(out, candidate)
		}
	}

	if strings.HasSuffix(word, "'s") {
		add(strings.TrimSuffix(word, "'s"))
	}
	if strings.HasSuffix(word, "ies") && len(word) > 4 {
		add(strings.TrimSuffix(word, "ies") + "y")
	}
	if strings.HasSuffix(word, "es") && len(word) > 3 {
		add(strings.TrimSuffix(word, "es"))
	}
	isRegularPlural := strings.HasSuffix(word, "s") && !strings.HasSuffix(word, "ss") && len(word) > 3
	if isRegularPlural {
		add(strings.TrimSuffix(word, "s"))
	}
	if strings.HasSuffix(word, "ied") && len(word) > 4 {
		add(strings.TrimSuffix(word, "ied") + "y")
	}
	if strings.HasSuffix(word, "ed") && len(word) > 4 {
		stem := strings.TrimSuffix(word, "ed")
		add(stem)
		add(stem + "e")
		if hasDoubledFinalLetter(stem) {
			add(stem[:len(stem)-1])
		}
	}
	if strings.HasSuffix(word, "ing") && len(word) > 5 {
		stem := strings.TrimSuffix(word, "ing")
		add(stem)
		add(stem + "e")
		if hasDoubledFinalLetter(stem) {
			add(stem[:len(stem)-1])
		}
	}
	return out
}

func dutchFallbackCandidates(word string) []string {
	var out []string
	add := func(candidate string) {
		if len(candidate) >= 2 && candidate != word {
			out = append(out, candidate)
		}
	}

	if strings.HasSuffix(word, "tje") && len(word) > 5 {
		add(strings.TrimSuffix(word, "tje"))
	}
	if strings.HasSuffix(word, "je") && len(word) > 4 {
		add(strings.TrimSuffix(word, "je"))
	}
	if strings.HasSuffix(word, "en") && len(word) > 4 {
		stem := strings.TrimSuffix(word, "en")
		add(stem)
		if hasDoubledFinalLetter(stem) {
			add(stem[:len(stem)-1])
		}
	}
	if strings.HasSuffix(word, "ten") && len(word) > 5 {
		add(strings.TrimSuffix(word, "ten") + "en")
	}
	if strings.HasSuffix(word, "den") && len(word) > 5 {
		add(strings.TrimSuffix(word, "den") + "en")
	}
	if strings.HasSuffix(word, "te") && len(word) > 4 {
		add(strings.TrimSuffix(word, "te") + "en")
	}
	if strings.HasSuffix(word, "de") && len(word) > 4 {
		add(strings.TrimSuffix(word, "de") + "en")
	}
	if strings.HasSuffix(word, "t") && len(word) > 3 {
		stem := strings.TrimSuffix(word, "t")
		add(stem)
		add(stem + "en")
	}
	if strings.HasSuffix(word, "s") && len(word) > 3 {
		add(strings.TrimSuffix(word, "s"))
	}
	return out
}

func rowToDictionaryEntry(row dictionaryRow) dictionaryEntry {
	entry := dictionaryEntry{
		G:    row.Gloss,
		Pos:  row.Pos,
		IPA:  row.IPA,
		L:    row.Lemma,
		Note: row.Note,
	}
	if row.Also != "" {
		var also []string
		if err := json.Unmarshal([]byte(row.Also), &also); err == nil && len(also) > 0 {
			entry.Also = also
		}
	}
	return entry
}

func queryDictionaryExact(ctx context.Context, db dbx.Builder, langCode string, words []string) (map[string]dictionaryEntry, error) {
	results := make(map[string]dictionaryEntry, len(words))
	if len(words) == 0 {
		return results, nil
	}

	// Chunk IN-clauses so large lesson vocabularies stay well under SQLite's bind-parameter limit.
	for start := 0; start < len(words); start += dictionaryQueryChunk {
		end := start + dictionaryQueryChunk
		if end > len(words) {
			end = len(words)
		}

		chunk := make([]any, 0, end-start)
		for _, w := range words[start:end] {
			chunk = append(chunk, w)
		}

		var rows []dictionaryRow
		err := db.Select("word", "gloss", "pos", "ipa", "lemma", "note", "also").
			From(dictionaryCollection).
			Where(dbx.HashExp{"lang": langCode, "word": chunk}).
			WithContext(ctx).
			All(&rows)
		if err != nil {
			return nil, err
		}

		for _, row := range rows {
			results[row.Word] = rowToDictionaryEntry(row)
		}
	}

	return results, nil
}

func lookupDictionaryBatch(ctx context.Context, db dbx.Builder, langCode string, rawWords []string) (map[string]dictionaryEntry, error) {
	unique := make([]string, 0, min(len(rawWords), maxDictionaryBatchWords))
	seen := make(map[string]struct{}, len(rawWords))
	for _, raw := range rawWords {
		normWord := normalizeDictionaryWord(langCode, raw)
		if normWord == "" {
			continue
		}
		if _, exists := seen[normWord]; exists {
			continue
		}
		seen[normWord] = struct{}{}
		unique = append(unique, normWord)
		if len(unique) >= maxDictionaryBatchWords {
			break
		}
	}

	found, err := queryDictionaryExact(ctx, db, langCode, unique)
	if err != nil {
		return nil, err
	}

	var missed []string
	for _, word := range unique {
		if _, ok := found[word]; !ok {
			missed = append(missed, word)
		}
	}

	if langCode == "zh" {
		if err := resolveChineseFallbacks(ctx, db, missed, found); err != nil {
			return nil, err
		}
	} else {
		if err := resolveMorphologicalFallbacks(ctx, db, langCode, missed, found); err != nil {
			return nil, err
		}
	}

	return found, nil
}

func collectChineseSubstrings(words []string) []string {
	seen := make(map[string]struct{})
	var parts []string

	for _, word := range words {
		runes := []rune(word)
		for i := range runes {
			limit := min(len(runes), i+maxChineseSubstrRunes)
			for j := i + 1; j <= limit; j++ {
				part := string(runes[i:j])
				if _, exists := seen[part]; exists {
					continue
				}
				seen[part] = struct{}{}
				parts = append(parts, part)
			}
		}
	}
	return parts
}

func composeChineseEntry(word string, partEntries map[string]dictionaryEntry) (dictionaryEntry, bool) {
	runes := []rune(word)
	var pinyins []string
	var glosses []string

	for i := 0; i < len(runes); {
		matched := false
		limit := min(len(runes), i+maxChineseSubstrRunes)
		for j := limit; j > i; j-- {
			entry, ok := partEntries[string(runes[i:j])]
			if !ok || entry.IPA == "" {
				continue
			}
			pinyins = append(pinyins, entry.IPA)
			if entry.G != "" {
				glosses = append(glosses, entry.G)
			}
			i = j
			matched = true
			break
		}
		if !matched {
			pinyins = append(pinyins, string(runes[i]))
			i++
		}
	}

	if len(pinyins) == 0 {
		return dictionaryEntry{}, false
	}
	return dictionaryEntry{
		G:   strings.Join(glosses, " · "),
		IPA: strings.Join(pinyins, " "),
	}, true
}

func resolveChineseFallbacks(
	ctx context.Context,
	db dbx.Builder,
	missed []string,
	found map[string]dictionaryEntry,
) error {
	if len(missed) == 0 {
		return nil
	}

	partEntries, err := queryDictionaryExact(ctx, db, "zh", collectChineseSubstrings(missed))
	if err != nil {
		return err
	}

	// Greedily combine longest matching CC-CEDICT chunks so compound tokens still get accurate Pinyin.
	for _, word := range missed {
		if entry, ok := composeChineseEntry(word, partEntries); ok {
			found[word] = entry
		}
	}
	return nil
}

func resolveMorphologicalFallbacks(
	ctx context.Context,
	db dbx.Builder,
	langCode string,
	missed []string,
	found map[string]dictionaryEntry,
) error {
	if len(missed) == 0 {
		return nil
	}

	wordToCandidates := make(map[string][]string, len(missed))
	candidateSet := make(map[string]struct{})
	var allCandidates []string

	for _, word := range missed {
		candidates := fallbackCandidates(langCode, word)
		if len(candidates) == 0 {
			continue
		}
		wordToCandidates[word] = candidates
		for _, candidate := range candidates {
			if _, seen := candidateSet[candidate]; seen {
				continue
			}
			candidateSet[candidate] = struct{}{}
			allCandidates = append(allCandidates, candidate)
		}
	}

	if len(allCandidates) == 0 {
		return nil
	}

	fallbackFound, err := queryDictionaryExact(ctx, db, langCode, allCandidates)
	if err != nil {
		return err
	}

	for word, candidates := range wordToCandidates {
		for _, candidate := range candidates {
			baseEntry, ok := fallbackFound[candidate]
			if !ok {
				continue
			}
			if baseEntry.L == "" {
				baseEntry.L = candidate
			}
			found[word] = baseEntry
			break
		}
	}
	return nil
}

func handleDictionaryBatchRequest(e *core.RequestEvent) error {
	langCode := e.Request.PathValue("lang")
	if _, ok := supportedLanguages[langCode]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	var body dictionaryLookupRequest
	limitedBody := http.MaxBytesReader(e.Response, e.Request.Body, maxDictionaryRequestBytes)
	if err := json.NewDecoder(limitedBody).Decode(&body); err != nil {
		return writeAPIError(e, http.StatusBadRequest, "Invalid lookup payload.")
	}

	entries, err := lookupDictionaryBatch(e.Request.Context(), e.App.DB(), langCode, body.Words)
	if err != nil {
		e.App.Logger().Warn("dictionary lookup failed", "language", langCode, "error", err)
		return writeAPIError(e, http.StatusInternalServerError, "Could not read offline dictionary.")
	}

	return e.JSON(http.StatusOK, map[string]any{"entries": entries})
}

func handleDictionaryWordRequest(e *core.RequestEvent) error {
	langCode := e.Request.PathValue("lang")
	if _, ok := supportedLanguages[langCode]; !ok {
		return writeAPIError(e, http.StatusBadRequest, "Unsupported language.")
	}

	rawWord := e.Request.PathValue("word")
	normWord := normalizeDictionaryWord(langCode, rawWord)
	if normWord == "" {
		return writeAPIError(e, http.StatusNotFound, "Word not found.")
	}

	entries, err := lookupDictionaryBatch(e.Request.Context(), e.App.DB(), langCode, []string{normWord})
	if err != nil {
		e.App.Logger().Warn("dictionary lookup failed", "language", langCode, "word", normWord, "error", err)
		return writeAPIError(e, http.StatusInternalServerError, "Could not read offline dictionary.")
	}

	entry, ok := entries[normWord]
	if !ok {
		return writeAPIError(e, http.StatusNotFound, "Word not found.")
	}
	return e.JSON(http.StatusOK, map[string]any{"word": normWord, "entry": entry})
}

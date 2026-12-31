package main

import (
	"errors"
	"regexp"
	"time"
)

const (
	lessonFetchTimeout  = 60 * time.Second
	defaultLanguageCode = "en"
	captionSourceManual = "manual captions"
	captionSourceAuto   = "auto captions"

	cachedLessonCollection = "cached_lessons"
	maxCaptionBytes        = 20 << 20

	dictionaryCollection      = "dictionary_entries"
	maxDictionaryBatchWords   = 2500
	dictionaryQueryChunk      = 400
	maxDictionaryRequestBytes = 1 << 20
	maxChineseSubstrRunes     = 4

	appPreferencesCollection  = "app_preferences"
	preferredLanguagePrefKey  = "preferred_language"
	studyStatesCollection     = "study_states"
	savedWordsCollection      = "saved_words"
	maxStudyStops             = 10
	maxStudyStateRequestBytes = 1 << 20
	maxSavedWordsRequestBytes = 1 << 20

	flashcardSessionsCollection = "flashcard_sessions"
	maxFlashcardSessionBytes    = 1 << 20
)

var (
	videoIDPattern      = regexp.MustCompile(`^[A-Za-z0-9_-]{11}$`)
	errYouTubeRateLimit = errors.New("youtube rate limited caption download")
)

var supportedLanguages = map[string]lessonLanguage{
	"zh": {
		Code:          "zh",
		Name:          "Chinese",
		PreferredTags: []string{"zh", "zh-orig", "zh-hans", "zh-cn", "zh-sg", "zh-hant", "zh-tw", "zh-hk"},
	},
	"nl": {
		Code:          "nl",
		Name:          "Dutch",
		PreferredTags: []string{"nl", "nl-orig", "nl-nl", "nl-be"},
	},
	"en": {
		Code:          "en",
		Name:          "English",
		PreferredTags: []string{"en", "en-orig", "en-us", "en-gb"},
	},
}

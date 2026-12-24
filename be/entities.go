package main

import (
	"encoding/json"

	"github.com/pocketbase/pocketbase/core"
)

type lessonLanguage struct {
	Code          string
	Name          string
	PreferredTags []string
}

type ytCaptionFormat struct {
	Ext string `json:"ext"`
	URL string `json:"url"`
}

type ytVideoInfo struct {
	ID                string                       `json:"id"`
	Title             string                       `json:"title"`
	Channel           string                       `json:"channel"`
	Uploader          string                       `json:"uploader"`
	Duration          float64                      `json:"duration"`
	Subtitles         map[string][]ytCaptionFormat `json:"subtitles"`
	AutomaticCaptions map[string][]ytCaptionFormat `json:"automatic_captions"`
}

type captionChoice struct {
	Language string
	Source   string
	URL      string
}

type lessonResponse struct {
	VideoID       string          `json:"videoId"`
	Title         string          `json:"title"`
	Channel       string          `json:"channel"`
	Duration      float64         `json:"duration"`
	Language      string          `json:"language"`
	LanguageCode  string          `json:"languageCode"`
	CaptionSource string          `json:"captionSource"`
	Captions      json.RawMessage `json:"captions"`
	Cached        bool            `json:"cached"`
}

type cachedVideoSummary struct {
	VideoID       string  `json:"videoId"`
	LanguageCode  string  `json:"languageCode"`
	Language      string  `json:"language"`
	Title         string  `json:"title"`
	Channel       string  `json:"channel"`
	Duration      float64 `json:"duration"`
	CaptionSource string  `json:"captionSource"`
	LastAccessed  string  `json:"lastAccessedAt"`
}

type dictionaryEntry struct {
	G    string   `json:"g"`
	Pos  string   `json:"pos"`
	IPA  string   `json:"ipa,omitempty"`
	L    string   `json:"l,omitempty"`
	Note string   `json:"note,omitempty"`
	Also []string `json:"also,omitempty"`
}

type dictionaryRow struct {
	Word  string `db:"word"`
	Gloss string `db:"gloss"`
	Pos   string `db:"pos"`
	IPA   string `db:"ipa"`
	Lemma string `db:"lemma"`
	Note  string `db:"note"`
	Also  string `db:"also"`
}

type dictionaryLookupRequest struct {
	Words []string `json:"words"`
}

func writeAPIError(e *core.RequestEvent, status int, message string) error {
	return e.JSON(status, map[string]string{"error": message})
}

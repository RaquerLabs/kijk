package main

import (
	"reflect"
	"testing"
)

func TestCaptionChoicesSkipsAutoTranslatedTracks(t *testing.T) {
	info := ytVideoInfo{
		AutomaticCaptions: map[string][]ytCaptionFormat{
			"nl-orig": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=xobKIIX7kJ8&kind=asr&lang=nl&fmt=json3"},
			},
			"nl": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=xobKIIX7kJ8&kind=asr&lang=nl&fmt=json3"},
			},
			"en": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=xobKIIX7kJ8&kind=asr&lang=nl&tlang=en&fmt=json3"},
			},
			"zh-Hans": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=xobKIIX7kJ8&kind=asr&lang=nl&tlang=zh-Hans&fmt=json3"},
			},
		},
	}

	if got := captionChoices(info, supportedLanguages["en"]); len(got) != 0 {
		t.Fatalf("expected no English choices when only tlang=en exists, got %+v", got)
	}

	nlChoices := captionChoices(info, supportedLanguages["nl"])
	if len(nlChoices) != 1 || nlChoices[0].Language != "nl" || nlChoices[0].Source != "auto captions" {
		t.Fatalf("expected Dutch auto captions, got %+v", nlChoices)
	}
	if nlChoices[0].URL == "" {
		t.Fatalf("expected caption choice URL to be populated")
	}

	available := availableCaptionLanguages(info)
	wantAvailable := []string{"Dutch"}
	if !reflect.DeepEqual(available, wantAvailable) {
		t.Fatalf("availableCaptionLanguages() = %v, want %v", available, wantAvailable)
	}
}

func TestCaptionChoicesPrefersManualOverAuto(t *testing.T) {
	info := ytVideoInfo{
		Subtitles: map[string][]ytCaptionFormat{
			"en": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=abc12345678&lang=en&fmt=json3"},
			},
		},
		AutomaticCaptions: map[string][]ytCaptionFormat{
			"en-orig": {
				{Ext: "json3", URL: "https://www.youtube.com/api/timedtext?v=abc12345678&kind=asr&lang=en&fmt=json3"},
			},
		},
	}

	got := captionChoices(info, supportedLanguages["en"])
	if len(got) != 2 {
		t.Fatalf("expected 2 choices (manual + auto), got %+v", got)
	}
	if got[0].Source != "manual captions" || got[1].Source != "auto captions" {
		t.Fatalf("expected manual first then auto, got %+v", got)
	}
}

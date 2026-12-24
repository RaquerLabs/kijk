import { MAX_STOPS, type SavedWord } from '$lib/lesson';
import type { StopSlot, StoredStudyState } from './types';

export type { StopSlot, StoredStudyState } from './types';

const STORAGE_PREFIX = 'kijk.study.';

export function createEmptyStops(): StopSlot[] {
  return Array.from({ length: MAX_STOPS }, () => null);
}

export function studyStorageKey(videoId: string, languageCode: string): string {
  return `${STORAGE_PREFIX}${videoId}.${languageCode}`;
}

function roundTime(time: number): number {
  return Math.round(time * 1000) / 1000;
}

function clampTime(time: number, duration: number): number {
  if (!Number.isFinite(time) || time < 0) return 0;
  const clamped = duration > 0 ? Math.min(duration, time) : time;
  return roundTime(clamped);
}

function isValidTimestamp(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function isValidSavedWord(item: unknown): item is SavedWord {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const hasKey = typeof candidate.key === 'string' && candidate.key.length > 0;
  const hasWord = typeof candidate.word === 'string' && candidate.word.length > 0;
  const hasGloss = typeof candidate.gloss === 'string';
  return hasKey && hasWord && hasGloss;
}

function parseSavedWords(raw: unknown): SavedWord[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const result: SavedWord[] = [];

  for (const item of raw) {
    if (!isValidSavedWord(item) || seen.has(item.key)) continue;
    seen.add(item.key);
    result.push({
      key: item.key,
      word: item.word,
      gloss: item.gloss
    });
  }

  return result;
}

function parseStops(raw: unknown, duration: number): StopSlot[] {
  const result = createEmptyStops();
  if (!Array.isArray(raw)) return result;

  const limit = Math.min(raw.length, MAX_STOPS);
  for (let i = 0; i < limit; i++) {
    const item = raw[i];
    if (isValidTimestamp(item)) {
      result[i] = clampTime(item, duration);
    }
  }

  return result;
}

export function loadStudyState(
  videoId: string,
  languageCode: string,
  duration = 0
): StoredStudyState {
  if (!videoId || !languageCode) {
    return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };
  }

  let raw: string | null;
  try {
    raw = localStorage.getItem(studyStorageKey(videoId, languageCode));
  } catch {
    return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };
  }

  if (!raw) return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };
  }

  const record = parsed as Record<string, unknown>;
  const currentTime =
    typeof record.currentTime === 'number' ? clampTime(record.currentTime, duration) : 0;

  return {
    savedWords: parseSavedWords(record.savedWords),
    stops: parseStops(record.stops, duration),
    currentTime
  };
}

export function saveStudyState(
  videoId: string,
  languageCode: string,
  state: StoredStudyState,
  duration = 0
) {
  if (!videoId || !languageCode) return;

  const key = studyStorageKey(videoId, languageCode);
  const stops = createEmptyStops();
  for (let i = 0; i < Math.min(state.stops.length, MAX_STOPS); i++) {
    const time = state.stops[i];
    stops[i] = isValidTimestamp(time) ? clampTime(time, duration) : null;
  }

  const sanitized: StoredStudyState = {
    savedWords: state.savedWords.map(({ key: wordKey, word, gloss }) => ({
      key: wordKey,
      word,
      gloss
    })),
    stops,
    currentTime: clampTime(state.currentTime, duration)
  };

  const hasAnyStop = sanitized.stops.some((time) => time !== null);
  const isEmpty = sanitized.savedWords.length === 0 && !hasAnyStop && sanitized.currentTime === 0;

  try {
    if (isEmpty) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, JSON.stringify(sanitized));
    }
  } catch {
    // Storage can be unavailable in private browsing or when quota is exceeded.
  }
}

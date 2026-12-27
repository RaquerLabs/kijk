import { MAX_STOPS, type SavedWord } from '$lib/lesson';
import type { StopSlot, StoredStudyState } from './types';

export type { StopSlot, StoredStudyState } from './types';

export function createEmptyStops(): StopSlot[] {
  return Array.from({ length: MAX_STOPS }, () => null);
}

export function createEmptyStudyState(): StoredStudyState {
  return { savedWords: [], stops: createEmptyStops(), currentTime: 0 };
}

export function studyStateUrl(videoId: string, languageCode: string): string {
  const params = new URLSearchParams({ lang: languageCode });
  return `/api/kijk/study/${encodeURIComponent(videoId)}?${params}`;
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

export function parseStudyState(raw: unknown, duration = 0): StoredStudyState {
  if (!raw || typeof raw !== 'object') {
    return createEmptyStudyState();
  }

  const record = raw as Record<string, unknown>;
  const currentTime =
    typeof record.currentTime === 'number' ? clampTime(record.currentTime, duration) : 0;

  return {
    savedWords: parseSavedWords(record.savedWords),
    stops: parseStops(record.stops, duration),
    currentTime
  };
}

export function sanitizeStudyStateForSave(state: StoredStudyState, duration = 0): StoredStudyState {
  const stops = createEmptyStops();
  for (let i = 0; i < Math.min(state.stops.length, MAX_STOPS); i++) {
    const time = state.stops[i];
    stops[i] = isValidTimestamp(time) ? clampTime(time, duration) : null;
  }

  return {
    savedWords: state.savedWords.map(({ key: wordKey, word, gloss }) => ({
      key: wordKey,
      word,
      gloss
    })),
    stops,
    currentTime: clampTime(state.currentTime, duration)
  };
}

export async function loadStudyState(
  videoId: string,
  languageCode: string,
  duration = 0,
  signal?: AbortSignal
): Promise<StoredStudyState> {
  if (!videoId || !languageCode || typeof fetch !== 'function') {
    return createEmptyStudyState();
  }

  try {
    const response = await fetch(studyStateUrl(videoId, languageCode), { signal });
    if (!response.ok) return createEmptyStudyState();
    const parsed: unknown = await response.json();
    return parseStudyState(parsed, duration);
  } catch {
    return createEmptyStudyState();
  }
}

export async function saveStudyState(
  videoId: string,
  languageCode: string,
  state: StoredStudyState,
  duration = 0
): Promise<void> {
  if (!videoId || !languageCode || typeof fetch !== 'function') return;

  const sanitized = sanitizeStudyStateForSave(state, duration);

  try {
    await fetch(studyStateUrl(videoId, languageCode), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(sanitized),
      keepalive: true
    });
  } catch {
    // Ignore transient network errors; state remains active in memory.
  }
}

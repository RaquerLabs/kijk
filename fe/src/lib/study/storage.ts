import { MAX_STOPS, type SavedWord } from '$lib/lesson';

export interface StoredStudyState {
  savedWords: SavedWord[];
  stops: number[];
  currentTime: number;
}

const STORAGE_PREFIX = 'kijk.study.';

const EMPTY_STATE: StoredStudyState = {
  savedWords: [],
  stops: [],
  currentTime: 0
};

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

function parseSavedWords(raw: unknown): SavedWord[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const result: SavedWord[] = [];

  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const candidate = item as Record<string, unknown>;
    if (
      typeof candidate.key !== 'string' ||
      candidate.key.length === 0 ||
      typeof candidate.word !== 'string' ||
      candidate.word.length === 0 ||
      typeof candidate.gloss !== 'string'
    ) {
      continue;
    }
    if (seen.has(candidate.key)) continue;
    seen.add(candidate.key);
    result.push({
      key: candidate.key,
      word: candidate.word,
      gloss: candidate.gloss
    });
  }

  return result;
}

function parseStops(raw: unknown, duration: number): number[] {
  if (!Array.isArray(raw)) return [];

  const result: number[] = [];
  for (const item of raw) {
    if (typeof item !== 'number' || !Number.isFinite(item) || item < 0) continue;
    result.push(clampTime(item, duration));
    if (result.length >= MAX_STOPS) break;
  }

  return result;
}

export function loadStudyState(
  videoId: string,
  languageCode: string,
  duration = 0
): StoredStudyState {
  if (!videoId || !languageCode) {
    return { savedWords: [], stops: [], currentTime: 0 };
  }

  let raw: string | null;
  try {
    raw = localStorage.getItem(studyStorageKey(videoId, languageCode));
  } catch {
    return { savedWords: [], stops: [], currentTime: 0 };
  }

  if (!raw) return { ...EMPTY_STATE, savedWords: [], stops: [] };

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { savedWords: [], stops: [], currentTime: 0 };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { savedWords: [], stops: [], currentTime: 0 };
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
  const sanitized: StoredStudyState = {
    savedWords: state.savedWords.map(({ key: wordKey, word, gloss }) => ({
      key: wordKey,
      word,
      gloss
    })),
    stops: state.stops.slice(0, MAX_STOPS).map((time) => clampTime(time, duration)),
    currentTime: clampTime(state.currentTime, duration)
  };

  const isEmpty =
    sanitized.savedWords.length === 0 &&
    sanitized.stops.length === 0 &&
    sanitized.currentTime === 0;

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

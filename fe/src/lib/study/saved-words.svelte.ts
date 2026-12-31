import { SvelteSet } from 'svelte/reactivity';
import type { SavedWord, WordReview } from '$lib/lesson';
import { createEmptyReview, scheduleReview, type ReviewResult } from './spaced-repetition';

const SAVED_WORDS_URL = '/api/kijk/words';

function isValidSavedWord(item: unknown): item is SavedWord {
  if (!item || typeof item !== 'object') return false;
  const candidate = item as Record<string, unknown>;
  const hasKey = typeof candidate.key === 'string' && candidate.key.length > 0;
  const hasWord = typeof candidate.word === 'string' && candidate.word.length > 0;
  const hasGloss = typeof candidate.gloss === 'string';
  const hasLanguage =
    typeof candidate.languageCode === 'string' && candidate.languageCode.length > 0;
  return hasKey && hasWord && hasGloss && hasLanguage;
}

// The same key can exist in two languages ("in" in Dutch and English), so identity includes both.
function wordIdentity(languageCode: string, key: string): string {
  return `${languageCode}:${key}`;
}

function sanitizeReviewNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

function sanitizeScore(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? Math.trunc(value) : 0;
}

export function parseWordReview(raw: unknown): WordReview {
  if (!raw || typeof raw !== 'object') return createEmptyReview();

  const candidate = raw as Record<string, unknown>;
  return {
    intervalDays: sanitizeReviewNumber(candidate.intervalDays),
    dueAt: sanitizeReviewNumber(candidate.dueAt),
    correctCount: Math.floor(sanitizeReviewNumber(candidate.correctCount)),
    wrongCount: Math.floor(sanitizeReviewNumber(candidate.wrongCount)),
    score: sanitizeScore(candidate.score)
  };
}

function csvField(value: string): string {
  const needsQuotes = /[",\n\r]/.test(value);
  if (!needsQuotes) return value;
  return `"${value.replace(/"/g, '""')}"`;
}

export function formatSavedWordsCsv(words: SavedWord[]): string {
  const rows = words.map((word) => `${csvField(word.word)},${csvField(word.gloss)}`);
  return ['word,gloss', ...rows].join('\n') + '\n';
}

export function savedWordsFilename(languageCode: string): string {
  return `kijk-${languageCode}-words.csv`;
}

export function parseSavedWords(raw: unknown): SavedWord[] {
  if (!Array.isArray(raw)) return [];

  const seen = new SvelteSet<string>();
  const result: SavedWord[] = [];

  for (const item of raw) {
    if (!isValidSavedWord(item)) continue;
    const identity = wordIdentity(item.languageCode, item.key);
    if (seen.has(identity)) continue;
    seen.add(identity);
    result.push({
      key: item.key,
      word: item.word,
      gloss: item.gloss,
      languageCode: item.languageCode,
      review: parseWordReview((item as unknown as { review?: unknown }).review)
    });
  }

  return result;
}

async function fetchSavedWords(signal?: AbortSignal): Promise<SavedWord[]> {
  if (typeof fetch !== 'function') return [];

  try {
    const response = await fetch(SAVED_WORDS_URL, { signal });
    if (!response.ok) return [];
    const payload = (await response.json()) as { words?: unknown };
    return parseSavedWords(payload.words);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return [];
    return [];
  }
}

async function writeSavedWords(words: SavedWord[]): Promise<void> {
  if (typeof fetch !== 'function') return;

  try {
    await fetch(SAVED_WORDS_URL, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ words }),
      keepalive: true
    });
  } catch {
    // Ignore transient network errors; the in-memory list stays active.
  }
}

/**
 * Shared reactive list of saved words persisted globally via `/api/kijk/words`
 * so words follow the learner from video to video.
 */
class SavedWordsStore {
  #words = $state<SavedWord[]>([]);
  #loaded = $state(false);
  #dirty = false;
  #loadPromise: Promise<void> | null = null;
  #saveChain: Promise<void> = Promise.resolve();

  get words(): SavedWord[] {
    return this.#words;
  }

  get loaded(): boolean {
    return this.#loaded;
  }

  wordsFor(languageCode: string): SavedWord[] {
    return this.#words.filter((item) => item.languageCode === languageCode);
  }

  has(languageCode: string, key: string): boolean {
    return this.#words.some((item) => item.languageCode === languageCode && item.key === key);
  }

  load(): Promise<void> {
    if (this.#loaded) return Promise.resolve();
    if (this.#loadPromise) return this.#loadPromise;

    this.#loadPromise = fetchSavedWords()
      .then((words) => {
        if (!this.#dirty) {
          this.#words.splice(0, this.#words.length, ...words);
        }
        this.#loaded = true;
      })
      .finally(() => {
        this.#loadPromise = null;
      });

    return this.#loadPromise;
  }

  toggle(item: SavedWord): boolean {
    this.#dirty = true;
    const existingIndex = this.#words.findIndex(
      (saved) => saved.languageCode === item.languageCode && saved.key === item.key
    );

    if (existingIndex >= 0) {
      this.#words.splice(existingIndex, 1);
      this.#persist();
      return false;
    }

    this.#words.push({
      key: item.key,
      word: item.word,
      gloss: item.gloss,
      languageCode: item.languageCode,
      review: createEmptyReview()
    });
    this.#persist();
    return true;
  }

  recordReview(languageCode: string, key: string, result: ReviewResult, now = Date.now()): void {
    const index = this.#words.findIndex(
      (item) => item.languageCode === languageCode && item.key === key
    );
    if (index < 0) return;

    this.#dirty = true;
    const word = this.#words[index];
    this.#words[index] = {
      ...word,
      review: scheduleReview(word.review, result, now)
    };
    this.#persist();
  }

  updateGloss(languageCode: string, key: string, gloss: string): void {
    const index = this.#words.findIndex(
      (item) => item.languageCode === languageCode && item.key === key
    );
    if (index < 0) return;

    this.#dirty = true;
    this.#words[index] = { ...this.#words[index], gloss };
    this.#persist();
  }

  remove(languageCode: string, key: string): void {
    this.#dirty = true;
    const existingIndex = this.#words.findIndex(
      (item) => item.languageCode === languageCode && item.key === key
    );
    if (existingIndex < 0) return;

    this.#words.splice(existingIndex, 1);
    this.#persist();
  }

  #persist(): void {
    const snapshot = this.#words.map(({ key, word, gloss, languageCode, review }) => ({
      key,
      word,
      gloss,
      languageCode,
      review: { ...review }
    }));
    this.#saveChain = this.#saveChain.then(() => writeSavedWords(snapshot));
  }
}

export const savedWordsStore = new SavedWordsStore();

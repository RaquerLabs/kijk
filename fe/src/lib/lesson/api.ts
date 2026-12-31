import { buildLesson } from './transcript';
import type { CachedVideo, DictionaryEntry, Lesson, LessonPayload } from './types';

async function requestJSON<T>(
  url: string,
  options?: RequestInit & { allowNotFound?: boolean }
): Promise<T | null> {
  const { allowNotFound = false, ...fetchInit } = options ?? {};

  let response: Response;
  try {
    response = await fetch(url, fetchInit);
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Could not reach the lesson service.', { cause: error });
  }

  if (allowNotFound && response.status === 404) return null;
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  return (await response.json()) as T;
}

export async function fetchLesson(
  videoId: string,
  languageCode: string,
  signal?: AbortSignal
): Promise<Lesson> {
  const params = new URLSearchParams({ lang: languageCode });
  const url = `/api/kijk/lesson/${encodeURIComponent(videoId)}?${params}`;
  const payload = await requestJSON<LessonPayload>(url, { signal });
  return buildLesson(payload!);
}

export async function fetchCachedLesson(
  videoId: string,
  languageCode: string,
  signal?: AbortSignal
): Promise<Lesson | null> {
  const params = new URLSearchParams({ lang: languageCode, cacheOnly: '1' });
  const url = `/api/kijk/lesson/${encodeURIComponent(videoId)}?${params}`;
  const payload = await requestJSON<LessonPayload>(url, { signal, allowNotFound: true });
  return payload ? buildLesson(payload) : null;
}

export async function fetchCachedVideos(
  languageCode?: string,
  signal?: AbortSignal
): Promise<CachedVideo[]> {
  const url = languageCode
    ? `/api/kijk/videos?${new URLSearchParams({ lang: languageCode })}`
    : '/api/kijk/videos';
  const payload = await requestJSON<{ videos: CachedVideo[] }>(url, { signal });
  return payload?.videos ?? [];
}

export async function fetchDictionaryEntries(
  languageCode: string,
  words: string[],
  signal?: AbortSignal
): Promise<Record<string, DictionaryEntry>> {
  if (words.length === 0) return {};

  try {
    const payload = await requestJSON<{ entries?: Record<string, DictionaryEntry> }>(
      `/api/kijk/dictionary/${encodeURIComponent(languageCode)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ words }),
        signal
      }
    );
    return payload?.entries ?? {};
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    return {};
  }
}

export async function saveDictionaryGloss(
  languageCode: string,
  word: string,
  gloss: string
): Promise<void> {
  if (typeof fetch !== 'function') return;

  try {
    await fetch(
      `/api/kijk/dictionary/${encodeURIComponent(languageCode)}/${encodeURIComponent(word)}`,
      {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ gloss }),
        keepalive: true
      }
    );
  } catch {
    // Ignore transient network errors; the edit stays visible in memory.
  }
}

async function readErrorMessage(response: Response): Promise<string> {
  try {
    const body = (await response.json()) as { error?: string };
    if (body.error) return body.error;
  } catch {
    // Fall back to the generic status message below.
  }
  return `Could not load this video (HTTP ${response.status}).`;
}

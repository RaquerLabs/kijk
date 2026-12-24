import { buildLesson } from './transcript';
import type { CachedVideo, Lesson, LessonPayload } from './types';

export async function fetchLesson(
  videoId: string,
  languageCode: string,
  signal?: AbortSignal
): Promise<Lesson> {
  const params = new URLSearchParams({ lang: languageCode });
  const url = `/api/kijk/lesson/${encodeURIComponent(videoId)}?${params}`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Could not reach the lesson service.', { cause: error });
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as LessonPayload;
  return buildLesson(payload);
}

export async function fetchCachedLesson(
  videoId: string,
  languageCode: string,
  signal?: AbortSignal
): Promise<Lesson | null> {
  const params = new URLSearchParams({ lang: languageCode, cacheOnly: '1' });
  const url = `/api/kijk/lesson/${encodeURIComponent(videoId)}?${params}`;

  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Could not reach the lesson service.', { cause: error });
  }

  if (response.status === 404) return null;
  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as LessonPayload;
  return buildLesson(payload);
}

export async function fetchCachedVideos(signal?: AbortSignal): Promise<CachedVideo[]> {
  let response: Response;
  try {
    response = await fetch('/api/kijk/videos', { signal });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new Error('Could not reach the lesson service.', { cause: error });
  }

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  const payload = (await response.json()) as { videos: CachedVideo[] };
  return payload.videos;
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

import { goto } from '$app/navigation';
import { resolve } from '$app/paths';
import { DEFAULT_LANGUAGE_CODE, type LanguageCode } from '$lib/languages';

export function openLesson(videoId: string, languageCode: LanguageCode = DEFAULT_LANGUAGE_CODE) {
  const path = resolve('/v/[videoId]', { videoId });
  // resolve() has no typed API for query params, so append the language selector here.
  // eslint-disable-next-line svelte/no-navigation-without-resolve
  goto(`${path}?lang=${encodeURIComponent(languageCode)}`);
}

export function openHome() {
  goto(resolve('/'));
}

export function openFlashcards() {
  goto(resolve('/words/flashcards'));
}

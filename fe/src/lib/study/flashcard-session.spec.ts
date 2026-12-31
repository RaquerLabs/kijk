import { describe, expect, it } from 'vitest';
import { flashcardSessionUrl, parseFlashcardSession } from './flashcard-session';

describe('flashcard session parsing', () => {
  it('keeps queue order and repeated keys', () => {
    expect(parseFlashcardSession({ queue: ['voor', 'boot', 'voor'], index: 2 })).toEqual({
      queue: ['voor', 'boot', 'voor'],
      index: 2
    });
  });

  it('drops invalid queue entries and defaults bad indexes', () => {
    expect(parseFlashcardSession({ queue: ['voor', '', 42, null], index: -3 })).toEqual({
      queue: ['voor'],
      index: 0
    });
  });

  it('returns null for empty or invalid sessions', () => {
    expect(parseFlashcardSession(null)).toBeNull();
    expect(parseFlashcardSession({ queue: [] })).toBeNull();
    expect(parseFlashcardSession({ index: 3 })).toBeNull();
  });

  it('builds the session URL from the language code', () => {
    expect(flashcardSessionUrl('nl')).toBe('/api/kijk/flashcards/nl');
  });
});

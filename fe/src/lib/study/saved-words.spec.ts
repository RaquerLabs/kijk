import { describe, expect, it } from 'vitest';
import { formatSavedWordsCsv, parseSavedWords, savedWordsFilename } from './saved-words.svelte';

describe('saved words parsing', () => {
  it('keeps valid entries and removes duplicates or invalid items', () => {
    const words = parseSavedWords([
      { key: 'a', word: 'a', gloss: 'one', languageCode: 'nl' },
      { key: 'a', word: 'a', gloss: 'duplicate', languageCode: 'nl' },
      { key: 'a', word: 'a', gloss: 'same key other language', languageCode: 'en' },
      { key: '', word: 'invalid', gloss: 'skip', languageCode: 'nl' },
      { key: 'b', word: 'b', gloss: 'missing language' },
      null
    ]);

    expect(words).toEqual([
      {
        key: 'a',
        word: 'a',
        gloss: 'one',
        languageCode: 'nl',
        review: { intervalDays: 0, dueAt: 0, correctCount: 0, wrongCount: 0, score: 0 }
      },
      {
        key: 'a',
        word: 'a',
        gloss: 'same key other language',
        languageCode: 'en',
        review: { intervalDays: 0, dueAt: 0, correctCount: 0, wrongCount: 0, score: 0 }
      }
    ]);
  });

  it('keeps negative scores and clamps other review numbers', () => {
    const words = parseSavedWords([
      {
        key: 'voor',
        word: 'voor',
        gloss: 'for',
        languageCode: 'nl',
        review: {
          intervalDays: -1,
          dueAt: -5,
          correctCount: -2,
          wrongCount: -3,
          score: -4
        }
      }
    ]);

    expect(words[0].review).toEqual({
      intervalDays: 0,
      dueAt: 0,
      correctCount: 0,
      wrongCount: 0,
      score: -4
    });
  });

  it('returns an empty list for non-array payloads', () => {
    expect(parseSavedWords(undefined)).toEqual([]);
    expect(parseSavedWords({ words: [] })).toEqual([]);
  });
});

describe('saved words export', () => {
  it('formats words as CSV with an escaped header and fields', () => {
    const review = { intervalDays: 0, dueAt: 0, correctCount: 0, wrongCount: 0, score: 0 };
    const csv = formatSavedWordsCsv([
      { key: 'voor', word: 'voor', gloss: 'for', languageCode: 'nl', review },
      {
        key: 'een',
        word: 'een',
        gloss: 'a, an; indefinite article',
        languageCode: 'nl',
        review
      },
      { key: 'quoted', word: 'quoted', gloss: 'say "hi"', languageCode: 'en', review }
    ]);

    expect(csv).toBe(
      ['word,gloss', 'voor,for', 'een,"a, an; indefinite article"', 'quoted,"say ""hi"""', ''].join(
        '\n'
      )
    );
  });

  it('builds a filename from the language code', () => {
    expect(savedWordsFilename('nl')).toBe('kijk-nl-words.csv');
  });
});

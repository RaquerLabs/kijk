import { describe, expect, it } from 'vitest';
import type { SavedWord } from '$lib/lesson';
import {
  buildSessionDeck,
  createEmptyReview,
  isDue,
  scheduleReview,
  sortByPriority
} from './spaced-repetition';

const NOW = 1_700_000_000_000;
const DAY_MS = 24 * 60 * 60 * 1000;

function word(key: string, overrides: Partial<SavedWord['review']> = {}): SavedWord {
  return {
    key,
    word: key,
    gloss: `${key} gloss`,
    languageCode: 'nl',
    review: { ...createEmptyReview(), ...overrides }
  };
}

describe('spaced repetition scheduling', () => {
  it('spaces a correct answer further each time, up to the cap', () => {
    const first = scheduleReview(createEmptyReview(), 'correct', NOW);
    expect(first).toEqual({
      intervalDays: 1,
      dueAt: NOW + DAY_MS,
      correctCount: 1,
      wrongCount: 0,
      score: 1
    });

    const second = scheduleReview(first, 'correct', NOW);
    expect(second.intervalDays).toBe(2);
    expect(second.dueAt).toBe(NOW + 2 * DAY_MS);
    expect(second.correctCount).toBe(2);
    expect(second.score).toBe(2);

    const capped = scheduleReview(word('a', { intervalDays: 100 }).review, 'correct', NOW);
    expect(capped.intervalDays).toBe(120);
  });

  it('makes a wrong answer due immediately and takes a point', () => {
    const reviewed = scheduleReview(
      word('a', { intervalDays: 7, correctCount: 2, wrongCount: 1, score: 2 }).review,
      'wrong',
      NOW
    );

    expect(reviewed).toEqual({
      intervalDays: 0,
      dueAt: NOW,
      correctCount: 2,
      wrongCount: 2,
      score: 1
    });
    expect(isDue(reviewed, NOW)).toBe(true);
  });

  it('lets the score drop below zero', () => {
    const firstMiss = scheduleReview(word('a').review, 'wrong', NOW);
    expect(firstMiss.score).toBe(-1);

    const secondMiss = scheduleReview(firstMiss, 'wrong', NOW);
    expect(secondMiss.score).toBe(-2);
  });

  it('builds a deck of due words with the weakest first', () => {
    const words = [
      word('strong', { intervalDays: 8, dueAt: NOW - 1000, score: 4 }),
      word('fresh'),
      word('lapsed', { intervalDays: 0, dueAt: NOW - 5000, wrongCount: 2 }),
      word('scheduled', { intervalDays: 3, dueAt: NOW + DAY_MS, score: 2 })
    ];

    const deck = buildSessionDeckOrThrow(words);
    expect(deck.map((item) => item.key)).toEqual(['lapsed', 'fresh', 'strong']);
  });

  it('keeps all words prioritized when reviewing everything', () => {
    const words = [
      word('strong', { intervalDays: 8, dueAt: NOW + DAY_MS, score: 5 }),
      word('fresh'),
      word('weak', { intervalDays: 1, wrongCount: 3, score: 1 })
    ];

    expect(sortByPriority(words).map((item) => item.key)).toEqual(['fresh', 'weak', 'strong']);
  });
});

function buildSessionDeckOrThrow(words: SavedWord[]) {
  return buildSessionDeck(words, NOW);
}

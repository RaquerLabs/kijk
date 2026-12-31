import type { SavedWord, WordReview } from '$lib/lesson';

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_INTERVAL_DAYS = 120;

export type ReviewResult = 'correct' | 'wrong';

const POINTS_PER_ANSWER = 1;

export function createEmptyReview(): WordReview {
  return { intervalDays: 0, dueAt: 0, correctCount: 0, wrongCount: 0, score: 0 };
}

export function isDue(review: WordReview, now: number): boolean {
  return review.dueAt <= now;
}

export function scheduleReview(review: WordReview, result: ReviewResult, now: number): WordReview {
  if (result === 'wrong') {
    // A missed word is due immediately so the next sessions bring it back first.
    return {
      intervalDays: 0,
      dueAt: now,
      correctCount: review.correctCount,
      wrongCount: review.wrongCount + 1,
      score: Math.max(0, review.score - POINTS_PER_ANSWER)
    };
  }

  const nextInterval =
    review.intervalDays < 1 ? 1 : Math.min(review.intervalDays * 2, MAX_INTERVAL_DAYS);
  return {
    intervalDays: nextInterval,
    dueAt: now + nextInterval * DAY_MS,
    correctCount: review.correctCount + 1,
    wrongCount: review.wrongCount,
    score: review.score + POINTS_PER_ANSWER
  };
}

// Weakest words first: lowest score, then short intervals, then most misses.
export function sortByPriority(words: SavedWord[]): SavedWord[] {
  return [...words].sort((a, b) => {
    const scoreDiff = a.review.score - b.review.score;
    if (scoreDiff !== 0) return scoreDiff;

    const intervalDiff = a.review.intervalDays - b.review.intervalDays;
    if (intervalDiff !== 0) return intervalDiff;

    const wrongDiff = b.review.wrongCount - a.review.wrongCount;
    if (wrongDiff !== 0) return wrongDiff;

    return a.review.dueAt - b.review.dueAt;
  });
}

export function buildSessionDeck(words: SavedWord[], now: number): SavedWord[] {
  const dueWords = words.filter((word) => isDue(word.review, now));
  return sortByPriority(dueWords);
}

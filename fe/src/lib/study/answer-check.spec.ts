import { describe, expect, it } from 'vitest';
import { isAnswerCorrect } from './answer-check';

describe('answer check', () => {
  it('accepts any sense listed in the saved gloss', () => {
    const gloss = 'a, an; indefinite article, placed before a singular noun';

    expect(isAnswerCorrect('a', gloss)).toBe(true);
    expect(isAnswerCorrect('an', gloss)).toBe(true);
    expect(isAnswerCorrect('indefinite article', gloss)).toBe(true);
  });

  it('ignores case, punctuation, and extra spaces', () => {
    expect(isAnswerCorrect('  TO GO  ', 'to go, to move from one place to another')).toBe(true);
    expect(isAnswerCorrect('in front of', 'before · in front of · for')).toBe(true);
  });

  it('rejects answers that are not part of the meaning', () => {
    expect(isAnswerCorrect('', 'for')).toBe(false);
    expect(isAnswerCorrect('dog', 'for')).toBe(false);
    expect(isAnswerCorrect('at', 'a, an; article')).toBe(false);
  });
});

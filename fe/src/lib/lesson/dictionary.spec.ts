import { describe, expect, it } from 'vitest';
import { dictForWord, lemmaKey, normalizeWord } from './dictionary';

describe('offline dictionary helpers', () => {
  it('normalizes Dutch, English, and Chinese words', () => {
    expect(normalizeWord('Goedemorgen!', 'nl')).toBe('goedemorgen');
    expect(normalizeWord('don’t', 'en')).toBe("don't");
    expect(normalizeWord("'t", 'nl')).toBe("'t");
    expect(normalizeWord('学习。', 'zh')).toBe('学习');
  });

  it('uses backend lookup entries and avoids Dutch fallback leakage into other languages', () => {
    const enLookup = {
      in: { g: 'inside something', pos: 'preposition', ipa: '/ɪn/' }
    };
    expect(dictForWord('in', 'en', enLookup).g).toBe('inside something');
    expect(dictForWord('hallo', 'en', enLookup).g).toBe('—');
    expect(dictForWord('hallo', 'nl').g).toBe('hello');
  });

  it('computes lemmaKey across all languages using lookup entries', () => {
    const nlLookup = {
      fietst: { g: 'to cycle', pos: 'verb', l: 'fietsen' }
    };
    const zhLookup = {
      我們: { g: 'we', pos: '', ipa: 'wǒ men', l: '我们' }
    };

    expect(lemmaKey('fietst', 'nl', nlLookup)).toBe('fietsen');
    expect(lemmaKey('我們', 'zh', zhLookup)).toBe('我们');
  });
});

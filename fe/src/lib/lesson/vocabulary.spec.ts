import { describe, expect, it } from 'vitest';
import { applyLessonDictionary, buildLesson } from './transcript';
import { buildLessonVocabulary } from './vocabulary';

describe('buildLessonVocabulary', () => {
  it('groups inflected forms by lemma, sorts by frequency, and computes coverage', () => {
    const lesson = buildLesson({
      videoId: 'nl123456789',
      title: 'Test Dutch',
      channel: 'Test',
      duration: 10,
      language: 'Dutch',
      languageCode: 'nl',
      captionSource: 'manual captions',
      cached: false,
      captions: {
        events: [
          {
            tStartMs: 0,
            dDurationMs: 4000,
            segs: [{ utf8: 'Ik loop, jij loopt, wij lopen naar huis 2025.' }]
          },
          {
            tStartMs: 4000,
            dDurationMs: 3000,
            segs: [{ utf8: 'Ik ga naar huis.' }]
          }
        ]
      }
    });

    const dictionary = {
      ik: { g: 'I', pos: 'pronoun', ipa: 'ɪk' },
      loop: { g: 'to walk', pos: 'verb', l: 'lopen' },
      loopt: { g: 'to walk', pos: 'verb', l: 'lopen' },
      lopen: { g: 'to walk', pos: 'verb', l: 'lopen' },
      jij: { g: 'you', pos: 'pronoun' },
      wij: { g: 'we', pos: 'pronoun' },
      naar: { g: 'to / towards', pos: 'preposition' },
      huis: { g: 'house / home', pos: 'noun' },
      ga: { g: 'to go', pos: 'verb', l: 'gaan' }
    };

    applyLessonDictionary(lesson, dictionary);
    const vocab = buildLessonVocabulary(lesson, dictionary);

    // Pure number "2025" is excluded; 12 word occurrences remain.
    expect(vocab.totalOccurrences).toBe(12);
    expect(vocab.uniqueCount).toBe(7);
    expect(vocab.repeatedCount).toBe(4);

    // Most frequent lemma first: "lopen" (loop + loopt + lopen = 3x).
    expect(vocab.words[0].key).toBe('lopen');
    expect(vocab.words[0].word).toBe('lopen');
    expect(vocab.words[0].count).toBe(3);
    expect(vocab.words[0].gloss).toBe('to walk');
    expect(vocab.words[0].forms).toEqual(['loop', 'loopt']);
    expect(vocab.words[0].share).toBeCloseTo((3 / 12) * 100, 3);

    // Cumulative coverage reaches 100% at the last word.
    expect(vocab.words.at(-1)?.cumulativeShare).toBeCloseTo(100, 3);
    expect(vocab.topBucketCoverage).toBeCloseTo(100, 3);
  });

  it('keeps Chinese characters as headword and attaches tone-marked Pinyin as reading', () => {
    const lesson = buildLesson({
      videoId: 'zh123456789',
      title: '中文测试',
      channel: 'Test',
      duration: 5,
      language: 'Chinese',
      languageCode: 'zh',
      captionSource: 'manual captions',
      cached: false,
      captions: {
        events: [
          {
            tStartMs: 1000,
            dDurationMs: 2000,
            segs: [{ utf8: '学习中文，学习中文。' }]
          }
        ]
      }
    });

    const dictionary = {
      学习: { g: 'to learn', pos: 'verb', ipa: 'xué xí' },
      中文: { g: 'Chinese', pos: 'noun', ipa: 'Zhōng wén' }
    };

    applyLessonDictionary(lesson, dictionary);
    const vocab = buildLessonVocabulary(lesson, dictionary);

    expect(vocab.words).toHaveLength(2);
    expect(vocab.words[0]).toMatchObject({
      key: '学习',
      word: '学习',
      reading: 'xué xí',
      gloss: 'to learn',
      count: 2
    });
  });

  it('uses the lemma as headword even when the base form appears before more frequent inflections', () => {
    const lesson = buildLesson({
      videoId: 'nl987654321',
      title: 'Zijn forms',
      channel: 'Test',
      duration: 6,
      language: 'Dutch',
      languageCode: 'nl',
      captionSource: 'manual captions',
      cached: false,
      captions: {
        events: [
          {
            tStartMs: 0,
            dDurationMs: 4000,
            segs: [{ utf8: 'Zijn is is is ben geweest.' }]
          }
        ]
      }
    });

    const dictionary = {
      zijn: { g: 'to be', pos: 'verb', ipa: '/zɛi̯n/' },
      is: { g: 'is', pos: 'verb', l: 'zijn', ipa: '/ɪs/' },
      ben: { g: 'am', pos: 'verb', l: 'zijn', ipa: '/bɛn/' },
      geweest: { g: 'been', pos: 'verb', l: 'zijn', ipa: '/ɣəˈʋeːst/' }
    };

    applyLessonDictionary(lesson, dictionary);
    const vocab = buildLessonVocabulary(lesson, dictionary);

    expect(vocab.words).toHaveLength(1);
    expect(vocab.words[0]).toMatchObject({
      key: 'zijn',
      word: 'zijn',
      gloss: 'to be',
      pos: 'verb',
      count: 6,
      forms: ['is', 'ben', 'geweest']
    });
  });
});

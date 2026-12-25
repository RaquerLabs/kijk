import { describe, expect, it } from 'vitest';
import {
  applyLessonDictionary,
  buildLesson,
  formatTranscriptText,
  transcriptFilename
} from './transcript';

describe('transcript download helpers', () => {
  it('formats lesson lines with punctuation and trailing newline', () => {
    const text = formatTranscriptText({
      lines: [
        {
          tr: '',
          w: [
            { w: 'Hallo', p: ',', s: 0, e: 0.5 },
            { w: 'wereld', p: '!', s: 0.5, e: 1.0 }
          ]
        },
        {
          tr: '',
          w: [
            { w: 'Hoe', s: 1.0, e: 1.3 },
            { w: 'gaat', s: 1.3, e: 1.6 },
            { w: 'het', p: '?', s: 1.6, e: 2.0 }
          ]
        }
      ]
    });

    expect(text).toBe('Hallo, wereld!\nHoe gaat het?\n');
  });

  it('returns empty string for empty transcript', () => {
    expect(formatTranscriptText({ lines: [] })).toBe('');
  });

  it('builds safe filenames for Latin, Unicode, and fallback titles', () => {
    expect(
      transcriptFilename({
        title: 'Easy Dutch 1 - Basic Phrases / Streets?',
        videoId: 'sgiDZvYZyMQ'
      })
    ).toBe('Easy-Dutch-1-Basic-Phrases-Streets.txt');

    expect(
      transcriptFilename({
        title: '你好世界：中文课',
        videoId: 'abc12345678'
      })
    ).toBe('你好世界：中文课.txt');

    expect(
      transcriptFilename({
        title: '///',
        videoId: 'abc12345678'
      })
    ).toBe('abc12345678.txt');
  });

  it('segments Chinese captions into words and formats without spaces', () => {
    const lesson = buildLesson({
      videoId: 'zh123456789',
      title: '中文课',
      channel: 'Test',
      duration: 5,
      language: 'Chinese',
      languageCode: 'zh',
      captionSource: 'auto captions',
      cached: false,
      captions: {
        events: [
          {
            tStartMs: 0,
            dDurationMs: 2000,
            segs: [{ utf8: '大家好，今天我们学习中文。' }]
          }
        ]
      }
    });

    expect(lesson.tokens.length).toBeGreaterThan(3);
    expect(formatTranscriptText(lesson)).toBe('大家好，今天我们学习中文。\n');

    applyLessonDictionary(lesson, {
      大家: { g: 'everyone', pos: '', ipa: 'dà jiā' },
      好: { g: 'good', pos: '', ipa: 'hǎo' },
      大家好: { g: 'hello everyone', pos: '', ipa: 'dà jiā hǎo' },
      今天: { g: 'today', pos: '', ipa: 'jīn tiān' },
      我们: { g: 'we', pos: '', ipa: 'wǒ men' },
      学习: { g: 'to learn', pos: '', ipa: 'xué xí' },
      中文: { g: 'Chinese', pos: '', ipa: 'Zhōng wén' }
    });

    expect(lesson.tokens.every((token) => Boolean(token.display))).toBe(true);
    expect(lesson.lines[0].w[0]).toBe(lesson.tokens[0]);
    expect(formatTranscriptText(lesson)).toContain('jīn tiān');
    expect(formatTranscriptText(lesson)).toContain('xué xí');
    expect(formatTranscriptText(lesson)).toContain('Zhōng wén。');
  });
});

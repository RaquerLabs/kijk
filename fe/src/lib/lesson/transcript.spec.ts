import { describe, expect, it } from 'vitest';
import { buildLesson, formatTranscriptText, transcriptFilename } from './transcript';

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
  });
});

import {
  FALLBACK_WORD_MS,
  MAX_WORD_DURATION_SECONDS,
  MAX_WORDS_PER_SENTENCE,
  MIN_WORD_DURATION_SECONDS
} from './constants';
import { dictForWord, lemmaKey } from './dictionary';
import type {
  DictionaryEntry,
  Json3Captions,
  Json3Segment,
  Lesson,
  LessonLine,
  LessonPayload,
  LessonWord,
  Token
} from './types';

const TRAILING_PUNCTUATION = /[.,!?;:…"”’)\]，。！？；：、（）《》【】]+$/u;
const SENTENCE_END = /[.!?…！？。]/;
const zhSegmenter =
  typeof Intl !== 'undefined' && 'Segmenter' in Intl
    ? new Intl.Segmenter('zh', { granularity: 'word' })
    : undefined;

interface DraftWord {
  w: string;
  p?: string;
}

interface TimedDraftWord extends DraftWord {
  startMs: number;
  endLimitMs: number;
}

interface SegmentWords {
  words: DraftWord[];
  offsetMs?: number;
}

interface LineDraft {
  words: TimedDraftWord[];
}

export function buildLesson(payload: LessonPayload): Lesson {
  const lineDrafts = buildLineDrafts(payload.captions, payload.languageCode);
  const lines = buildLessonLines(lineDrafts);
  const { tokens, tokenStart } = buildTokens(lines, payload.languageCode);
  const lastWordEnd = tokens.at(-1)?.e ?? 0;

  return {
    videoId: payload.videoId,
    title: payload.title,
    channel: payload.channel,
    duration: Math.max(payload.duration ?? 0, lastWordEnd),
    language: payload.language,
    languageCode: payload.languageCode,
    captionSource: payload.captionSource,
    cached: payload.cached,
    lines,
    tokens,
    tokenStart
  };
}

function buildLineDrafts(captions: Json3Captions, languageCode: string): LineDraft[] {
  const eventDrafts: LineDraft[] = [];

  for (const event of captions.events ?? []) {
    const segments = groupSegmentWords(event.segs ?? [], languageCode);
    if (segments.length === 0) continue;

    const eventStartMs = event.tStartMs ?? 0;
    const eventDurationMs = Math.max(0, event.dDurationMs ?? 0);
    const timedWords = hasExplicitOffsets(segments)
      ? placeBySegmentOffsets(segments, eventStartMs, eventDurationMs)
      : distributeAcrossEvent(segments, eventStartMs, eventDurationMs);
    if (timedWords.length === 0) continue;

    const fallbackEndMs = eventStartMs + timedWords.length * FALLBACK_WORD_MS;
    const eventEndMs = eventStartMs + eventDurationMs;
    const endLimitMs = eventEndMs > eventStartMs ? eventEndMs : fallbackEndMs;

    eventDrafts.push({
      words: timedWords.map((word) => ({ ...word, endLimitMs }))
    });
  }

  return groupIntoLines(eventDrafts);
}

function groupIntoLines(eventDrafts: LineDraft[]): LineDraft[] {
  const hasSentencePunctuation = eventDrafts.some((draft) =>
    draft.words.some((word) => word.p && SENTENCE_END.test(word.p))
  );
  if (!hasSentencePunctuation) return eventDrafts;

  const lines: LineDraft[] = [];
  let current: TimedDraftWord[] = [];

  for (const eventDraft of eventDrafts) {
    for (const word of eventDraft.words) {
      current.push(word);

      const sentenceEnded = word.p !== undefined && SENTENCE_END.test(word.p);
      const lineFull = current.length >= MAX_WORDS_PER_SENTENCE;
      if (sentenceEnded || lineFull) {
        lines.push({ words: current });
        current = [];
      }
    }
  }

  if (current.length > 0) lines.push({ words: current });
  return lines;
}

function splitSegmentTokens(text: string, languageCode: string): string[] {
  if (languageCode !== 'zh') return text.split(' ');
  if (zhSegmenter) {
    const tokens: string[] = [];
    for (const part of zhSegmenter.segment(text)) {
      const piece = part.segment.trim();
      if (piece) tokens.push(piece);
    }
    return tokens;
  }
  return [...text].filter((ch) => ch.trim().length > 0);
}

function groupSegmentWords(segs: Json3Segment[], languageCode: string): SegmentWords[] {
  const groups: SegmentWords[] = [];
  let lastWord: DraftWord | undefined;

  for (const seg of segs) {
    const text = (seg.utf8 ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const words: DraftWord[] = [];
    for (const rawToken of splitSegmentTokens(text, languageCode)) {
      const punctuation = rawToken.match(TRAILING_PUNCTUATION)?.[0] ?? '';
      const wordText = punctuation ? rawToken.slice(0, -punctuation.length) : rawToken;

      if (!wordText) {
        if (lastWord && punctuation) {
          lastWord.p = `${lastWord.p ?? ''}${punctuation}`;
        }
        continue;
      }

      const word: DraftWord = punctuation ? { w: wordText, p: punctuation } : { w: wordText };
      words.push(word);
      lastWord = word;
    }

    if (words.length === 0) continue;
    groups.push({
      words,
      offsetMs: typeof seg.tOffsetMs === 'number' ? seg.tOffsetMs : undefined
    });
  }

  return groups;
}

function hasExplicitOffsets(segments: SegmentWords[]): boolean {
  return segments.some((segment) => segment.offsetMs !== undefined);
}

function distributeAcrossEvent(
  segments: SegmentWords[],
  eventStartMs: number,
  eventDurationMs: number
): TimedDraftWord[] {
  const words = segments.flatMap((segment) => segment.words);
  const span = eventDurationMs > 0 ? eventDurationMs : words.length * FALLBACK_WORD_MS;

  return words.map((word, index) => ({
    ...word,
    startMs: eventStartMs + (span * index) / words.length,
    endLimitMs: eventStartMs + eventDurationMs
  }));
}

function placeBySegmentOffsets(
  segments: SegmentWords[],
  eventStartMs: number,
  eventDurationMs: number
): TimedDraftWord[] {
  let lastOffset = 0;
  const groups = segments.map((segment) => {
    if (segment.offsetMs !== undefined) lastOffset = segment.offsetMs;
    return { words: segment.words, offsetMs: lastOffset };
  });

  const words: TimedDraftWord[] = [];

  groups.forEach((group, groupIndex) => {
    const nextGroup = groups[groupIndex + 1];
    const hasLaterAnchor = nextGroup !== undefined && nextGroup.offsetMs > group.offsetMs;
    const nextAnchor = hasLaterAnchor ? nextGroup.offsetMs : undefined;
    const fallbackSpan = group.words.length * FALLBACK_WORD_MS;
    const groupEnd = nextAnchor ?? Math.max(eventDurationMs, group.offsetMs + fallbackSpan);
    const span = Math.max(groupEnd - group.offsetMs, group.words.length * 50);

    group.words.forEach((word, wordIndex) => {
      words.push({
        ...word,
        startMs: eventStartMs + group.offsetMs + (span * wordIndex) / group.words.length,
        endLimitMs: eventStartMs + eventDurationMs
      });
    });
  });

  return words;
}

function buildLessonLines(lines: LineDraft[]): LessonLine[] {
  const allWords = lines.flatMap((line) => line.words);
  const starts = allWords.map((word) => msToSeconds(word.startMs));
  const ends = allWords.map((word, index) => {
    const start = starts[index];
    const nextStart = starts[index + 1];
    const limit = msToSeconds(word.endLimitMs);
    const naturalEnd = Math.min(nextStart ?? limit, limit);
    const boundedEnd = Math.max(
      start + MIN_WORD_DURATION_SECONDS,
      Math.min(naturalEnd, start + MAX_WORD_DURATION_SECONDS)
    );
    return roundToMillis(boundedEnd);
  });

  const result: LessonLine[] = [];
  let wordIndex = 0;

  for (const line of lines) {
    const words: LessonWord[] = line.words.map((word) => {
      const index = wordIndex++;
      const lessonWord: LessonWord = {
        w: word.w,
        s: starts[index],
        e: ends[index]
      };
      if (word.p) lessonWord.p = word.p;
      return lessonWord;
    });
    result.push({ tr: '', w: words });
  }

  return result;
}

function buildTokens(
  lines: LessonLine[],
  languageCode: string
): { tokens: Token[]; tokenStart: number[] } {
  const tokens: Token[] = [];
  const tokenStart: number[] = [];

  lines.forEach((line, lineIndex) => {
    tokenStart.push(tokens.length);
    line.w.forEach((word, li) => {
      tokens.push({
        ...word,
        idx: tokens.length,
        line: lineIndex,
        li,
        lemma: lemmaKey(word.w, languageCode)
      });
    });
  });

  return { tokens, tokenStart };
}

function msToSeconds(ms: number): number {
  return Math.round(ms) / 1000;
}

function roundToMillis(seconds: number): number {
  return Math.round(seconds * 1000) / 1000;
}

export function applyLessonDictionary(
  lesson: Lesson,
  entries: Readonly<Record<string, DictionaryEntry>>
): void {
  const showPinyin = lesson.languageCode === 'zh';

  for (const token of lesson.tokens) {
    token.lemma = lemmaKey(token.w, lesson.languageCode, entries);
    if (!showPinyin) continue;

    const pinyin = dictForWord(token.w, lesson.languageCode, entries).ipa?.trim();
    if (!pinyin) continue;

    token.display = pinyin;
    const lineWord = lesson.lines[token.line]?.w[token.li];
    if (lineWord) lineWord.display = pinyin;
  }
}

export function formatTranscriptText(
  lesson: Pick<Lesson, 'lines'> & { languageCode?: string }
): string {
  if (lesson.lines.length === 0) return '';
  const hasDisplayText = lesson.lines.some((line) => line.w.some((word) => Boolean(word.display)));
  const separator = lesson.languageCode === 'zh' && !hasDisplayText ? '' : ' ';
  return (
    lesson.lines
      .map((line) =>
        line.w.map((word) => `${word.display ?? word.w}${word.p ?? ''}`).join(separator)
      )
      .join('\n') + '\n'
  );
}

export function transcriptFilename(lesson: Pick<Lesson, 'title' | 'videoId'>): string {
  const cleaned = lesson.title
    .replace(/[<>:"/\\|?*\p{Cc}]+/gu, ' ')
    .trim()
    .replace(/[\s-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
  const base = cleaned || lesson.videoId || 'transcript';
  return `${base}.txt`;
}

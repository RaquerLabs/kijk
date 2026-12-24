import { lemmaKey } from './dictionary';
import type {
  Json3Captions,
  Json3Segment,
  Lesson,
  LessonLine,
  LessonPayload,
  LessonWord,
  Token
} from './types';

const MIN_WORD_DURATION_SECONDS = 0.06;
const MAX_WORD_DURATION_SECONDS = 2.5;
const FALLBACK_WORD_MS = 250;
const MAX_WORDS_PER_SENTENCE = 18;
const TRAILING_PUNCTUATION = /[.,!?;:…"”’)\]]+$/u;
const SENTENCE_END = /[.!?…]/;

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
  const lineDrafts = buildLineDrafts(payload.captions);
  const lines = buildLessonLines(lineDrafts);
  const { tokens, tokenStart } = buildTokens(lines);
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

function buildLineDrafts(captions: Json3Captions): LineDraft[] {
  const eventDrafts: LineDraft[] = [];

  for (const event of captions.events ?? []) {
    const segments = groupSegmentWords(event.segs ?? []);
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

function groupSegmentWords(segs: Json3Segment[]): SegmentWords[] {
  const groups: SegmentWords[] = [];
  let lastWord: DraftWord | undefined;

  for (const seg of segs) {
    const text = (seg.utf8 ?? '').replace(/\s+/g, ' ').trim();
    if (!text) continue;

    const words: DraftWord[] = [];
    for (const rawToken of text.split(' ')) {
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
    const nextAnchor =
      nextGroup && nextGroup.offsetMs > group.offsetMs ? nextGroup.offsetMs : undefined;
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

function buildTokens(lines: LessonLine[]): { tokens: Token[]; tokenStart: number[] } {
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
        lemma: lemmaKey(word.w)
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

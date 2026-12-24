import raw from './sample.json';

export interface LessonWord {
  w: string;
  s: number;
  e: number;
  p?: string;
}

export interface LessonLine {
  tr: string;
  w: LessonWord[];
}

export interface DictionaryEntry {
  g: string;
  pos: string;
  ipa?: string;
  l?: string;
  note?: string;
  also?: string[];
}

export interface Token extends LessonWord {
  idx: number;
  line: number;
  li: number;
  lemma: string;
}

export interface SavedWord {
  key: string;
  word: string;
  gloss: string;
}

export const LESSON = {
  videoId: raw.videoId,
  title: raw.title,
  channel: raw.channel,
  language: raw.language,
  captionSource: raw.captionSource,
  videoLength: raw.videoLength,
  lines: raw.lines as LessonLine[],
  dict: raw.dict as Record<string, DictionaryEntry>
};

export const DURATION = LESSON.lines[LESSON.lines.length - 1].w.at(-1)?.e ?? 0;
export const MAX_STOPS = 10;
export const SPEEDS = [0.75, 1, 1.25];

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
}

export function dictForWord(word: string): DictionaryEntry {
  return LESSON.dict[normalizeWord(word)] ?? { g: '—', pos: 'word', ipa: '' };
}

export function lemmaKey(word: string): string {
  const entry = dictForWord(word);
  return normalizeWord(entry.l ?? word);
}

export const TOKENS: Token[] = [];
export const TOKEN_START: number[] = [];

for (const [lineIndex, line] of LESSON.lines.entries()) {
  TOKEN_START.push(TOKENS.length);
  line.w.forEach((word, li) => {
    TOKENS.push({
      ...word,
      idx: TOKENS.length,
      line: lineIndex,
      li,
      lemma: lemmaKey(word.w)
    });
  });
}

/** Index of the last token that starts at or before `seconds`; -1 before the first word. */
export function timeToToken(seconds: number): number {
  const ms = seconds * 1000;
  let lo = 0;
  let hi = TOKENS.length - 1;
  let answer = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (TOKENS[mid].s * 1000 <= ms) {
      answer = mid;
      lo = mid + 1;
    } else {
      hi = mid - 1;
    }
  }
  return answer;
}

export function fmtTimeMs(seconds: number): string {
  const totalMs = Math.round(Math.max(0, seconds) * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

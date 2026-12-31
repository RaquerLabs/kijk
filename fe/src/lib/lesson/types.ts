export interface LessonWord {
  w: string;
  display?: string;
  s: number;
  e: number;
  p?: string;
}

export interface LessonLine {
  tr: string;
  w: Token[];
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

export interface WordReview {
  intervalDays: number;
  dueAt: number;
  correctCount: number;
  wrongCount: number;
  score: number;
}

export interface SavedWord {
  key: string;
  word: string;
  gloss: string;
  languageCode: string;
  review: WordReview;
}

export interface Lesson {
  videoId: string;
  title: string;
  channel: string;
  duration: number;
  language: string;
  languageCode: string;
  captionSource: string;
  cached: boolean;
  lines: LessonLine[];
  tokens: Token[];
}

export interface Json3Segment {
  utf8?: string;
  tOffsetMs?: number;
}

export interface Json3Event {
  tStartMs?: number;
  dDurationMs?: number;
  segs?: Json3Segment[];
}

export interface Json3Captions {
  events?: Json3Event[];
}

export interface LessonPayload {
  videoId: string;
  title: string;
  channel: string;
  duration: number;
  language: string;
  languageCode: string;
  captionSource: string;
  captions: Json3Captions;
  cached: boolean;
}

export interface CachedVideo {
  videoId: string;
  languageCode: string;
  language: string;
  title: string;
  channel: string;
  duration: number;
  captionSource: string;
  lastAccessedAt: string;
}

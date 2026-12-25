import { dictForWord, lemmaKey, normalizeWord } from './dictionary';
import type { DictionaryEntry, Lesson } from './types';

export interface LessonVocabWord {
  key: string;
  word: string;
  speakText: string;
  reading: string;
  gloss: string;
  pos: string;
  also: string[];
  forms: string[];
  count: number;
  share: number;
  cumulativeShare: number;
  firstTime: number;
}

export interface LessonVocabulary {
  words: LessonVocabWord[];
  totalOccurrences: number;
  uniqueCount: number;
  repeatedCount: number;
  topBucketSize: number;
  topBucketCoverage: number;
}

interface WordAccumulator {
  key: string;
  lemmaLabel: string;
  entry: DictionaryEntry;
  count: number;
  firstTime: number;
  firstIndex: number;
  pinyin: string;
  surfaceCounts: Map<string, number>;
  surfaceOrder: string[];
}

const DEFAULT_TOP_BUCKET_SIZE = 20;

export function buildLessonVocabulary(
  lesson: Lesson,
  dictionary: Readonly<Record<string, DictionaryEntry>>
): LessonVocabulary {
  const accumulators = new Map<string, WordAccumulator>();
  let totalOccurrences = 0;

  for (const token of lesson.tokens) {
    const normalized = normalizeWord(token.w, lesson.languageCode);
    if (!normalized) continue;

    totalOccurrences++;
    const key = token.lemma || lemmaKey(token.w, lesson.languageCode, dictionary);
    if (!key) continue;

    const existing = accumulators.get(key);
    const entry = dictForWord(token.w, lesson.languageCode, dictionary);
    if (existing) {
      existing.count++;
      if (!existing.lemmaLabel && entry.l) existing.lemmaLabel = entry.l;
      if (!existing.pinyin && token.display && token.display !== token.w) {
        existing.pinyin = token.display;
      }
      recordSurfaceForm(existing, token.w);
      continue;
    }

    const acc: WordAccumulator = {
      key,
      lemmaLabel: entry.l ?? '',
      entry,
      count: 1,
      firstTime: token.s,
      firstIndex: token.idx,
      pinyin: token.display && token.display !== token.w ? token.display : '',
      surfaceCounts: new Map(),
      surfaceOrder: []
    };
    recordSurfaceForm(acc, token.w);
    accumulators.set(key, acc);
  }

  const sorted = [...accumulators.values()].sort(
    (a, b) => b.count - a.count || a.firstIndex - b.firstIndex
  );

  const isChinese = lesson.languageCode === 'zh';
  let runningCount = 0;
  let repeatedCount = 0;

  const words: LessonVocabWord[] = sorted.map((acc) => {
    runningCount += acc.count;
    if (acc.count >= 2) repeatedCount++;

    const headword = pickHeadword(acc, isChinese);
    const lemmaEntry = dictForWord(headword, lesson.languageCode, dictionary);
    const samePartOfSpeech = !acc.entry.pos || !lemmaEntry.pos || lemmaEntry.pos === acc.entry.pos;
    const useLemmaEntry = lemmaEntry.g !== '—' && (samePartOfSpeech || acc.entry.g === '—');
    const primaryEntry = useLemmaEntry ? lemmaEntry : acc.entry;
    const gloss = primaryEntry.g;
    const pos = primaryEntry.pos || acc.entry.pos;
    const also = primaryEntry.also?.length ? primaryEntry.also : (acc.entry.also ?? []);
    const reading = isChinese
      ? acc.pinyin || primaryEntry.ipa || acc.entry.ipa || ''
      : primaryEntry.ipa || acc.entry.ipa || '';
    const forms = collectVariantForms(acc, headword, lesson.languageCode);
    const share = totalOccurrences > 0 ? (acc.count / totalOccurrences) * 100 : 0;
    const cumulativeShare = totalOccurrences > 0 ? (runningCount / totalOccurrences) * 100 : 0;

    return {
      key: acc.key,
      word: headword,
      speakText: headword,
      reading,
      gloss,
      pos,
      also,
      forms,
      count: acc.count,
      share,
      cumulativeShare,
      firstTime: acc.firstTime
    };
  });

  const topBucketSize = Math.min(DEFAULT_TOP_BUCKET_SIZE, words.length);
  const topBucketCoverage = topBucketSize > 0 ? words[topBucketSize - 1].cumulativeShare : 0;

  return {
    words,
    totalOccurrences,
    uniqueCount: words.length,
    repeatedCount,
    topBucketSize,
    topBucketCoverage
  };
}

function recordSurfaceForm(acc: WordAccumulator, rawWord: string) {
  const form = rawWord.trim();
  if (!form) return;

  const current = acc.surfaceCounts.get(form);
  if (current === undefined) {
    acc.surfaceOrder.push(form);
    acc.surfaceCounts.set(form, 1);
    return;
  }
  acc.surfaceCounts.set(form, current + 1);
}

function pickHeadword(acc: WordAccumulator, isChinese: boolean): string {
  if (acc.lemmaLabel) return acc.lemmaLabel;
  // When multiple distinct forms share a lemma key, display the lemma key itself rather than an inflected surface form.
  if (acc.surfaceOrder.length > 1) return acc.key;

  const onlyForm = acc.surfaceOrder[0] ?? acc.key;
  return isChinese ? onlyForm : onlyForm.toLowerCase();
}

function collectVariantForms(
  acc: WordAccumulator,
  headword: string,
  languageCode: string
): string[] {
  const headNorm = normalizeWord(headword, languageCode);
  const seen = new Set<string>([headNorm]);
  const variants: string[] = [];

  for (const form of acc.surfaceOrder) {
    const norm = normalizeWord(form, languageCode);
    if (!norm || seen.has(norm)) continue;
    seen.add(norm);
    variants.push(languageCode === 'zh' ? form : form.toLowerCase());
  }

  return variants;
}

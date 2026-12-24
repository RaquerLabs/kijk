import rawDictionary from './dictionary.json';
import type { DictionaryEntry } from './types';

const CURATED_NL_DICTIONARY = rawDictionary as Record<string, DictionaryEntry>;
const UNKNOWN_ENTRY: DictionaryEntry = { g: '—', pos: '', ipa: '' };
const CJK_PATTERN = /[\u3400-\u9fff\uf900-\ufaff]/;
const NON_CJK_PATTERN = /[^\u3400-\u9fff\uf900-\ufaff]/g;
const LATIN_TRIM_PATTERN = /^[^\p{L}']+|[^\p{L}]+$/gu;

export function normalizeWord(word: string, languageCode?: string): string {
  const normalized = word.normalize('NFC').trim();
  if (!normalized) return '';

  if (languageCode === 'zh' || CJK_PATTERN.test(normalized)) {
    return normalized.replace(NON_CJK_PATTERN, '');
  }

  return normalized.toLowerCase().replace(/’/g, "'").replace(LATIN_TRIM_PATTERN, '');
}

export function dictForWord(
  word: string,
  languageCode?: string,
  lookup?: Readonly<Record<string, DictionaryEntry>>
): DictionaryEntry {
  const key = normalizeWord(word, languageCode);
  if (!key) return UNKNOWN_ENTRY;

  const matched = lookup?.[key];
  if (matched) return matched;

  if (!languageCode || languageCode === 'nl') {
    const curated = CURATED_NL_DICTIONARY[key];
    if (curated) return curated;
  }

  return UNKNOWN_ENTRY;
}

export function lemmaKey(
  word: string,
  languageCode?: string,
  lookup?: Readonly<Record<string, DictionaryEntry>>
): string {
  const entry = dictForWord(word, languageCode, lookup);
  return normalizeWord(entry.l || word, languageCode);
}

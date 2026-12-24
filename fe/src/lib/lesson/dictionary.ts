import rawDictionary from './dictionary.json';
import type { DictionaryEntry } from './types';

const DICTIONARY = rawDictionary as Record<string, DictionaryEntry>;
const UNKNOWN_ENTRY: DictionaryEntry = { g: '—', pos: '', ipa: '' };

export function normalizeWord(word: string): string {
  return word.toLowerCase().replace(/[^a-zà-ÿ]/g, '');
}

export function dictForWord(word: string): DictionaryEntry {
  return DICTIONARY[normalizeWord(word)] ?? UNKNOWN_ENTRY;
}

export function lemmaKey(word: string): string {
  const entry = dictForWord(word);
  return normalizeWord(entry.l ?? word);
}

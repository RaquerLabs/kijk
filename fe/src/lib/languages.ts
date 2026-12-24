export const LANGUAGE_CODES = ['zh', 'nl', 'en'] as const;

export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export const DEFAULT_LANGUAGE_CODE: LanguageCode = 'en';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  flag: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'zh', label: 'Chinese', flag: '🇨🇳' },
  { code: 'nl', label: 'Dutch', flag: '🇳🇱' },
  { code: 'en', label: 'English', flag: '🇬🇧' }
];

const PREFERENCE_KEY = 'kijk.language';

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  if (value === null || value === undefined) return false;
  return (LANGUAGE_CODES as readonly string[]).includes(value);
}

export function languageLabel(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.label ?? code;
}

export function savePreferredLanguage(code: LanguageCode) {
  try {
    localStorage.setItem(PREFERENCE_KEY, code);
  } catch {
    // Storage can be unavailable in private browsing; the in-memory selection still works.
  }
}

export function loadPreferredLanguage(): LanguageCode {
  let stored: string | null = null;
  try {
    stored = localStorage.getItem(PREFERENCE_KEY);
  } catch {
    // Fall through to the default when storage is unavailable.
  }

  if (isLanguageCode(stored)) return stored;

  savePreferredLanguage(DEFAULT_LANGUAGE_CODE);
  return DEFAULT_LANGUAGE_CODE;
}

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

export function isLanguageCode(value: string | null | undefined): value is LanguageCode {
  if (value === null || value === undefined) return false;
  return (LANGUAGE_CODES as readonly string[]).includes(value);
}

export function languageLabel(code: string): string {
  return LANGUAGES.find((language) => language.code === code)?.label ?? code;
}

export async function fetchPreferredLanguage(signal?: AbortSignal): Promise<LanguageCode> {
  if (typeof fetch !== 'function') return DEFAULT_LANGUAGE_CODE;

  try {
    const response = await fetch('/api/kijk/preferences', { signal });
    if (!response.ok) return DEFAULT_LANGUAGE_CODE;

    const payload = (await response.json()) as { languageCode?: string };
    return isLanguageCode(payload.languageCode) ? payload.languageCode : DEFAULT_LANGUAGE_CODE;
  } catch {
    return DEFAULT_LANGUAGE_CODE;
  }
}

export async function savePreferredLanguage(code: LanguageCode): Promise<void> {
  if (typeof fetch !== 'function') return;

  try {
    await fetch('/api/kijk/preferences', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ languageCode: code }),
      keepalive: true
    });
  } catch {
    // Ignore transient network errors; in-memory state stays updated.
  }
}

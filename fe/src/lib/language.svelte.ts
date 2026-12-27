import { loadPreferredLanguage, savePreferredLanguage, type LanguageCode } from './languages';

/**
 * Shared reactive preferred language state kept in sync with localStorage
 * across the header, home page, video lessons, and speak lab.
 */
class PreferredLanguageStore {
  #current = $state<LanguageCode>(loadPreferredLanguage());

  get current(): LanguageCode {
    return this.#current;
  }

  set(code: LanguageCode): void {
    this.#current = code;
    savePreferredLanguage(code);
  }
}

export const preferredLanguage = new PreferredLanguageStore();

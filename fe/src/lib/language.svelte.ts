import {
  DEFAULT_LANGUAGE_CODE,
  fetchPreferredLanguage,
  savePreferredLanguage,
  type LanguageCode
} from './languages';

/**
 * Shared reactive preferred language state persisted in the PocketBase database
 * via `/api/kijk/preferences`.
 */
class PreferredLanguageStore {
  #current = $state<LanguageCode>(DEFAULT_LANGUAGE_CODE);
  #loaded = $state(false);
  #dirty = false;
  #loadPromise: Promise<LanguageCode> | null = null;

  get current(): LanguageCode {
    return this.#current;
  }

  get loaded(): boolean {
    return this.#loaded;
  }

  load(): Promise<LanguageCode> {
    if (this.#loaded) return Promise.resolve(this.#current);
    if (this.#loadPromise) return this.#loadPromise;

    this.#loadPromise = fetchPreferredLanguage()
      .then((code) => {
        if (!this.#dirty) {
          this.#current = code;
        }
        this.#loaded = true;
        return this.#current;
      })
      .finally(() => {
        this.#loadPromise = null;
      });

    return this.#loadPromise;
  }

  set(code: LanguageCode): void {
    this.#dirty = true;
    this.#loaded = true;
    this.#current = code;
    void savePreferredLanguage(code);
  }
}

export const preferredLanguage = new PreferredLanguageStore();

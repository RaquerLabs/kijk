import { beforeEach, describe, expect, it } from 'vitest';
import { loadStudyState, saveStudyState, studyStorageKey } from './storage';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return [...store.keys()][index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    }
  };
}

describe('study localStorage persistence', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'localStorage', {
      value: createMemoryStorage(),
      configurable: true
    });
  });

  it('saves and reloads saved words, stops, and stopped video time', () => {
    saveStudyState(
      'abc123',
      'nl',
      {
        savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
        stops: [4.25, 18.7564],
        currentTime: 32.1234
      },
      120
    );

    expect(loadStudyState('abc123', 'nl', 120)).toEqual({
      savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
      stops: [4.25, 18.756],
      currentTime: 32.123
    });
  });

  it('isolates state per video and language', () => {
    saveStudyState(
      'videoA',
      'nl',
      {
        savedWords: [{ key: 'hoi', word: 'hoi', gloss: 'hi' }],
        stops: [10],
        currentTime: 15
      },
      100
    );

    expect(loadStudyState('videoB', 'nl', 100)).toEqual({
      savedWords: [],
      stops: [],
      currentTime: 0
    });
    expect(loadStudyState('videoA', 'en', 100)).toEqual({
      savedWords: [],
      stops: [],
      currentTime: 0
    });
  });

  it('removes the key when all persisted fields are empty/default', () => {
    saveStudyState(
      'abc123',
      'nl',
      {
        savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
        stops: [5],
        currentTime: 12
      },
      100
    );
    expect(localStorage.getItem(studyStorageKey('abc123', 'nl'))).not.toBeNull();

    saveStudyState('abc123', 'nl', { savedWords: [], stops: [], currentTime: 0 }, 100);
    expect(localStorage.getItem(studyStorageKey('abc123', 'nl'))).toBeNull();
  });

  it('sanitizes corrupt JSON, duplicates, out-of-range timestamps, and excess stops', () => {
    localStorage.setItem(studyStorageKey('bad', 'nl'), '{not-json');
    expect(loadStudyState('bad', 'nl', 60)).toEqual({
      savedWords: [],
      stops: [],
      currentTime: 0
    });

    localStorage.setItem(
      studyStorageKey('clamped', 'nl'),
      JSON.stringify({
        savedWords: [
          { key: 'a', word: 'a', gloss: 'one' },
          { key: 'a', word: 'a', gloss: 'duplicate' },
          { key: '', word: 'invalid', gloss: 'skip' },
          null
        ],
        stops: [-5, 10, 999, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11],
        currentTime: 500
      })
    );

    const loaded = loadStudyState('clamped', 'nl', 60);
    expect(loaded.savedWords).toEqual([{ key: 'a', word: 'a', gloss: 'one' }]);
    expect(loaded.stops).toEqual([10, 60, 1, 2, 3, 4, 5, 6, 7, 8]);
    expect(loaded.currentTime).toBe(60);
  });
});

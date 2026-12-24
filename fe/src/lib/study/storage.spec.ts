import { beforeEach, describe, expect, it } from 'vitest';
import { createEmptyStops, loadStudyState, saveStudyState, studyStorageKey } from './storage';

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

  it('saves and reloads saved words, sparse stop slots, and stopped video time', () => {
    const stops = createEmptyStops();
    stops[1] = 4.25;
    stops[4] = 18.7564;

    saveStudyState(
      'abc123',
      'nl',
      {
        savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
        stops,
        currentTime: 32.1234
      },
      120
    );

    const expectedStops = createEmptyStops();
    expectedStops[1] = 4.25;
    expectedStops[4] = 18.756;

    expect(loadStudyState('abc123', 'nl', 120)).toEqual({
      savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
      stops: expectedStops,
      currentTime: 32.123
    });
  });

  it('isolates state per video and language', () => {
    const stops = createEmptyStops();
    stops[1] = 10;

    saveStudyState(
      'videoA',
      'nl',
      {
        savedWords: [{ key: 'hoi', word: 'hoi', gloss: 'hi' }],
        stops,
        currentTime: 15
      },
      100
    );

    expect(loadStudyState('videoB', 'nl', 100)).toEqual({
      savedWords: [],
      stops: createEmptyStops(),
      currentTime: 0
    });
    expect(loadStudyState('videoA', 'en', 100)).toEqual({
      savedWords: [],
      stops: createEmptyStops(),
      currentTime: 0
    });
  });

  it('removes the key when all persisted fields are empty/default', () => {
    const stops = createEmptyStops();
    stops[1] = 5;

    saveStudyState(
      'abc123',
      'nl',
      {
        savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
        stops,
        currentTime: 12
      },
      100
    );
    expect(localStorage.getItem(studyStorageKey('abc123', 'nl'))).not.toBeNull();

    saveStudyState(
      'abc123',
      'nl',
      { savedWords: [], stops: createEmptyStops(), currentTime: 0 },
      100
    );
    expect(localStorage.getItem(studyStorageKey('abc123', 'nl'))).toBeNull();
  });

  it('sanitizes corrupt JSON, duplicates, out-of-range timestamps, and excess stops', () => {
    localStorage.setItem(studyStorageKey('bad', 'nl'), '{not-json');
    expect(loadStudyState('bad', 'nl', 60)).toEqual({
      savedWords: [],
      stops: createEmptyStops(),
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
        stops: [-5, 10, 999, null, 2, 3, 4, 5, 6, 7, 8, 9],
        currentTime: 500
      })
    );

    const loaded = loadStudyState('clamped', 'nl', 60);
    expect(loaded.savedWords).toEqual([{ key: 'a', word: 'a', gloss: 'one' }]);
    expect(loaded.stops).toEqual([null, 10, 60, null, 2, 3, 4, 5, 6, 7]);
    expect(loaded.currentTime).toBe(60);
  });
});

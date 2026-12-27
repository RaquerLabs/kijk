import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  createEmptyStops,
  loadStudyState,
  parseStudyState,
  saveStudyState,
  studyStateUrl
} from './storage';

describe('study database persistence', () => {
  let db: Map<string, string>;

  beforeEach(() => {
    db = new Map<string, string>();
    vi.stubGlobal(
      'fetch',
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = String(input);
        const method = init?.method ?? 'GET';

        if (method === 'PUT') {
          const body = typeof init?.body === 'string' ? init.body : '';
          db.set(url, body);
          return new Response(body, {
            status: 200,
            headers: { 'Content-Type': 'application/json' }
          });
        }

        const stored =
          db.get(url) ??
          JSON.stringify({ savedWords: [], stops: createEmptyStops(), currentTime: 0 });
        return new Response(stored, {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      })
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('saves and reloads saved words, sparse stop slots, and stopped video time via the API', async () => {
    const stops = createEmptyStops();
    stops[1] = 4.25;
    stops[4] = 18.7564;

    await saveStudyState(
      'abc12345678',
      'nl',
      {
        savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
        stops,
        currentTime: 32.1234
      },
      120
    );

    expect(fetch).toHaveBeenCalledWith(
      studyStateUrl('abc12345678', 'nl'),
      expect.objectContaining({ method: 'PUT', keepalive: true })
    );

    const expectedStops = createEmptyStops();
    expectedStops[1] = 4.25;
    expectedStops[4] = 18.756;

    await expect(loadStudyState('abc12345678', 'nl', 120)).resolves.toEqual({
      savedWords: [{ key: 'hallo', word: 'hallo', gloss: 'hello' }],
      stops: expectedStops,
      currentTime: 32.123
    });
  });

  it('isolates state per video and language', async () => {
    const stops = createEmptyStops();
    stops[1] = 10;

    await saveStudyState(
      'videoA12345',
      'nl',
      {
        savedWords: [{ key: 'hoi', word: 'hoi', gloss: 'hi' }],
        stops,
        currentTime: 15
      },
      100
    );

    await expect(loadStudyState('videoB12345', 'nl', 100)).resolves.toEqual({
      savedWords: [],
      stops: createEmptyStops(),
      currentTime: 0
    });
    await expect(loadStudyState('videoA12345', 'en', 100)).resolves.toEqual({
      savedWords: [],
      stops: createEmptyStops(),
      currentTime: 0
    });
  });

  it('falls back to empty state when the server responds with an error or invalid JSON', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response('{not-json', { status: 200 }))
    );

    await expect(loadStudyState('bad12345678', 'nl', 60)).resolves.toEqual({
      savedWords: [],
      stops: createEmptyStops(),
      currentTime: 0
    });
  });

  it('sanitizes duplicates, invalid entries, out-of-range timestamps, and excess stops', () => {
    const loaded = parseStudyState(
      {
        savedWords: [
          { key: 'a', word: 'a', gloss: 'one' },
          { key: 'a', word: 'a', gloss: 'duplicate' },
          { key: '', word: 'invalid', gloss: 'skip' },
          null
        ],
        stops: [-5, 10, 999, null, 2, 3, 4, 5, 6, 7, 8, 9],
        currentTime: 500
      },
      60
    );

    expect(loaded.savedWords).toEqual([{ key: 'a', word: 'a', gloss: 'one' }]);
    expect(loaded.stops).toEqual([null, 10, 60, null, 2, 3, 4, 5, 6, 7]);
    expect(loaded.currentTime).toBe(60);
  });
});

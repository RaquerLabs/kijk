export interface FlashcardSession {
  queue: string[];
  index: number;
}

export function flashcardSessionUrl(languageCode: string): string {
  return `/api/kijk/flashcards/${encodeURIComponent(languageCode)}`;
}

export function parseFlashcardSession(raw: unknown): FlashcardSession | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (!Array.isArray(candidate.queue)) return null;

  const queue = candidate.queue.filter(
    (key): key is string => typeof key === 'string' && key.length > 0
  );
  if (queue.length === 0) return null;

  const rawIndex = candidate.index;
  const index =
    typeof rawIndex === 'number' && Number.isFinite(rawIndex) && rawIndex > 0
      ? Math.floor(rawIndex)
      : 0;

  return { queue, index };
}

export async function loadFlashcardSession(
  languageCode: string,
  signal?: AbortSignal
): Promise<FlashcardSession | null> {
  if (typeof fetch !== 'function') return null;

  try {
    const response = await fetch(flashcardSessionUrl(languageCode), { signal });
    if (!response.ok) return null;
    return parseFlashcardSession(await response.json());
  } catch {
    return null;
  }
}

async function writeFlashcardSession(
  languageCode: string,
  session: FlashcardSession
): Promise<void> {
  if (typeof fetch !== 'function') return;

  try {
    await fetch(flashcardSessionUrl(languageCode), {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(session),
      keepalive: true
    });
  } catch {
    // Ignore transient network errors; the session continues in memory.
  }
}

let saveChain: Promise<void> = Promise.resolve();

// Serialize saves so the server always ends up with the latest queue and position.
export function saveFlashcardSession(
  languageCode: string,
  session: FlashcardSession
): Promise<void> {
  const snapshot = { queue: [...session.queue], index: session.index };
  saveChain = saveChain.then(() => writeFlashcardSession(languageCode, snapshot));
  return saveChain;
}

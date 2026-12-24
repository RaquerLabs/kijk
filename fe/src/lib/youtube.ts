const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const YOUTUBE_HOSTS: Record<string, true> = {
  'youtube.com': true,
  'youtube-nocookie.com': true,
  'm.youtube.com': true,
  'music.youtube.com': true
};

/**
 * Extract the 11-character video ID from a YouTube link.
 * Supports watch, youtu.be, shorts, embed, live and /v/ links.
 */
export function parseYouTubeVideoId(input: string): string | null {
  const value = input.trim();
  if (!value) return null;

  const hasScheme = /^https?:\/\//i.test(value);
  let url: URL;
  try {
    url = new URL(hasScheme ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const path = url.pathname.replace(/\/+$/, '');
  const id = extractIdFromUrl(url, host, path);
  const isValidId = id !== null && VIDEO_ID.test(id);
  return isValidId ? id : null;
}

function extractIdFromUrl(url: URL, host: string, path: string): string | null {
  if (host === 'youtu.be') {
    return path.split('/')[1] ?? null;
  }
  if (!YOUTUBE_HOSTS[host]) {
    return null;
  }
  if (path === '/watch') {
    return url.searchParams.get('v');
  }
  return path.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/)?.[1] ?? null;
}

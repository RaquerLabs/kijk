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

  let url: URL;
  try {
    url = new URL(/^https?:\/\//i.test(value) ? value : `https://${value}`);
  } catch {
    return null;
  }

  const host = url.hostname.toLowerCase().replace(/^www\./, '');
  const path = url.pathname.replace(/\/+$/, '');

  let id: string | null = null;
  if (host === 'youtu.be') {
    id = path.split('/')[1] ?? null;
  } else if (YOUTUBE_HOSTS[host]) {
    if (path === '/watch') {
      id = url.searchParams.get('v');
    } else {
      id = path.match(/^\/(?:shorts|embed|live|v)\/([^/]+)/)?.[1] ?? null;
    }
  }

  return id && VIDEO_ID.test(id) ? id : null;
}

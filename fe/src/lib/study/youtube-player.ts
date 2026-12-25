import type { PlayerState } from './types';

interface YouTubePlayerEvent {
  target: YouTubePlayerInstance;
  data?: number;
}

interface YouTubePlayerOptions {
  videoId: string;
  width?: string | number;
  height?: string | number;
  playerVars?: Record<string, string | number>;
  events?: {
    onReady?: (event: YouTubePlayerEvent) => void;
    onStateChange?: (event: YouTubePlayerEvent) => void;
    onError?: (event: YouTubePlayerEvent) => void;
  };
}

interface YouTubePlayerInstance {
  playVideo(): void;
  pauseVideo(): void;
  cueVideoById(videoId: string, startSeconds: number): void;
  seekTo(seconds: number, allowSeekAhead: boolean): void;
  getPlayerState(): number;
  setPlaybackRate(rate: number): void;
  getCurrentTime(): number;
  getIframe(): HTMLIFrameElement;
  destroy(): void;
}

interface YouTubeApi {
  Player: new (
    element: HTMLElement | string,
    options: YouTubePlayerOptions
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeApi;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface CreateYouTubePlayerOptions {
  element: HTMLElement;
  videoId: string;
  initialTime?: number;
  onStateChange?: (state: PlayerState) => void;
  onError?: (message: string) => void;
}

export interface YouTubePlayerController {
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  setRate(rate: number): void;
  currentTime(): number | null;
  destroy(): void;
}

const PLAYER_STATE_NAMES: Record<number, PlayerState> = {
  [-1]: 'unstarted',
  0: 'ended',
  1: 'playing',
  2: 'paused',
  3: 'buffering',
  5: 'cued'
};

const PLAYER_ERROR_MESSAGES: Record<number, string> = {
  2: 'This video ID looks invalid.',
  5: 'This video cannot be played in the HTML5 player.',
  100: 'This video is unavailable.',
  101: 'This video cannot be embedded. Open it on YouTube instead.',
  150: 'This video cannot be embedded. Open it on YouTube instead.'
};

const GENERIC_PLAYER_ERROR = 'The YouTube player could not load this video.';

let apiPromise: Promise<YouTubeApi> | undefined;

function loadYouTubeIframeApi(): Promise<YouTubeApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('The YouTube player needs a browser.'));
  }
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;

  const { promise, resolve, reject } = Promise.withResolvers<YouTubeApi>();
  apiPromise = promise;

  const previousReady = window.onYouTubeIframeAPIReady;
  window.onYouTubeIframeAPIReady = () => {
    previousReady?.();
    if (window.YT?.Player) {
      resolve(window.YT);
    } else {
      apiPromise = undefined;
      reject(new Error(GENERIC_PLAYER_ERROR));
    }
  };

  const script = document.createElement('script');
  script.src = 'https://www.youtube.com/iframe_api';
  script.async = true;
  script.onerror = () => {
    apiPromise = undefined;
    window.onYouTubeIframeAPIReady = previousReady;
    reject(new Error('Could not load the YouTube player.'));
  };
  document.head.appendChild(script);

  return promise;
}

function styleIframe(iframe: HTMLIFrameElement) {
  iframe.style.position = 'absolute';
  iframe.style.inset = '0';
  iframe.style.width = '100%';
  iframe.style.height = '100%';
  iframe.style.border = '0';
}

export async function createYouTubePlayer({
  element,
  videoId,
  initialTime = 0,
  onStateChange,
  onError
}: CreateYouTubePlayerOptions): Promise<YouTubePlayerController> {
  const api = await loadYouTubeIframeApi();
  const ready = Promise.withResolvers<void>();
  let apiPlayer: YouTubePlayerInstance | undefined;
  let readyPlayer: YouTubePlayerInstance | undefined;
  let isReady = false;

  const hasInitialTime = Number.isFinite(initialTime) && initialTime > 0;
  const startSeconds = hasInitialTime ? Math.floor(initialTime) : 0;
  const playerVars: Record<string, string | number> = {
    rel: 0,
    playsinline: 1
  };
  if (startSeconds > 0) playerVars.start = startSeconds;

  try {
    apiPlayer = new api.Player(element, {
      videoId,
      width: '100%',
      height: '100%',
      playerVars,
      events: {
        onReady: (event) => {
          isReady = true;
          readyPlayer = event.target;
          styleIframe(event.target.getIframe());
          ready.resolve();
        },
        onStateChange: (event) => {
          const state = PLAYER_STATE_NAMES[event.data ?? -1];
          if (state) onStateChange?.(state);
        },
        onError: (event) => {
          const message = PLAYER_ERROR_MESSAGES[event.data ?? -1] ?? GENERIC_PLAYER_ERROR;
          if (!isReady) {
            ready.reject(new Error(message));
            return;
          }
          onError?.(message);
        }
      }
    });
  } catch {
    throw new Error(GENERIC_PLAYER_ERROR);
  }

  try {
    await ready.promise;
  } catch (error) {
    apiPlayer?.destroy();
    throw error;
  }

  return {
    play() {
      readyPlayer?.playVideo();
    },
    pause() {
      readyPlayer?.pauseVideo();
    },
    seekTo(seconds) {
      if (!readyPlayer) return;

      const state = readyPlayer.getPlayerState();
      const isUnstartedOrCued = state === -1 || state === 5;
      // A never-played embed ignores seekTo; cueing loads the requested frame without playing.
      if (isUnstartedOrCued) {
        readyPlayer.cueVideoById(videoId, seconds);
      } else {
        readyPlayer.seekTo(seconds, true);
      }
    },
    setRate(rate) {
      readyPlayer?.setPlaybackRate(rate);
    },
    currentTime() {
      return readyPlayer ? readyPlayer.getCurrentTime() : null;
    },
    destroy() {
      readyPlayer?.destroy();
      if (!readyPlayer) apiPlayer?.destroy();
      readyPlayer = undefined;
      apiPlayer = undefined;
    }
  };
}

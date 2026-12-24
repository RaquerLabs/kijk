import { parseYouTubeVideoId } from '$lib/youtube';

export const SAMPLE_URL = 'https://www.youtube.com/watch?v=sgiDZvYZyMQ';

const SHAKE_DURATION_MS = 420;
const EMPTY_LINK_HINT = 'Paste a YouTube link first — or try the sample below.';
const INVALID_LINK_HINT = 'That doesn’t look like a YouTube link.';

export function createStartForm(
  onStart: (videoId: string) => void,
  { focusInput }: { focusInput: () => void }
) {
  let url = $state('');
  let hint = $state('');
  let shaking = $state(false);
  let shakeTimer: ReturnType<typeof setTimeout> | undefined;

  function reject(message: string) {
    hint = message;
    shaking = true;
    clearTimeout(shakeTimer);
    shakeTimer = setTimeout(() => {
      shaking = false;
    }, SHAKE_DURATION_MS);
    focusInput();
  }

  function start(raw: string) {
    const value = raw.trim();
    if (!value) {
      reject(EMPTY_LINK_HINT);
      return;
    }

    const videoId = parseYouTubeVideoId(value);
    if (!videoId) {
      reject(INVALID_LINK_HINT);
      return;
    }

    hint = '';
    url = '';
    onStart(videoId);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    start(url);
  }

  function clearHint() {
    hint = '';
  }

  function trySample() {
    start(SAMPLE_URL);
  }

  function destroy() {
    clearTimeout(shakeTimer);
  }

  return {
    get url() {
      return url;
    },
    set url(value: string) {
      url = value;
    },
    get hint() {
      return hint;
    },
    get shaking() {
      return shaking;
    },
    handleSubmit,
    clearHint,
    trySample,
    destroy
  };
}

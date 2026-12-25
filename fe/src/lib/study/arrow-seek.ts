import { ARROW_SEEK_CHAIN_MS, ARROW_SEEK_INTERVAL_MS } from './constants';

/**
 * Coalesces rapid arrow-key repeats into throttled seek targets.
 * YouTube's iframe player drops back-to-back seekTo/cue calls sent faster than its load latency.
 */
export function createArrowSeekCoalescer(onCommitSeek: (targetSeconds: number) => void) {
  let target: number | null = null;
  let lastInputAt = 0;
  let lastSentAt = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  function flush() {
    if (target === null) return;
    lastSentAt = performance.now();
    onCommitSeek(target);
  }

  function stepBy(deltaSeconds: number, currentTime: number) {
    const now = performance.now();
    const isChainedRepeat = target !== null && now - lastInputAt < ARROW_SEEK_CHAIN_MS;
    const baseTime = isChainedRepeat && target !== null ? target : currentTime;
    target = Math.max(0, baseTime + deltaSeconds);
    lastInputAt = now;

    if (timer !== undefined) return;

    const elapsedSinceSend = now - lastSentAt;
    if (elapsedSinceSend >= ARROW_SEEK_INTERVAL_MS) {
      flush();
      return;
    }

    timer = setTimeout(() => {
      timer = undefined;
      flush();
    }, ARROW_SEEK_INTERVAL_MS - elapsedSinceSend);
  }

  function reset() {
    target = null;
    lastInputAt = 0;
    lastSentAt = 0;
    clearTimeout(timer);
    timer = undefined;
  }

  return { stepBy, reset };
}

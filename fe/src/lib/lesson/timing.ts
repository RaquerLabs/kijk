import type { Token } from './types';

export const MAX_STOPS = 10;
export const SPEEDS = [0.75, 1, 1.25];

/** Index of the last token that starts at or before `seconds`; -1 before the first word. */
export function timeToToken(tokens: Token[], seconds: number): number {
  const ms = seconds * 1000;
  let low = 0;
  let high = tokens.length - 1;
  let answer = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (tokens[mid].s * 1000 <= ms) {
      answer = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return answer;
}

export function fmtTimeMs(seconds: number): string {
  const totalMs = Math.round(Math.max(0, seconds) * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function fmtVideoLength(seconds: number): string {
  const totalSec = Math.max(0, Math.round(seconds));
  return `${Math.floor(totalSec / 60)}:${String(totalSec % 60).padStart(2, '0')}`;
}

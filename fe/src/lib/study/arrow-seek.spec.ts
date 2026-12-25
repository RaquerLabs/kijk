import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ARROW_SEEK_CHAIN_MS, ARROW_SEEK_INTERVAL_MS } from './constants';
import { createArrowSeekCoalescer } from './arrow-seek';

describe('createArrowSeekCoalescer', () => {
  let now = 1000;

  beforeEach(() => {
    vi.useFakeTimers();
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('commits the first seek immediately and clamps at zero', () => {
    const committed: number[] = [];
    const seeker = createArrowSeekCoalescer((target) => committed.push(target));

    seeker.stepBy(-5, 2);

    expect(committed).toEqual([0]);
  });

  it('coalesces rapid held-key repeats into a single throttled seek', () => {
    const committed: number[] = [];
    const seeker = createArrowSeekCoalescer((target) => committed.push(target));

    seeker.stepBy(1, 10);
    expect(committed).toEqual([11]);

    now += 40;
    seeker.stepBy(1, 10);
    now += 40;
    seeker.stepBy(1, 10);
    expect(committed).toEqual([11]);

    now += ARROW_SEEK_INTERVAL_MS;
    vi.advanceTimersByTime(ARROW_SEEK_INTERVAL_MS);
    expect(committed).toEqual([11, 13]);
  });

  it('starts a fresh seek from currentTime after the chain window expires', () => {
    const committed: number[] = [];
    const seeker = createArrowSeekCoalescer((target) => committed.push(target));

    seeker.stepBy(1, 10);
    expect(committed).toEqual([11]);

    now += ARROW_SEEK_CHAIN_MS + 50;
    seeker.stepBy(1, 30);
    expect(committed).toEqual([11, 31]);
  });

  it('cancels pending throttled seeks when reset', () => {
    const committed: number[] = [];
    const seeker = createArrowSeekCoalescer((target) => committed.push(target));

    seeker.stepBy(1, 10);
    now += 30;
    seeker.stepBy(1, 10);
    seeker.reset();

    now += ARROW_SEEK_INTERVAL_MS;
    vi.advanceTimersByTime(ARROW_SEEK_INTERVAL_MS);
    expect(committed).toEqual([11]);
  });
});

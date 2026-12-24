import { describe, expect, it } from 'vitest';
import { computeWordCardPosition } from './word-card-position';

describe('computeWordCardPosition', () => {
  it('returns null on mobile viewports', () => {
    const pos = computeWordCardPosition({ left: 100, top: 100, bottom: 130, width: 60 }, 280, {
      width: 600,
      height: 800
    });
    expect(pos).toBeNull();
  });

  it('places the card below the word when space allows and above when near the bottom', () => {
    const below = computeWordCardPosition({ left: 400, top: 120, bottom: 150, width: 80 }, 240, {
      width: 1000,
      height: 800
    });
    expect(below?.above).toBe(false);
    expect(below?.top).toBe(163);

    const above = computeWordCardPosition({ left: 400, top: 680, bottom: 710, width: 80 }, 240, {
      width: 1000,
      height: 800
    });
    expect(above?.above).toBe(true);
    expect(above?.top).toBe(427);
  });
});

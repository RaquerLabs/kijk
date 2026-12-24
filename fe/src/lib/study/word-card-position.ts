import {
  ARROW_MAX_LEFT,
  ARROW_MIN_LEFT,
  CARD_GAP,
  CARD_WIDTH,
  MOBILE_BREAKPOINT,
  VIEWPORT_MARGIN
} from './constants';
import type { WordCardPosition } from './types';

export function computeWordCardPosition(
  wordRect: Pick<DOMRect, 'left' | 'top' | 'bottom' | 'width'>,
  cardHeight: number,
  viewport: { width: number; height: number }
): WordCardPosition | null {
  if (viewport.width <= MOBILE_BREAKPOINT) return null;

  const fitsBelow = wordRect.bottom + CARD_GAP + cardHeight <= viewport.height - VIEWPORT_MARGIN;
  const fitsAbove = wordRect.top - CARD_GAP - cardHeight >= VIEWPORT_MARGIN;
  const placeBelow = fitsBelow || !fitsAbove;

  const rawTop = placeBelow ? wordRect.bottom + CARD_GAP : wordRect.top - CARD_GAP - cardHeight;
  const top = Math.max(
    VIEWPORT_MARGIN,
    Math.min(rawTop, viewport.height - cardHeight - VIEWPORT_MARGIN)
  );

  const wordCenterX = wordRect.left + wordRect.width / 2;
  const rawLeft = wordCenterX - CARD_WIDTH / 2;
  const left = Math.max(
    VIEWPORT_MARGIN,
    Math.min(rawLeft, viewport.width - CARD_WIDTH - VIEWPORT_MARGIN)
  );
  const arrowLeft = Math.max(ARROW_MIN_LEFT, Math.min(ARROW_MAX_LEFT, wordCenterX - left - 7));

  return { left, top, arrowLeft, above: !placeBelow };
}

interface TranscriptScrollOptions {
  getContainer: () => HTMLElement | undefined;
  getLine: (line: number) => HTMLElement | undefined;
  onManualScroll: () => void;
}

const PROGRAMMATIC_SCROLL_GRACE_MS = 900;
const ACTIVE_LINE_OFFSET_RATIO = 0.34;

export function createTranscriptScroller({
  getContainer,
  getLine,
  onManualScroll
}: TranscriptScrollOptions) {
  let programmaticUntil = 0;

  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true;

  function scrollToLine(line: number, smooth: boolean) {
    if (line < 0) return;

    const container = getContainer();
    const lineElement = getLine(line);
    if (!container || !lineElement) return;

    const targetTop = Math.max(
      0,
      lineElement.offsetTop - container.clientHeight * ACTIVE_LINE_OFFSET_RATIO
    );

    // Scroll events fired by this smooth scroll must not disable auto-follow.
    programmaticUntil = performance.now() + PROGRAMMATIC_SCROLL_GRACE_MS;
    container.scrollTo({
      top: targetTop,
      behavior: smooth && !reducedMotion ? 'smooth' : 'auto'
    });
  }

  function handleScroll() {
    const isProgrammaticScroll = performance.now() <= programmaticUntil;
    if (isProgrammaticScroll) return;
    onManualScroll();
  }

  return { scrollToLine, handleScroll };
}

<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Card } from '$lib/components';
  import { fmtTimeMs } from '$lib/lesson';

  let {
    stops,
    firingIndex,
    freshIndex,
    canAddStop,
    onAdd,
    onReplay,
    onRemove
  }: {
    stops: number[];
    firingIndex: number;
    freshIndex: number;
    canAddStop: boolean;
    onAdd: () => void;
    onReplay: (index: number) => void;
    onRemove: (index: number) => void;
  } = $props();

  const full = $derived(!canAddStop);

  let stopListEl = $state<HTMLDivElement>();
  let canScrollLeft = $state(false);
  let canScrollRight = $state(false);

  function updateScrollFade() {
    if (!stopListEl) {
      canScrollLeft = false;
      canScrollRight = false;
      return;
    }
    const { scrollLeft, scrollWidth, clientWidth } = stopListEl;
    canScrollLeft = scrollLeft > 1;
    canScrollRight = scrollLeft + clientWidth < scrollWidth - 1;
  }

  function handleWheel(event: WheelEvent) {
    if (!stopListEl || stopListEl.scrollWidth <= stopListEl.clientWidth) return;
    if (event.deltaY === 0 || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
    event.preventDefault();
    stopListEl.scrollLeft += event.deltaY;
  }

  function scrollChipIntoView(index: number) {
    if (!stopListEl || index < 0) return;
    const chip = stopListEl.children[index] as HTMLElement | undefined;
    if (!chip) return;
    const left = chip.offsetLeft;
    const right = left + chip.offsetWidth;
    const viewLeft = stopListEl.scrollLeft;
    const viewRight = viewLeft + stopListEl.clientWidth;
    if (left < viewLeft) {
      stopListEl.scrollTo({ left: Math.max(0, left - 12), behavior: 'smooth' });
    } else if (right > viewRight) {
      stopListEl.scrollTo({ left: right - stopListEl.clientWidth + 12, behavior: 'smooth' });
    }
  }

  $effect(() => {
    void stops.length;
    updateScrollFade();
    if (!stopListEl) return;
    const observer = new ResizeObserver(updateScrollFade);
    observer.observe(stopListEl);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (freshIndex >= 0) scrollChipIntoView(freshIndex);
  });

  $effect(() => {
    if (firingIndex >= 0) scrollChipIntoView(firingIndex);
  });

  const body = css({
    p: '0 14px 6px'
  });

  const topRow = css({
    display: 'flex',
    alignItems: 'flex-start',
    gap: '10px',
    pt: '4px'
  });

  const addButton = css({
    flex: 'none',
    mt: '4px',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    h: '36px',
    px: '10px',
    border: '1px solid',
    borderColor: 'rgba(228, 87, 46, 0.28)',
    rounded: '10px',
    bg: 'accent-soft',
    color: 'accent-deep',
    fontSize: '12px',
    fontWeight: 700,
    transition: 'background 0.15s, color 0.15s, border-color 0.15s, transform 0.15s',
    '&:hover:not(:disabled)': {
      bg: 'accent',
      borderColor: 'accent',
      color: 'white',
      transform: 'translateY(-1px)'
    },
    _disabled: {
      opacity: 0.35,
      cursor: 'not-allowed',
      transform: 'none'
    },
    '& svg': {
      w: '14px',
      h: '14px'
    },
    _narrow: {
      px: '8px',
      '& span': {
        display: 'none'
      }
    }
  });

  const stopListWrap = css({
    position: 'relative',
    flex: 1,
    minW: 0,
    '&::before, &::after': {
      content: '""',
      position: 'absolute',
      top: '2px',
      h: '40px',
      w: '24px',
      pointerEvents: 'none',
      zIndex: 1,
      opacity: 0,
      transition: 'opacity 0.15s'
    },
    '&::before': {
      left: 0,
      background: 'linear-gradient(to right, token(colors.card), transparent)'
    },
    '&::after': {
      right: 0,
      background: 'linear-gradient(to left, token(colors.card), transparent)'
    },
    '&[data-fade-left="true"]::before': {
      opacity: 1
    },
    '&[data-fade-right="true"]::after': {
      opacity: 1
    }
  });

  const stopList = css({
    position: 'relative',
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    overflowX: 'auto',
    overflowY: 'hidden',
    overscrollBehavior: 'contain',
    scrollbarWidth: 'thin',
    scrollbarColor: '#D8CFBF transparent',
    p: '4px 2px 6px'
  });

  const empty = css({
    m: 0,
    h: '36px',
    display: 'inline-flex',
    alignItems: 'center',
    fontSize: '12px',
    color: 'muted',
    whiteSpace: 'nowrap'
  });

  const hints = css({
    flex: 'none',
    mt: '4px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    h: '36px',
    fontSize: '10.5px',
    fontWeight: 600,
    lineHeight: 1.35,
    color: 'muted',
    whiteSpace: 'nowrap',
    _mobile: {
      display: 'none'
    }
  });

  const stopChip = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    border: '1px solid',
    borderColor: 'line',
    rounded: '11px',
    bg: 'paper',
    transition: 'border-color 0.15s, background 0.15s',
    _hover: {
      borderColor: 'rgba(228, 87, 46, 0.45)'
    },
    '&[data-firing="true"]': {
      bg: 'accent',
      borderColor: 'accent'
    },
    '&[data-firing="true"] [data-stop-index], &[data-firing="true"] [data-stop-time]': {
      color: 'white'
    },
    '&[data-fresh="true"]': {
      animationName: 'stopPop',
      animationDuration: '350ms',
      animationTimingFunction: 'ease',
      _motionReduce: {
        animationName: 'none'
      }
    }
  });

  const stopJump = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    border: '0',
    bg: 'transparent',
    p: '7px 8px 7px 10px',
    rounded: '10px'
  });

  const stopIndex = css({
    fontFamily: 'serif',
    fontSize: '20px',
    fontWeight: 500,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    color: 'ink'
  });

  const stopTime = css({
    fontFamily: 'mono',
    fontSize: '10.5px',
    fontWeight: 600,
    lineHeight: 1.2,
    color: 'muted',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    letterSpacing: '-0.02em'
  });

  const stopX = css({
    flex: 'none',
    w: '18px',
    h: '18px',
    mr: '5px',
    rounded: '8px',
    border: '0',
    bg: 'transparent',
    color: 'muted',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: 0,
    transition: 'background 0.15s, color 0.15s',
    _hover: {
      bg: 'accent-soft',
      color: 'accent-deep'
    },
    '& svg': {
      w: '10px',
      h: '10px'
    }
  });
</script>

<Card title="Stops" ariaLabel="Stop points">
  <div class={body}>
    <div class={topRow}>
      <button
        type="button"
        class={addButton}
        disabled={full}
        title={full ? 'Maximum of 10 stop points' : 'Add stop at current time (Ctrl + Space)'}
        aria-label="Add stop at current time"
        onclick={onAdd}
      >
        <Plus strokeWidth={2.4} />
        <span>Add stop</span>
      </button>

      <div class={stopListWrap} data-fade-left={canScrollLeft} data-fade-right={canScrollRight}>
        <div
          bind:this={stopListEl}
          class={stopList}
          onscroll={updateScrollFade}
          onwheel={handleWheel}
        >
          {#if stops.length === 0}
            <p class={empty}>No stops yet — press Ctrl + Space</p>
          {:else}
            {#each stops as time, index (index)}
              <div
                class={stopChip}
                data-firing={firingIndex === index}
                data-fresh={freshIndex === index}
              >
                <button
                  type="button"
                  class={stopJump}
                  title={`Replay from ${fmtTimeMs(time)} (press ${index})`}
                  aria-label={`Replay stop ${index} at ${fmtTimeMs(time)}`}
                  onclick={() => onReplay(index)}
                >
                  <span class={stopIndex} data-stop-index>{index}</span>
                  <span class={stopTime} data-stop-time>{fmtTimeMs(time)}</span>
                </button>
                <button
                  type="button"
                  class={stopX}
                  aria-label={`Delete stop ${index} at ${fmtTimeMs(time)}`}
                  title="Delete stop"
                  onclick={() => onRemove(index)}
                >
                  <X strokeWidth={2.6} />
                </button>
              </div>
            {/each}
          {/if}
        </div>
      </div>

      <div class={hints}>
        <span>0–9 replay</span>
        <span>Ctrl+Space adds</span>
      </div>
    </div>
  </div>
</Card>

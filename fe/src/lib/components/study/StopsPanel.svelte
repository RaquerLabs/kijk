<script lang="ts">
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Card } from '$lib/components';
  import { fmtTimeMs, STOP_SLOTS } from '$lib/lesson';
  import type { StopSlot } from '$lib/study/types';

  let {
    stops,
    firingIndex,
    freshIndex,
    onTrigger,
    onClear
  }: {
    stops: StopSlot[];
    firingIndex: number;
    freshIndex: number;
    onTrigger: (slot: number) => void;
    onClear: (slot: number) => void;
  } = $props();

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
    if (!stopListEl) return;

    const canScrollHorizontally = stopListEl.scrollWidth > stopListEl.clientWidth;
    const isVerticalWheel = event.deltaY !== 0 && Math.abs(event.deltaY) > Math.abs(event.deltaX);
    if (!canScrollHorizontally || !isVerticalWheel) return;

    event.preventDefault();
    stopListEl.scrollLeft += event.deltaY;
  }

  function scrollSlotIntoView(slot: number) {
    if (!stopListEl || slot < 0) return;
    const chip = stopListEl.querySelector<HTMLElement>(`[data-slot="${slot}"]`);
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
    void stops.map((s) => s !== null).join(',');
    updateScrollFade();
    if (!stopListEl) return;
    const observer = new ResizeObserver(updateScrollFade);
    observer.observe(stopListEl);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (freshIndex >= 0) scrollSlotIntoView(freshIndex);
  });

  $effect(() => {
    if (firingIndex >= 0) scrollSlotIntoView(firingIndex);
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
    scrollbarColor: 'token(colors.scrollbar) transparent',
    p: '4px 2px 6px'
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

  const emptySlot = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minW: '36px',
    h: '36px',
    px: '10px',
    border: '1px dashed',
    borderColor: 'line',
    rounded: '8px',
    bg: 'transparent',
    color: 'muted',
    cursor: 'pointer',
    transition: 'border-color 0.15s, background 0.15s, color 0.15s',
    _hover: {
      borderStyle: 'solid',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      bg: 'accent-soft',
      color: 'accent-deep'
    }
  });

  const emptyIndex = css({
    fontFamily: 'serif',
    fontSize: '19px',
    fontWeight: 500,
    lineHeight: 1,
    letterSpacing: '-0.02em'
  });

  const stopChip = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    border: '1px solid',
    borderColor: 'line',
    rounded: '8px',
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
    rounded: '8px',
    cursor: 'pointer'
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
    cursor: 'pointer',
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
      <div class={stopListWrap} data-fade-left={canScrollLeft} data-fade-right={canScrollRight}>
        <div
          bind:this={stopListEl}
          class={stopList}
          onscroll={updateScrollFade}
          onwheel={handleWheel}
        >
          {#each STOP_SLOTS as slot (slot)}
            {@const time = stops[slot] ?? null}
            {#if time === null}
              <button
                type="button"
                class={emptySlot}
                data-slot={slot}
                title={`Save current time to stop ${slot} (press ${slot})`}
                aria-label={`Save current time to stop ${slot}`}
                onclick={() => onTrigger(slot)}
              >
                <span class={emptyIndex}>{slot}</span>
              </button>
            {:else}
              <div
                class={stopChip}
                data-slot={slot}
                data-firing={firingIndex === slot}
                data-fresh={freshIndex === slot}
              >
                <button
                  type="button"
                  class={stopJump}
                  title={`Replay from ${fmtTimeMs(time)} (press ${slot})`}
                  aria-label={`Replay stop ${slot} at ${fmtTimeMs(time)}`}
                  onclick={() => onTrigger(slot)}
                >
                  <span class={stopIndex} data-stop-index>{slot}</span>
                  <span class={stopTime} data-stop-time>{fmtTimeMs(time)}</span>
                </button>
                <button
                  type="button"
                  class={stopX}
                  aria-label={`Clear stop ${slot} at ${fmtTimeMs(time)}`}
                  title={`Clear stop ${slot} (Shift + ${slot})`}
                  onclick={() => onClear(slot)}
                >
                  <X strokeWidth={2.6} />
                </button>
              </div>
            {/if}
          {/each}
        </div>
      </div>

      <div class={hints}>
        <span>0–9 save / play</span>
        <span>Shift + 0–9 clear</span>
      </div>
    </div>
  </div>
</Card>

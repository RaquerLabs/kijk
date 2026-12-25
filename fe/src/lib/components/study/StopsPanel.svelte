<script lang="ts">
  import { css } from 'styled-system/css';
  import { Card } from '$lib/components';
  import { STOP_SLOTS } from '$lib/lesson';
  import type { StopSlot } from '$lib/study/types';
  import StopSlotButton from './StopSlotButton.svelte';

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
            <StopSlotButton
              {slot}
              time={stops[slot] ?? null}
              firing={firingIndex === slot}
              fresh={freshIndex === slot}
              onTrigger={() => onTrigger(slot)}
              onClear={() => onClear(slot)}
            />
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

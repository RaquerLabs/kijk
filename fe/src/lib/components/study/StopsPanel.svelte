<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { fmtTimeMs } from '$lib/lesson';

  let {
    stops,
    firingIndex,
    freshIndex,
    canAddStop,
    currentTime,
    duration,
    onAdd,
    onReplay,
    onRemove
  }: {
    stops: number[];
    firingIndex: number;
    freshIndex: number;
    canAddStop: boolean;
    currentTime: number;
    duration: number;
    onAdd: () => void;
    onReplay: (index: number) => void;
    onRemove: (index: number) => void;
  } = $props();

  const full = $derived(!canAddStop);
  const progress = $derived(
    duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0
  );

  function stopPosition(time: number) {
    if (duration <= 0) return 0;
    return Math.min(100, Math.max(0, (time / duration) * 100));
  }

  const panel = css({
    flex: 'none',
    minW: 0,
    m: 0,
    p: '0 14px 12px',
    bg: 'card',
    border: '1px solid',
    borderColor: 'line',
    rounded: '22px',
    boxShadow: 'panel'
  });

  const legend = css({
    fontFamily: 'serif',
    fontSize: '20px',
    fontWeight: 500,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    p: '0 10px',
    ml: '10px',
    color: 'ink'
  });

  const topRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    pt: '8px'
  });

  const addButton = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    h: '34px',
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

  const stopList = css({
    flex: 1,
    minW: 0,
    display: 'flex',
    alignItems: 'center',
    gap: '7px',
    overflowX: 'auto',
    scrollbarWidth: 'thin',
    pb: '2px'
  });

  const empty = css({
    m: 0,
    fontSize: '12px',
    color: 'muted',
    whiteSpace: 'nowrap'
  });

  const hints = css({
    flex: 'none',
    fontSize: '10.5px',
    fontWeight: 600,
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
    rounded: 'full',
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

  const timeline = css({
    position: 'relative',
    h: '18px',
    mt: '8px'
  });

  const track = css({
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    h: '6px',
    transform: 'translateY(-50%)',
    rounded: 'full',
    bg: 'paper-deep',
    overflow: 'hidden'
  });

  const trackFill = css({
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    rounded: 'full',
    bg: 'ink',
    transition: 'width 0.15s linear'
  });

  const marker = css({
    position: 'absolute',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    w: '18px',
    h: '18px',
    p: 0,
    border: '0',
    bg: 'transparent',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    '&::after': {
      content: '""',
      w: '10px',
      h: '10px',
      rounded: 'full',
      bg: 'accent',
      border: '2px solid',
      borderColor: 'card',
      boxShadow: '0 1px 4px rgba(48, 37, 20, 0.25)',
      transition: 'transform 0.15s'
    },
    _hover: {
      '&::after': {
        transform: 'scale(1.25)'
      }
    }
  });
</script>

<fieldset class={panel} aria-label="Stop points">
  <legend class={legend}>Stops</legend>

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

    <div class={stopList}>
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

    <span class={hints}>0–9 replay · Ctrl+Space adds</span>
  </div>

  <div class={timeline}>
    <span class={track}>
      <span class={trackFill} style={`width:${progress}%`}></span>
    </span>
    {#each stops as time, index (index)}
      <button
        type="button"
        class={marker}
        style={`left:${stopPosition(time)}%`}
        title={`Replay stop ${index} at ${fmtTimeMs(time)}`}
        aria-label={`Replay stop ${index} at ${fmtTimeMs(time)}`}
        onclick={() => onReplay(index)}
      ></button>
    {/each}
  </div>
</fieldset>

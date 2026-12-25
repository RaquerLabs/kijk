<script lang="ts">
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button } from '$lib/components';
  import { fmtTimeMs } from '$lib/lesson';
  import type { StopSlot } from '$lib/study/types';

  let {
    slot,
    time,
    firing = false,
    fresh = false,
    onTrigger,
    onClear
  }: {
    slot: number;
    time: StopSlot;
    firing?: boolean;
    fresh?: boolean;
    onTrigger: () => void;
    onClear: () => void;
  } = $props();

  const formattedTime = $derived(time === null ? '' : fmtTimeMs(time));

  const stopChip = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    h: '36px',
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

  const stopJumpContent = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px'
  });

  // Iowan Old Style reserves extra ascender headroom; a slight upward shift centers digits optically.
  const slotNumber = css({
    display: 'inline-flex',
    alignItems: 'center',
    fontFamily: 'serif',
    fontSize: '19px',
    fontWeight: 500,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    transform: 'translateY(-2px)'
  });

  const filledNumber = css({
    color: 'ink'
  });

  const stopTime = css({
    display: 'inline-flex',
    alignItems: 'center',
    fontFamily: 'mono',
    fontSize: '10.5px',
    fontWeight: 600,
    lineHeight: 1,
    color: 'muted',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    letterSpacing: '-0.02em'
  });

  const clearButton = css({
    mr: '5px'
  });
</script>

{#if time === null}
  <Button
    variant="dashed"
    size="sm"
    centered
    fit
    data-slot={slot}
    title={`Save current time to stop ${slot} (press ${slot})`}
    aria-label={`Save current time to stop ${slot}`}
    onclick={onTrigger}
  >
    <span class={slotNumber}>{slot}</span>
  </Button>
{:else}
  <div class={stopChip} data-slot={slot} data-firing={firing} data-fresh={fresh}>
    <Button
      variant="plain"
      size="sm"
      fit
      title={`Replay from ${formattedTime} (press ${slot})`}
      aria-label={`Replay stop ${slot} at ${formattedTime}`}
      onclick={onTrigger}
    >
      <span class={stopJumpContent}>
        <span class={`${slotNumber} ${filledNumber}`} data-stop-index>{slot}</span>
        <span class={stopTime} data-stop-time>{formattedTime}</span>
      </span>
    </Button>
    <Button
      variant="ghost"
      size="icon"
      centered
      fit
      class={clearButton}
      aria-label={`Clear stop ${slot} at ${formattedTime}`}
      title={`Clear stop ${slot} (Shift + ${slot})`}
      onclick={onClear}
    >
      <X strokeWidth={2.6} />
    </Button>
  </div>
{/if}

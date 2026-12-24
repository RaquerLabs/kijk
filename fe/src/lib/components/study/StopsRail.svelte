<script lang="ts">
  import { Plus, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { fmtTimeMs } from '$lib/lesson/sample';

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

  const stopItem = css({
    position: 'relative',
    border: '1px solid',
    borderColor: 'line',
    rounded: '12px',
    bg: 'paper',
    transition: 'border-color 0.15s, background 0.15s, transform 0.15s',
    _hover: {
      borderColor: 'rgba(228, 87, 46, 0.45)',
      bg: 'accent-soft',
      transform: 'translateY(-1px)'
    },
    '&[data-firing="true"]': {
      bg: 'accent',
      borderColor: 'accent'
    },
    '&[data-firing="true"] [data-stop-index]': {
      color: 'white'
    },
    '&[data-firing="true"] [data-stop-time]': {
      color: 'white'
    },
    '&[data-fresh="true"]': {
      animationName: 'stopPop',
      animationDuration: '350ms',
      animationTimingFunction: 'ease',
      _motionReduce: {
        animationName: 'none'
      }
    },
    '&:hover [data-stop-x], &:focus-within [data-stop-x]': {
      opacity: 1
    }
  });

  const stopJump = css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '2px',
    w: '100%',
    border: '0',
    bg: 'transparent',
    p: '8px 2px 7px',
    rounded: '11px',
    _mobile: {
      p: '7px 1px 6px'
    },
    _narrow: {
      p: '6px 0 5px'
    }
  });

  const stopIndex = css({
    fontFamily: 'serif',
    fontSize: '25px',
    fontWeight: 500,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    color: 'ink',
    transition: 'color 0.15s',
    _mobile: {
      fontSize: '22px'
    },
    _narrow: {
      fontSize: '20px'
    }
  });

  const stopTime = css({
    fontFamily: 'mono',
    fontSize: '10px',
    fontWeight: 600,
    lineHeight: 1.2,
    color: 'muted',
    fontVariantNumeric: 'tabular-nums',
    whiteSpace: 'nowrap',
    letterSpacing: '-0.02em',
    transition: 'color 0.15s',
    _mobile: {
      fontSize: '9.5px'
    },
    _narrow: {
      fontSize: '8.5px'
    }
  });

  const stopX = css({
    position: 'absolute',
    top: '3px',
    right: '3px',
    zIndex: 2,
    w: '16px',
    h: '16px',
    rounded: 'full',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'muted',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: 0,
    opacity: 0.55,
    boxShadow: '0 1px 4px rgba(48, 37, 20, 0.08)',
    transition: 'opacity 0.15s, background 0.15s, color 0.15s, border-color 0.15s',
    _hover: {
      bg: 'accent',
      borderColor: 'accent',
      color: 'white'
    },
    '& svg': {
      w: '8px',
      h: '8px'
    },
    _narrow: {
      w: '15px',
      h: '15px',
      top: '2px',
      right: '2px',
      '& svg': {
        w: '7px',
        h: '7px'
      }
    }
  });
</script>

<aside
  class={css({
    flex: 'none',
    w: '84px',
    position: 'sticky',
    top: '82px',
    maxH: 'calc(100vh - 98px)',
    overflowY: 'auto',
    bg: 'rgba(255, 252, 246, 0.8)',
    border: '1px solid',
    borderColor: 'line',
    rounded: '20px',
    p: '10px 8px 11px',
    boxShadow: 'panel',
    backdropFilter: 'blur(10px)',
    scrollbarWidth: 'none',
    '&::-webkit-scrollbar': {
      display: 'none'
    },
    _mobile: {
      w: '66px',
      top: '70px',
      maxH: 'calc(100vh - 86px)',
      p: '8px 6px 9px',
      rounded: '16px'
    },
    _narrow: {
      w: '54px',
      top: '66px',
      maxH: 'calc(100vh - 80px)',
      p: '7px 4px 8px'
    }
  })}
  aria-label="Stop points"
>
  <div
    class={css({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '7px',
      mb: '9px',
      _mobile: {
        gap: '6px',
        mb: '8px'
      }
    })}
  >
    <span
      class={css({
        fontSize: '9.5px',
        fontWeight: 700,
        letterSpacing: '0.16em',
        textTransform: 'uppercase',
        color: 'muted',
        _mobile: {
          fontSize: '8.5px',
          letterSpacing: '0.12em'
        },
        _narrow: {
          fontSize: '8px',
          letterSpacing: '0.08em'
        }
      })}
    >
      Stops
    </span>
    <button
      type="button"
      class={css({
        w: '100%',
        h: '30px',
        border: '1px solid',
        borderColor: 'rgba(228, 87, 46, 0.28)',
        rounded: '10px',
        bg: 'accent-soft',
        color: 'accent-deep',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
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
          w: '15px',
          h: '15px'
        },
        _mobile: {
          h: '28px',
          rounded: '9px'
        },
        _narrow: {
          h: '26px'
        }
      })}
      disabled={full}
      title={full ? 'Maximum of 10 stop points' : 'Add stop at current time (Ctrl + Space)'}
      aria-label="Add stop at current time"
      onclick={(event) => {
        event.stopPropagation();
        onAdd();
      }}
    >
      <Plus strokeWidth={2.4} />
    </button>
  </div>

  <div
    class={css({
      display: 'flex',
      flexDirection: 'column',
      gap: '7px',
      _mobile: {
        gap: '6px'
      }
    })}
  >
    {#if stops.length === 0}
      <p
        class={css({
          m: '3px 0 2px',
          p: '15px 3px',
          border: '1px dashed',
          borderColor: 'line',
          rounded: '12px',
          textAlign: 'center',
          fontSize: '10.5px',
          lineHeight: 1.45,
          color: 'muted',
          _narrow: {
            fontSize: '9px',
            p: '12px 2px'
          }
        })}
      >
        No stops<br />yet
      </p>
    {:else}
      {#each stops as time, index (index)}
        <div class={stopItem} data-firing={firingIndex === index} data-fresh={freshIndex === index}>
          <button
            type="button"
            class={stopJump}
            title={`Replay from ${fmtTimeMs(time)} (press ${index})`}
            aria-label={`Replay from ${fmtTimeMs(time)}`}
            onclick={() => onReplay(index)}
          >
            <span class={stopIndex} data-stop-index>
              {index}
            </span>
            <span class={stopTime} data-stop-time>
              {fmtTimeMs(time)}
            </span>
          </button>
          <button
            type="button"
            class={stopX}
            data-stop-x
            aria-label={`Delete stop ${index} at ${fmtTimeMs(time)}`}
            title="Delete stop"
            onclick={(event) => {
              event.stopPropagation();
              onRemove(index);
            }}
          >
            <X strokeWidth={2.6} />
          </button>
        </div>
      {/each}
    {/if}
  </div>

  <div
    class={css({
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: '3px',
      mt: '12px',
      pt: '9px',
      borderTop: '1px solid',
      borderColor: 'line-2',
      fontSize: '9.5px',
      lineHeight: 1.3,
      color: 'muted',
      textAlign: 'center',
      _mobile: {
        fontSize: '8.5px',
        mt: '9px',
        pt: '8px'
      },
      _narrow: {
        fontSize: '8px'
      }
    })}
  >
    <span>0–9 replay</span>
    <span>Ctrl+Space adds</span>
  </div>
</aside>

<script lang="ts">
  import { ArrowUpRight, Pause, Play } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { LESSON, fmtTimeMs } from '$lib/lesson/sample';

  let {
    playing,
    time,
    duration,
    onToggle,
    onSeek
  }: {
    playing: boolean;
    time: number;
    duration: number;
    onToggle: () => void;
    onSeek: (time: number) => void;
  } = $props();

  const pct = $derived(duration ? Math.max(0, Math.min(100, (time / duration) * 100)) : 0);

  function handleShellClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (target?.closest('a, input, [data-controls]')) return;
    onToggle();
  }
</script>

<section class={css({ display: 'flex', justifyContent: 'center', mb: '18px' })}>
  <div
    class={css({
      position: 'relative',
      w: 'min(100%, calc(49vh * 16 / 9))',
      aspectRatio: '16 / 9',
      rounded: '22px',
      overflow: 'hidden',
      bg: '#14151a',
      boxShadow: 'player',
      _mobile: {
        rounded: '16px',
        w: '100%'
      }
    })}
  >
    <!-- svelte-ignore a11y_click_events_have_key_events -->
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div
      class={css({
        position: 'absolute',
        inset: 0,
        bg: '#181a20',
        userSelect: 'none',
        overflow: 'hidden',
        '&[data-playing="true"] [data-big-play]': {
          opacity: 0,
          pointerEvents: 'none',
          transform: 'translate(-50%, -50%) scale(0.84)'
        }
      })}
      data-playing={playing}
      onclick={handleShellClick}
    >
      <img
        class={css({
          position: 'absolute',
          inset: 0,
          w: '100%',
          h: '100%',
          objectFit: 'cover',
          transform: 'scale(1.01)'
        })}
        src={`https://i.ytimg.com/vi/${LESSON.videoId}/maxresdefault.jpg`}
        alt="Easy Dutch in Amsterdam"
      />
      <div
        class={css({
          position: 'absolute',
          inset: 0,
          background:
            'linear-gradient(180deg, rgba(8, 9, 13, 0.42) 0%, rgba(8, 9, 13, 0.04) 34%, rgba(8, 9, 13, 0.12) 58%, rgba(8, 9, 13, 0.86) 100%)'
        })}
      ></div>

      <div
        class={css({
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          zIndex: 3,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '10px',
          p: '14px 15px',
          _mobile: {
            p: '10px 11px'
          },
          _narrow: {
            p: '9px 9px',
            gap: '6px'
          }
        })}
      >
        <span
          class={css({
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '10.5px',
            fontWeight: 700,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: 'white',
            bg: 'rgba(14, 15, 20, 0.56)',
            border: '1px solid',
            borderColor: 'rgba(255, 255, 255, 0.18)',
            p: '6px 9px',
            rounded: 'full',
            backdropFilter: 'blur(8px)',
            '&::before': {
              content: '""',
              w: '5px',
              h: '5px',
              rounded: 'full',
              bg: 'accent'
            },
            _narrow: {
              whiteSpace: 'nowrap',
              fontSize: '8.5px',
              p: '5px 7px',
              gap: '4px',
              letterSpacing: '0.05em',
              '&::before': {
                w: '4px',
                h: '4px'
              }
            }
          })}
        >
          Simulated player
        </span>
        <a
          class={css({
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            fontSize: '11.5px',
            fontWeight: 700,
            color: 'white',
            textDecoration: 'none',
            bg: 'rgba(14, 15, 20, 0.56)',
            border: '1px solid',
            borderColor: 'rgba(255, 255, 255, 0.18)',
            p: '6px 9px',
            rounded: 'full',
            backdropFilter: 'blur(8px)',
            transition: 'background 0.15s, transform 0.15s',
            _hover: {
              bg: 'rgba(14, 15, 20, 0.78)',
              transform: 'translateY(-1px)'
            },
            '& svg': {
              w: '12px',
              h: '12px'
            },
            _narrow: {
              whiteSpace: 'nowrap',
              fontSize: '8.5px',
              p: '5px 7px',
              gap: '4px',
              letterSpacing: '0.05em',
              '& svg': {
                w: '10px',
                h: '10px'
              }
            }
          })}
          href={`https://www.youtube.com/watch?v=${LESSON.videoId}`}
          target="_blank"
          rel="noopener"
        >
          Watch on YouTube
          <ArrowUpRight strokeWidth={2.2} />
        </a>
      </div>

      <button
        type="button"
        data-big-play
        class={css({
          position: 'absolute',
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          zIndex: 4,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          w: '66px',
          h: '66px',
          rounded: 'full',
          border: '0',
          bg: 'accent',
          color: 'white',
          boxShadow: 'float',
          transition: 'opacity 0.2s ease, transform 0.2s ease, background 0.15s',
          _hover: {
            bg: 'accent-deep',
            transform: 'translate(-50%, -50%) scale(1.05)'
          },
          '& svg': {
            w: '25px',
            h: '25px'
          },
          _mobile: {
            w: '56px',
            h: '56px',
            '& svg': {
              w: '22px',
              h: '22px'
            }
          }
        })}
        aria-label={playing ? 'Pause sample' : 'Play sample'}
      >
        {#if playing}
          <Pause fill="currentColor" strokeWidth={0} />
        {:else}
          <Play fill="currentColor" strokeWidth={0} />
        {/if}
      </button>

      <div
        data-controls
        class={css({
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          zIndex: 5,
          display: 'flex',
          alignItems: 'center',
          gap: '9px',
          p: '36px 15px 12px',
          color: 'white',
          _mobile: {
            p: '32px 11px 9px',
            gap: '7px'
          }
        })}
      >
        <button
          type="button"
          class={css({
            flex: 'none',
            w: '30px',
            h: '30px',
            border: '0',
            rounded: 'full',
            bg: 'transparent',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            transition: 'background 0.15s',
            _hover: {
              bg: 'rgba(255, 255, 255, 0.14)'
            },
            '& svg': {
              w: '16px',
              h: '16px'
            }
          })}
          aria-label={playing ? 'Pause sample' : 'Play sample'}
          onclick={(event) => {
            event.stopPropagation();
            onToggle();
          }}
        >
          {#if playing}
            <Pause fill="currentColor" strokeWidth={0} />
          {:else}
            <Play class={css({ ml: '2px' })} fill="currentColor" strokeWidth={0} />
          {/if}
        </button>

        <span
          class={css({
            flex: 'none',
            minW: '58px',
            textAlign: 'center',
            fontSize: '11.5px',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: 'rgba(255, 255, 255, 0.92)',
            letterSpacing: '0.01em',
            whiteSpace: 'nowrap',
            _mobile: {
              fontSize: '10.5px',
              minW: '54px'
            },
            _narrow: {
              fontSize: '9.5px',
              minW: '50px'
            }
          })}
        >
          {fmtTimeMs(time)}
        </span>

        <input
          type="range"
          min="0"
          max={duration}
          step="0.01"
          value={time}
          aria-label="Seek in sample"
          class={css({
            flex: 1,
            minW: '40px',
            appearance: 'none',
            h: '4px',
            rounded: 'full',
            m: 0,
            cursor: 'pointer',
            bg: 'linear-gradient(to right, token(colors.accent) 0%, token(colors.accent) var(--pct, 0%), rgba(255, 255, 255, 0.32) var(--pct, 0%), rgba(255, 255, 255, 0.32) 100%)',
            outline: 'none',
            '&::-webkit-slider-thumb': {
              WebkitAppearance: 'none',
              w: '13px',
              h: '13px',
              rounded: 'full',
              bg: 'white',
              border: '0',
              boxShadow: '0 1px 5px rgba(0, 0, 0, 0.45)',
              cursor: 'grab'
            },
            '&::-moz-range-thumb': {
              w: '13px',
              h: '13px',
              rounded: 'full',
              bg: 'white',
              border: '0',
              boxShadow: '0 1px 5px rgba(0, 0, 0, 0.45)',
              cursor: 'grab'
            },
            _focusVisible: {
              boxShadow: '0 0 0 3px rgba(228, 87, 46, 0.4)'
            }
          })}
          style={`--pct:${pct}%`}
          oninput={(event) => onSeek(Number(event.currentTarget.value))}
        />

        <span
          class={css({
            flex: 'none',
            minW: '58px',
            textAlign: 'center',
            fontSize: '11.5px',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: 'rgba(255, 255, 255, 0.92)',
            letterSpacing: '0.01em',
            whiteSpace: 'nowrap',
            _mobile: {
              fontSize: '10.5px',
              minW: '54px'
            },
            _narrow: {
              fontSize: '9.5px',
              minW: '50px'
            }
          })}
        >
          {fmtTimeMs(duration)}
        </span>

        <span
          class={css({
            flex: 'none',
            fontSize: '10.5px',
            fontWeight: 600,
            color: 'rgba(255, 255, 255, 0.62)',
            whiteSpace: 'nowrap',
            _mobile: {
              display: 'none'
            }
          })}
        >
          Preview · no audio
        </span>
      </div>
    </div>
  </div>
</section>

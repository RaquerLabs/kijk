<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { LESSON, SPEEDS, TOKENS, TOKEN_START } from '$lib/lesson/sample';
  import { createTranscriptScroller } from '$lib/study/transcript-scroll';

  let {
    rate,
    activeIdx,
    currentLine,
    selectedIdx,
    savedKeys,
    showJump,
    onSelectWord,
    onSetRate,
    onJump,
    onManualScroll
  }: {
    rate: number;
    activeIdx: number;
    currentLine: number;
    selectedIdx: number;
    savedKeys: Set<string>;
    showJump: boolean;
    onSelectWord: (index: number, el: HTMLElement) => void;
    onSetRate: (rate: number) => void;
    onJump: () => void;
    onManualScroll: () => void;
  } = $props();

  let transcriptScrollEl = $state<HTMLDivElement>();
  const lineEls: (HTMLParagraphElement | undefined)[] = [];

  const scroller = createTranscriptScroller({
    getContainer: () => transcriptScrollEl,
    getLine: (line) => lineEls[line],
    onManualScroll: () => onManualScroll()
  });

  export function scrollToLine(line: number, smooth: boolean) {
    scroller.scrollToLine(line, smooth);
  }

  function handleScroll() {
    scroller.handleScroll();
  }

  const speedBtn = css({
    border: '0',
    bg: 'transparent',
    rounded: 'full',
    p: '6px 10px',
    fontSize: '12px',
    fontWeight: 600,
    color: 'muted',
    transition: 'background 0.15s, color 0.15s, box-shadow 0.15s',
    _hover: {
      color: 'ink'
    },
    '&[data-on="true"]': {
      bg: 'card',
      color: 'ink',
      boxShadow: '0 1px 4px rgba(30, 30, 40, 0.12)'
    },
    _mobile: {
      p: '6px 8px',
      fontSize: '11.5px'
    }
  });

  const lineClass = css({
    p: '5px 8px',
    m: '0 -8px',
    rounded: '12px',
    fontFamily: 'serif',
    fontSize: '23px',
    lineHeight: 1.82,
    letterSpacing: '-0.005em',
    color: 'ink',
    opacity: 0.44,
    transition: 'opacity 0.25s ease',
    '&[data-state="past"]': {
      opacity: 0.32
    },
    '&[data-state="current"]': {
      opacity: 1
    },
    _mobile: {
      fontSize: '20px',
      lineHeight: 1.78,
      p: '5px 6px',
      m: '0 -6px'
    }
  });

  const wordClass = css({
    display: 'inline-block',
    border: '0',
    bg: 'transparent',
    p: '1px 4px',
    rounded: '8px',
    font: 'inherit',
    color: 'inherit',
    position: 'relative',
    transition: 'background 0.13s ease, color 0.13s ease, box-shadow 0.13s ease',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    _hover: {
      bg: 'accent-wash',
      color: 'ink'
    },
    '&[data-active="true"]': {
      bg: 'accent',
      color: 'white',
      boxShadow: '0 3px 10px rgba(228, 87, 46, 0.25)',
      opacity: 1
    },
    '&[data-selected="true"]': {
      boxShadow: '0 0 0 2px token(colors.card), 0 0 0 4px token(colors.accent)'
    },
    '&[data-active="true"][data-selected="true"]': {
      boxShadow:
        '0 0 0 2px token(colors.card), 0 0 0 4px token(colors.accent), 0 4px 12px rgba(228, 87, 46, 0.25)'
    },
    '&[data-saved="true"]::after': {
      content: '""',
      position: 'absolute',
      left: '50%',
      bottom: '-3px',
      w: '4px',
      h: '4px',
      ml: '-2px',
      rounded: 'full',
      bg: 'accent'
    },
    '&[data-active="true"][data-saved="true"]::after': {
      bg: 'white'
    },
    _mobile: {
      p: '1px 3px'
    }
  });

  const sampleEndLine = css({
    h: '1px',
    flex: 1,
    bg: 'line-2'
  });
</script>

<section
  class={css({
    position: 'relative',
    bg: 'card',
    border: '1px solid',
    borderColor: 'line',
    rounded: '26px',
    boxShadow: 'panel',
    overflow: 'hidden',
    _mobile: {
      rounded: '20px'
    }
  })}
>
  <div
    class={css({
      display: 'flex',
      alignItems: 'flex-start',
      justifyContent: 'space-between',
      gap: '16px',
      p: '19px 26px 15px',
      borderBottom: '1px solid',
      borderColor: 'line-2',
      _mobile: {
        p: '15px 16px 12px'
      },
      _narrow: {
        flexDirection: 'column',
        gap: '10px'
      }
    })}
  >
    <div>
      <h2
        class={css({
          fontFamily: 'serif',
          fontWeight: 500,
          fontSize: '25px',
          letterSpacing: '-0.02em',
          m: '0 0 3px',
          lineHeight: 1.1,
          _mobile: {
            fontSize: '22px'
          }
        })}
      >
        Transcript
      </h2>
      <p
        class={css({
          m: 0,
          fontSize: '13px',
          color: 'muted',
          _mobile: {
            fontSize: '12px'
          }
        })}
      >
        Click any word to pause and see its meaning.
      </p>
    </div>
    <div
      class={css({
        display: 'inline-flex',
        bg: 'paper',
        border: '1px solid',
        borderColor: 'line',
        rounded: 'full',
        p: '3px',
        gap: '2px',
        _narrow: {
          alignSelf: 'flex-start'
        }
      })}
      role="group"
      aria-label="Playback speed"
    >
      {#each SPEEDS as speed (speed)}
        <button
          type="button"
          class={speedBtn}
          data-on={rate === speed}
          onclick={() => onSetRate(speed)}
        >
          {speed}×
        </button>
      {/each}
    </div>
  </div>

  <div
    bind:this={transcriptScrollEl}
    class={css({
      position: 'relative',
      maxH: 'min(45vh, 470px)',
      overflowY: 'auto',
      p: '11px 26px 4px',
      overscrollBehavior: 'contain',
      scrollbarWidth: 'thin',
      scrollbarColor: '#D8CFBF transparent',
      _mobile: {
        maxH: 'min(52vh, 520px)',
        p: '8px 16px 2px'
      },
      _narrow: {
        maxH: '50vh'
      }
    })}
    onscroll={handleScroll}
  >
    <div class={css({ display: 'flex', flexDirection: 'column', gap: '1px' })}>
      {#each LESSON.lines as line, lineIndex (lineIndex)}
        {@const start = TOKEN_START[lineIndex]}
        <p
          bind:this={lineEls[lineIndex]}
          class={lineClass}
          data-state={lineIndex < currentLine
            ? 'past'
            : lineIndex === currentLine
              ? 'current'
              : undefined}
        >
          {#each line.w as word, wi (wi)}
            {@const idx = start + wi}
            {@const token = TOKENS[idx]}
            <button
              type="button"
              class={wordClass}
              data-word
              aria-label={`${word.w} — see meaning`}
              data-active={activeIdx === idx}
              data-selected={selectedIdx === idx}
              data-saved={savedKeys.has(token.lemma)}
              onclick={(event) => {
                event.stopPropagation();
                onSelectWord(idx, event.currentTarget);
              }}>{word.w}{word.p ?? ''}</button
            >{wi < line.w.length - 1 ? ' ' : ''}
          {/each}
        </p>
      {/each}
    </div>
    <div
      class={css({
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        m: '14px 0 20px',
        color: 'muted',
        fontSize: '11.5px',
        letterSpacing: '0.015em',
        textAlign: 'center',
        lineHeight: 1.4,
        _mobile: {
          fontSize: '10.5px',
          mb: '16px'
        }
      })}
    >
      <span class={sampleEndLine}></span>
      <span
        >Sample transcript ends at 1:08 · the full lesson continues with the rest of the video</span
      >
      <span class={sampleEndLine}></span>
    </div>
  </div>

  {#if showJump}
    <button
      type="button"
      class={css({
        position: 'absolute',
        left: '50%',
        bottom: '16px',
        transform: 'translateX(-50%)',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '6px',
        border: '0',
        bg: 'ink',
        color: 'white',
        rounded: 'full',
        p: '9px 14px',
        fontSize: '12.5px',
        fontWeight: 600,
        boxShadow: 'jump',
        zIndex: 5,
        transition: 'background 0.15s, transform 0.15s',
        whiteSpace: 'nowrap',
        _hover: {
          transform: 'translateX(-50%) translateY(-1px)',
          bg: '#000'
        },
        '& svg': {
          w: '13px',
          h: '13px'
        }
      })}
      onclick={onJump}
    >
      Jump to current word
      <ChevronDown strokeWidth={2.3} />
    </button>
  {/if}
</section>

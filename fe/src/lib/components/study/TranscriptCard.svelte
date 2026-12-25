<script lang="ts">
  import { ChevronDown, Download } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Card } from '$lib/components';
  import { formatTranscriptText, transcriptFilename, type Lesson } from '$lib/lesson';
  import { createTranscriptScroller } from '$lib/study/transcript-scroll';

  let {
    lesson,
    activeIdx,
    currentLine,
    selectedIdx,
    savedKeys,
    showJump,
    onSelectWord,
    onJump,
    onManualScroll
  }: {
    lesson: Lesson;
    activeIdx: number;
    currentLine: number;
    selectedIdx: number;
    savedKeys: Set<string>;
    showJump: boolean;
    onSelectWord: (index: number, el: HTMLElement) => void;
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

  const separatesWordsWithSpace = $derived(
    lesson.languageCode !== 'zh' ||
      lesson.lines.some((line) => line.w.some((word) => Boolean(word.display)))
  );

  function lineState(lineIndex: number): 'past' | 'current' | undefined {
    if (lineIndex < currentLine) return 'past';
    if (lineIndex === currentLine) return 'current';
    return undefined;
  }

  function handleScroll() {
    scroller.handleScroll();
  }

  function downloadTranscript(event: MouseEvent) {
    event.stopPropagation();
    const content = formatTranscriptText(lesson);
    if (!content) return;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = transcriptFilename(lesson);
    link.click();
    URL.revokeObjectURL(url);
  }

  const downloadButton = css({
    position: 'absolute',
    bottom: '10px',
    right: '10px',
    zIndex: 5,
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '5px',
    h: '30px',
    px: '9px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    rounded: '8px',
    fontSize: '12px',
    fontWeight: 600,
    color: 'ink-2',
    cursor: 'pointer',
    whiteSpace: 'nowrap',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s, transform 0.15s',
    '&:hover:not(:disabled)': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep',
      transform: 'translateY(-1px)'
    },
    _disabled: {
      opacity: 0.35,
      cursor: 'not-allowed',
      transform: 'none'
    },
    '& svg': {
      flex: 'none',
      w: '14px',
      h: '14px'
    },
    _mobile: {
      top: '8px',
      right: '12px',
      w: '30px',
      px: 0,
      '& span': {
        display: 'none'
      }
    }
  });

  const lineClass = css({
    p: '5px 8px',
    m: '0 -8px',
    rounded: '8px',
    fontFamily: 'serif',
    fontSize: '23px',
    lineHeight: 1.82,
    letterSpacing: '-0.005em',
    color: 'ink',
    opacity: 0.44,
    transition: 'opacity 0.25s ease',
    '&:first-child': {
      pr: '112px'
    },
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
      m: '0 -6px',
      '&:first-child': {
        pr: '44px'
      }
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
      rounded: '8px',
      bg: 'accent'
    },
    '&[data-active="true"][data-saved="true"]::after': {
      bg: 'white'
    },
    _mobile: {
      p: '1px 3px'
    }
  });
</script>

<Card title="Transcripts" ariaLabel="Transcript" fillsHeight>
  <button
    type="button"
    class={downloadButton}
    disabled={lesson.lines.length === 0}
    title="Download transcript (.txt)"
    aria-label="Download transcript"
    onclick={downloadTranscript}
  >
    <Download strokeWidth={2} />
    <!-- <span>Download</span> -->
  </button>

  <div
    bind:this={transcriptScrollEl}
    class={css({
      position: 'relative',
      flex: '1',
      minH: 0,
      overflowY: 'auto',
      p: '8px 22px 18px',
      overscrollBehavior: 'contain',
      scrollbarWidth: 'thin',
      scrollbarColor: 'token(colors.scrollbar) transparent',
      _mobile: {
        p: '8px 16px 14px'
      }
    })}
    onscroll={handleScroll}
  >
    <div class={css({ display: 'flex', flexDirection: 'column', gap: '1px' })}>
      {#each lesson.lines as line, lineIndex (lineIndex)}
        {@const start = lesson.tokenStart[lineIndex]}
        <p bind:this={lineEls[lineIndex]} class={lineClass} data-state={lineState(lineIndex)}>
          {#each line.w as word, wi (wi)}
            {@const idx = start + wi}
            {@const token = lesson.tokens[idx]}
            {@const label = word.display ?? word.w}
            <button
              type="button"
              class={wordClass}
              data-word
              aria-label={`${label} — see meaning`}
              data-active={activeIdx === idx}
              data-selected={selectedIdx === idx}
              data-saved={savedKeys.has(token.lemma)}
              onclick={(event) => {
                event.stopPropagation();
                onSelectWord(idx, event.currentTarget);
              }}>{label}{word.p ?? ''}</button
            >{wi < line.w.length - 1 && separatesWordsWithSpace ? ' ' : ''}
          {/each}
        </p>
      {/each}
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
        rounded: '8px',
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
</Card>

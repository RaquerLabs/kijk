<script lang="ts">
  import { ChevronDown, Download } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Card } from '$lib/components';
  import {
    fmtTimeMs,
    formatTranscriptText,
    timeToToken,
    transcriptFilename,
    type Lesson
  } from '$lib/lesson';
  import type { StopSlot } from '$lib/study/types';
  import { createTranscriptScroller } from '$lib/study/transcript-scroll';

  let {
    lesson,
    activeIdx,
    currentLine,
    selectedIdx,
    savedKeys,
    stops,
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
    stops: StopSlot[];
    showJump: boolean;
    onSelectWord: (index: number, el: HTMLElement) => void;
    onJump: () => void;
    onManualScroll: () => void;
  } = $props();

  let transcriptScrollEl = $state<HTMLDivElement>();

  const scroller = createTranscriptScroller({
    getContainer: () => transcriptScrollEl,
    getLine: (line) =>
      transcriptScrollEl?.querySelector<HTMLElement>(`[data-line="${line}"]`) ?? undefined,
    onManualScroll: () => onManualScroll()
  });

  export function scrollToLine(line: number, smooth: boolean) {
    scroller.scrollToLine(line, smooth);
  }

  const isChinese = $derived(lesson.languageCode === 'zh');

  // Attach each stop badge to the word playing at that time.
  const stopsByToken = $derived.by(() => {
    const markersByToken: { slot: number; time: number }[][] = [];
    if (lesson.tokens.length === 0) return markersByToken;

    stops.forEach((time, slot) => {
      if (time === null) return;

      const tokenIdx = timeToToken(lesson.tokens, time);
      const anchorIdx = tokenIdx >= 0 ? tokenIdx : 0;
      const markers = (markersByToken[anchorIdx] ??= []);
      markers.push({ slot, time });
    });
    return markersByToken;
  });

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

  const downloadButtonPosition = css({
    position: 'absolute',
    bottom: '10px',
    right: '14px',
    zIndex: 5
  });

  const scrollAreaClass = css({
    position: 'relative',
    flex: '1',
    minH: 0,
    overflowY: 'auto',
    p: '8px 22px 42px',
    overscrollBehavior: 'contain',
    scrollbarWidth: 'thin',
    scrollbarColor: 'token(colors.scrollbar) transparent',
    _mobile: {
      p: '8px 16px 40px'
    }
  });

  const lineListClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
    '&[data-chinese="true"]': {
      gap: '6px'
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
    '&[data-chinese="true"]': {
      display: 'flex',
      flexWrap: 'wrap',
      alignItems: 'flex-end',
      columnGap: '2px',
      rowGap: '6px',
      lineHeight: 1.25
    },
    '&[data-state="past"] [data-word]': {
      opacity: 0.32
    },
    '&[data-state="current"] [data-word]': {
      opacity: 1
    },
    '&[data-chinese="true"] [data-stop-marker]': {
      alignSelf: 'center',
      mb: 0
    },
    _mobile: {
      fontSize: '20px',
      lineHeight: 1.78,
      p: '5px 6px',
      m: '0 -6px',
      '&[data-chinese="true"]': {
        columnGap: '1px',
        rowGap: '5px'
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
    opacity: 0.44,
    position: 'relative',
    transition:
      'background 0.13s ease, color 0.13s ease, box-shadow 0.13s ease, opacity 0.25s ease',
    cursor: 'pointer',
    WebkitTapHighlightColor: 'transparent',
    '&[data-chinese="true"]': {
      display: 'inline-flex',
      alignItems: 'flex-end',
      p: '3px 5px 3px'
    },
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
    '&[data-active="true"] [data-pinyin]': {
      color: 'rgba(255, 255, 255, 0.92)'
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
      p: '1px 3px',
      '&[data-chinese="true"]': {
        p: '2px 4px 2px'
      }
    }
  });

  const stopMarkerClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minW: '18px',
    h: '18px',
    px: '4px',
    mr: '3px',
    verticalAlign: 'middle',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'rgba(228, 87, 46, 0.38)',
    bg: 'accent-soft',
    color: 'accent-deep',
    fontFamily: 'mono',
    fontSize: '10px',
    fontWeight: 700,
    lineHeight: 1,
    letterSpacing: '-0.02em',
    userSelect: 'none',
    _mobile: {
      minW: '16px',
      h: '16px',
      mr: '2px',
      fontSize: '9px'
    }
  });

  const rubyClass = css({
    rubyPosition: 'over',
    rubyAlign: 'center'
  });

  const pinyinClass = css({
    fontFamily: 'sans',
    fontSize: '11.5px',
    fontWeight: 500,
    lineHeight: 1.15,
    minH: '1.15em',
    letterSpacing: '0.01em',
    color: 'ink-2',
    whiteSpace: 'nowrap',
    userSelect: 'none',
    mb: '1px',
    _mobile: {
      fontSize: '10.5px'
    }
  });

  const hanziClass = css({
    fontSize: '24px',
    lineHeight: 1.2,
    letterSpacing: '0.02em',
    whiteSpace: 'nowrap',
    _mobile: {
      fontSize: '21px'
    }
  });

  const jumpButtonClass = css({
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
  });
</script>

<Card title="Transcripts" ariaLabel="Transcript" fillsHeight>
  <Button
    size="iconMd"
    centered
    fit
    class={downloadButtonPosition}
    disabled={lesson.lines.length === 0}
    title="Download transcript (.txt)"
    aria-label="Download transcript"
    onclick={downloadTranscript}
  >
    <Download strokeWidth={2} />
  </Button>

  <div bind:this={transcriptScrollEl} class={scrollAreaClass} onscroll={handleScroll}>
    <div class={lineListClass} data-chinese={isChinese || undefined}>
      {#each lesson.lines as line, lineIndex (lineIndex)}
        <p
          class={lineClass}
          data-line={lineIndex}
          data-chinese={isChinese || undefined}
          data-state={lineState(lineIndex)}
        >
          {#each line.w as token, wi (token.idx)}
            {#each stopsByToken[token.idx] ?? [] as marker (marker.slot)}
              <span
                class={stopMarkerClass}
                data-stop-marker
                title={`Stop ${marker.slot} at ${fmtTimeMs(marker.time)}`}
              >
                {marker.slot}
              </span>
            {/each}
            {@const hasPinyin = Boolean(token.display && token.display !== token.w)}
            {@const pinyin = hasPinyin ? token.display : ''}
            {@const label = token.display ?? token.w}
            {@const ariaWord = hasPinyin ? `${token.w} (${token.display})` : label}
            <button
              type="button"
              class={wordClass}
              data-word
              data-chinese={isChinese || undefined}
              aria-label={`${ariaWord} — see meaning`}
              data-active={activeIdx === token.idx}
              data-selected={selectedIdx === token.idx}
              data-saved={savedKeys.has(token.lemma)}
              onclick={(event) => {
                event.stopPropagation();
                onSelectWord(token.idx, event.currentTarget);
              }}
            >
              {#if isChinese}
                <ruby class={rubyClass}>
                  {token.w}<rt class={pinyinClass} data-pinyin translate="no">{pinyin}</rt>
                </ruby>{#if token.p}<span class={hanziClass}>{token.p}</span>{/if}
              {:else}
                {label}{token.p ?? ''}
              {/if}
            </button>{!isChinese && wi < line.w.length - 1 ? ' ' : ''}
          {/each}
        </p>
      {/each}
    </div>
  </div>

  {#if showJump}
    <button type="button" class={jumpButtonClass} onclick={onJump}>
      Jump to current word
      <ChevronDown strokeWidth={2.3} />
    </button>
  {/if}
</Card>

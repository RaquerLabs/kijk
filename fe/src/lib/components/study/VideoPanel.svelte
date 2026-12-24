<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ArrowLeft, Bookmark, CircleQuestionMark } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { SPEEDS } from '$lib/lesson';

  let {
    title,
    meta,
    rate,
    savedWordsCount,
    helpOpen,
    wordsOpen,
    onBack,
    onHelp,
    onWords,
    onSetRate,
    children
  }: {
    title: string;
    meta: string;
    rate: number;
    savedWordsCount: number;
    helpOpen: boolean;
    wordsOpen: boolean;
    onBack: () => void;
    onHelp: () => void;
    onWords: () => void;
    onSetRate: (rate: number) => void;
    children: Snippet;
  } = $props();

  const panel = css({
    flex: 'none',
    display: 'grid',
    gridTemplateColumns: '88px minmax(0, 1fr) 44px',
    gridTemplateAreas: '"controls video speed"',
    alignItems: 'start',
    gap: '14px',
    p: '14px 16px 16px',
    bg: 'rgba(255, 252, 246, 0.78)',
    border: '1px solid',
    borderColor: 'line',
    rounded: '24px',
    boxShadow: 'panel',
    _mobile: {
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      gridTemplateAreas: '"controls speed" "video video"',
      gap: '10px',
      p: '12px',
      rounded: '20px'
    }
  });

  const controls = css({
    gridArea: 'controls',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    _mobile: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: '6px'
    }
  });

  const controlButton = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '6px',
    w: '100%',
    h: '38px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    rounded: '12px',
    fontSize: '12px',
    fontWeight: 600,
    color: 'ink-2',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s, transform 0.15s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep',
      transform: 'translateY(-1px)'
    },
    '&[aria-expanded="true"]': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    },
    '& svg': {
      flex: 'none',
      w: '15px',
      h: '15px'
    },
    _mobile: {
      w: 'auto',
      h: '34px',
      px: '9px',
      rounded: '10px'
    }
  });

  const buttonLabel = css({
    _mobile: {
      display: 'none'
    }
  });

  const wordsBadge = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minW: '18px',
    h: '18px',
    px: '5px',
    rounded: 'full',
    bg: 'accent-soft',
    color: 'accent-deep',
    fontSize: '10.5px',
    fontWeight: 700
  });

  const videoColumn = css({
    gridArea: 'video',
    minW: 0,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '7px'
  });

  const titleStyle = css({
    m: 0,
    w: '100%',
    textAlign: 'center',
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: 'clamp(18px, 2.2vw, 25px)',
    lineHeight: 1.15,
    letterSpacing: '-0.02em',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  });

  const metaStyle = css({
    m: 0,
    maxW: '100%',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'muted',
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis'
  });

  const speedGroup = css({
    gridArea: 'speed',
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line',
    rounded: 'full',
    p: '3px',
    _mobile: {
      flexDirection: 'row'
    }
  });

  const speedButton = css({
    border: '0',
    bg: 'transparent',
    rounded: 'full',
    p: '6px 4px',
    fontSize: '10.5px',
    fontWeight: 700,
    lineHeight: 1.1,
    color: 'muted',
    whiteSpace: 'nowrap',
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
      p: '5px 8px',
      fontSize: '11px'
    }
  });
</script>

<section class={panel} aria-label="Video and controls">
  <div class={controls}>
    <button
      type="button"
      class={controlButton}
      title="New video"
      aria-label="New video"
      onclick={onBack}
    >
      <ArrowLeft strokeWidth={2.1} />
      <span class={buttonLabel}>Back</span>
    </button>
    <button
      type="button"
      class={controlButton}
      title="Help and shortcuts"
      aria-label="Help and shortcuts"
      aria-haspopup="dialog"
      aria-expanded={helpOpen}
      onclick={onHelp}
    >
      <CircleQuestionMark strokeWidth={2} />
      <span class={buttonLabel}>Help</span>
    </button>
    <button
      type="button"
      class={controlButton}
      title="Word list"
      aria-label="Word list"
      aria-haspopup="dialog"
      aria-expanded={wordsOpen}
      data-words-btn
      onclick={onWords}
    >
      <Bookmark strokeWidth={1.9} />
      <span class={buttonLabel}>Words</span>
      <span class={wordsBadge}>{savedWordsCount}</span>
    </button>
  </div>

  <div class={videoColumn}>
    <h1 class={titleStyle}>{title}</h1>
    <p class={metaStyle}>{meta}</p>
    {@render children()}
  </div>

  <div class={speedGroup} role="group" aria-label="Playback speed">
    {#each SPEEDS as speed (speed)}
      <button
        type="button"
        class={speedButton}
        data-on={rate === speed}
        onclick={() => onSetRate(speed)}
      >
        {speed}×
      </button>
    {/each}
  </div>
</section>

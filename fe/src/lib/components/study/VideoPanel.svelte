<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ArrowLeft, Bookmark, CircleQuestionMark } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Card } from '$lib/components';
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
    display: 'grid',
    gridTemplateColumns: '96px minmax(0, 1fr) 60px',
    gridTemplateAreas: '"controls video speed"',
    alignItems: 'start',
    gap: '14px',
    p: '14px 16px 16px',
    _mobile: {
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      gridTemplateAreas: '"controls speed" "video video"',
      gap: '10px',
      p: '12px'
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
    gap: '8px',
    _mobile: {
      flexDirection: 'row',
      gap: '6px'
    }
  });
</script>

<Card ariaLabel="Video and controls">
  <div class={panel}>
    <div class={controls}>
      <Button title="New video" aria-label="New video" onclick={onBack}>
        {#snippet icon()}
          <ArrowLeft strokeWidth={2.1} />
        {/snippet}
        Back
      </Button>
      <Button
        title="Help and shortcuts"
        aria-label="Help and shortcuts"
        aria-haspopup="dialog"
        aria-expanded={helpOpen}
        onclick={onHelp}
      >
        {#snippet icon()}
          <CircleQuestionMark strokeWidth={2} />
        {/snippet}
        Help
      </Button>
      <Button
        title="Word list"
        aria-label="Word list"
        aria-haspopup="dialog"
        aria-expanded={wordsOpen}
        data-words-btn
        badge={savedWordsCount}
        onclick={onWords}
      >
        {#snippet icon()}
          <Bookmark strokeWidth={1.9} />
        {/snippet}
        Words
      </Button>
    </div>

    <div class={videoColumn}>
      <h1 class={titleStyle}>{title}</h1>
      <p class={metaStyle}>{meta}</p>
      {@render children()}
    </div>

    <div class={speedGroup} role="group" aria-label="Playback speed">
      {#each SPEEDS as speed (speed)}
        <Button active={rate === speed} centered onclick={() => onSetRate(speed)}>
          {speed}×
        </Button>
      {/each}
    </div>
  </div>
</Card>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ArrowLeft, BookOpen, CircleQuestionMark } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Card } from '$lib/components';
  import { LANGUAGES, languageLabel } from '$lib/languages';
  import { SPEEDS } from '$lib/lesson';

  let {
    title,
    languageCode,
    captionSource,
    rate,
    savedWordsCount,
    helpOpen,
    vocabOpen,
    wordsOpen,
    onBack,
    onHelp,
    onVocab,
    onWords,
    onSetRate,
    children
  }: {
    title: string;
    languageCode: string;
    captionSource: string;
    rate: number;
    savedWordsCount: number;
    helpOpen: boolean;
    vocabOpen: boolean;
    wordsOpen: boolean;
    onBack: () => void;
    onHelp: () => void;
    onVocab: () => void;
    onWords: () => void;
    onSetRate: (rate: number) => void;
    children: Snippet;
  } = $props();

  const panel = css({
    display: 'grid',
    gridTemplateColumns: '96px minmax(0, 1fr) 60px',
    gridTemplateRows: 'auto 1fr',
    gridTemplateAreas: '"controls video speed" "meta video ."',
    alignItems: 'start',
    columnGap: '14px',
    rowGap: '12px',
    p: '14px 16px 16px',
    _mobile: {
      gridTemplateColumns: 'minmax(0, 1fr) auto',
      gridTemplateRows: 'auto',
      gridTemplateAreas: '"controls speed" "video video" "meta meta"',
      columnGap: '6px',
      rowGap: '10px',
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
      gap: '4px'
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

  const language = $derived(LANGUAGES.find((item) => item.code === languageCode));
  const captionKind = $derived(captionSource.toLowerCase().includes('auto') ? 'Auto' : 'Manual');
  const captionDescription = $derived(`${languageLabel(languageCode)} · ${captionSource}`);

  const captionLabel = css({
    gridArea: 'meta',
    alignSelf: 'end',
    justifySelf: 'start',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    px: '4px',
    fontSize: '11.5px',
    fontWeight: 600,
    lineHeight: 1.2,
    color: 'muted',
    whiteSpace: 'nowrap',
    _mobile: {
      justifySelf: 'center',
      mt: '-2px'
    }
  });

  const speedGroup = css({
    gridArea: 'speed',
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    _mobile: {
      flexDirection: 'row',
      gap: '4px'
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
        title="All words by frequency"
        aria-label="Lesson vocabulary"
        aria-haspopup="dialog"
        aria-expanded={vocabOpen}
        onclick={onVocab}
      >
        {#snippet icon()}
          <BookOpen strokeWidth={2} />
        {/snippet}
        Vocab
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
        Words
      </Button>
    </div>

    <span class={captionLabel} title={captionDescription} aria-label={captionDescription}>
      {#if language?.flag}<span aria-hidden="true">{language.flag}</span>{/if}
      <span>{captionKind}</span>
    </span>

    <div class={videoColumn}>
      <h1 class={titleStyle}>{title}</h1>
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

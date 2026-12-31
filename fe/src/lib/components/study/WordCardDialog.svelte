<script lang="ts">
  import { css } from 'styled-system/css';
  import type { DictionaryEntry, Token } from '$lib/lesson';
  import WordCard from './WordCard.svelte';

  let {
    token,
    entry,
    saved,
    onClose,
    onToggleSave,
    onSpeak,
    onEditGloss
  }: {
    token: Token;
    entry: DictionaryEntry;
    saved: boolean;
    onClose: () => void;
    onToggleSave: () => void;
    onSpeak: () => void;
    onEditGloss?: (gloss: string) => void;
  } = $props();

  const backdrop = css({
    position: 'fixed',
    inset: 0,
    zIndex: 220,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: '20px',
    bg: 'rgba(32, 36, 43, 0.42)',
    backdropFilter: 'blur(4px)',
    _mobile: {
      p: 0,
      alignItems: 'flex-end'
    }
  });

  const shell = css({
    position: 'relative',
    w: 'min(400px, 100%)',
    color: 'ink',
    animationName: 'cardIn',
    animationDuration: '170ms',
    animationTimingFunction: 'ease-out',
    _motionReduce: {
      animationName: 'none'
    },
    _mobile: {
      w: '100%',
      animationName: 'sheetIn',
      animationDuration: '220ms',
      animationTimingFunction: 'ease-out'
    }
  });

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') onClose();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class={backdrop}
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}
>
  <div class={shell} role="dialog" aria-modal="true" aria-label="Word meaning">
    <WordCard
      {token}
      {entry}
      {saved}
      showArrow={false}
      {onClose}
      {onToggleSave}
      {onSpeak}
      {onEditGloss}
    />
  </div>
</div>

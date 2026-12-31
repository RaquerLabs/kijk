<script lang="ts">
  import { css } from 'styled-system/css';
  import type { DictionaryEntry, LessonLine, Token } from '$lib/lesson';
  import type { WordCardPosition } from '$lib/study/types';
  import WordCard from './WordCard.svelte';

  let {
    token,
    line,
    entry,
    saved,
    pos,
    onClose,
    onToggleSave,
    onSpeak,
    onReplayClip,
    onEditGloss
  }: {
    token: Token;
    line: LessonLine;
    entry: DictionaryEntry;
    saved: boolean;
    pos: WordCardPosition | null;
    onClose: () => void;
    onToggleSave: () => void;
    onSpeak: () => void;
    onReplayClip: () => void;
    onEditGloss?: (gloss: string) => void;
  } = $props();

  let shellEl = $state<HTMLDivElement>();

  export function height() {
    return shellEl?.offsetHeight ?? 0;
  }

  export function contains(event: MouseEvent) {
    // The clicked button can be unmounted before the click reaches window; composedPath keeps the original path.
    return shellEl ? event.composedPath().includes(shellEl) : false;
  }

  const popover = css({
    position: 'fixed',
    zIndex: 120,
    w: '372px',
    p: 0,
    color: 'ink',
    animationName: 'cardIn',
    animationDuration: '170ms',
    animationTimingFunction: 'ease-out',
    _motionReduce: {
      animationName: 'none'
    },
    _mobile: {
      left: '0',
      right: '0',
      bottom: '0',
      top: 'auto',
      w: 'auto',
      animationName: 'sheetIn',
      animationDuration: '220ms',
      animationTimingFunction: 'ease-out'
    }
  });
</script>

<div
  bind:this={shellEl}
  class={popover}
  style={pos ? `left:${pos.left}px;top:${pos.top}px` : undefined}
  role="dialog"
  tabindex="-1"
  aria-label="Word meaning"
>
  <WordCard
    {token}
    {line}
    {entry}
    {saved}
    above={pos?.above ?? false}
    arrowLeft={pos?.arrowLeft ?? 0}
    {onClose}
    {onToggleSave}
    {onSpeak}
    {onReplayClip}
    {onEditGloss}
  />
</div>

<script lang="ts">
  import { Bookmark, Pencil, SquarePlay, Volume2, X } from '@lucide/svelte';
  import { tick } from 'svelte';
  import { css } from 'styled-system/css';
  import type { DictionaryEntry, LessonLine, Token } from '$lib/lesson';

  let {
    token,
    line,
    entry,
    saved,
    above = false,
    arrowLeft = 0,
    showArrow = true,
    onClose,
    onToggleSave,
    onSpeak,
    onReplayClip,
    onEditGloss
  }: {
    token: Token;
    line?: LessonLine;
    entry: DictionaryEntry;
    saved: boolean;
    above?: boolean;
    arrowLeft?: number;
    showArrow?: boolean;
    onClose: () => void;
    onToggleSave: () => void;
    onSpeak: () => void;
    onReplayClip?: () => void;
    onEditGloss?: (gloss: string) => void;
  } = $props();

  let editingGloss = $state(false);
  let glossDraft = $state('');
  let glossInput = $state<HTMLInputElement>();

  const displayWord = $derived(token.display ?? token.w);
  const hasDistinctDisplay = $derived(Boolean(token.display && token.display !== token.w));
  const subtitle = $derived(hasDistinctDisplay ? token.w : (entry.ipa ?? ''));
  const lemma = $derived(entry.l || token.w);

  async function startEditingGloss() {
    glossDraft = entry.g === '—' ? '' : entry.g;
    editingGloss = true;
    await tick();
    glossInput?.select();
  }

  function cancelEditingGloss() {
    editingGloss = false;
  }

  function saveGloss(event: SubmitEvent) {
    event.preventDefault();
    const gloss = glossDraft.trim();
    if (!gloss || !onEditGloss) return;

    onEditGloss(gloss);
    editingGloss = false;
  }

  $effect(() => {
    if (token.idx >= 0) editingGloss = false;
  });

  const cardArrow = css({
    position: 'absolute',
    zIndex: 1,
    w: '14px',
    h: '14px',
    bg: 'card-lift',
    borderLeft: '1px solid',
    borderTop: '1px solid',
    borderColor: 'rgba(213, 201, 183, 0.92)',
    transform: 'rotate(45deg)',
    top: '-7px',
    '&[data-above="true"]': {
      top: 'auto',
      bottom: '-7px',
      borderLeft: '0',
      borderTop: '0',
      borderRight: '1px solid',
      borderBottom: '1px solid',
      borderColor: 'rgba(213, 201, 183, 0.92)'
    },
    _mobile: {
      display: 'none'
    }
  });

  const cardClose = css({
    position: 'absolute',
    top: '4px',
    right: '4px',
    zIndex: 6,
    w: '28px',
    h: '28px',
    border: '0',
    rounded: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'muted',
    transition: 'background 0.15s, color 0.15s',
    _hover: {
      bg: 'accent-soft',
      color: 'accent-deep'
    },
    '& svg': {
      w: '18px',
      h: '18px'
    },
    _mobile: {
      top: '8px',
      right: '8px'
    }
  });

  const cardBody = css({
    position: 'relative',
    zIndex: 2,
    bg: 'card-lift',
    border: '1px solid',
    borderColor: 'rgba(213, 201, 183, 0.92)',
    rounded: '8px',
    boxShadow: 'card',
    p: '17px 20px 19px',
    maxH: 'min(72vh, 560px)',
    overflowY: 'auto',
    scrollbarWidth: 'thin',
    scrollbarColor: 'token(colors.scrollbar) transparent',
    _mobile: {
      rounded: '8px 8px 0 0',
      maxH: '74vh',
      p: '19px 20px calc(19px + env(safe-area-inset-bottom))'
    }
  });

  const kickerRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    mb: '8px',
    pr: '28px'
  });

  const kickerLabel = css({
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'muted'
  });

  const posBadge = css({
    fontSize: '10px',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'teal',
    bg: 'teal-soft',
    p: '4px 7px',
    rounded: '8px'
  });

  const headingRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '9px',
    flexWrap: 'wrap',
    mb: '14px'
  });

  const wordHeading = css({
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: '37px',
    lineHeight: 1,
    letterSpacing: '-0.025em',
    m: 0,
    _mobile: {
      fontSize: '34px'
    }
  });

  const subtitleText = css({
    fontSize: '13px',
    color: 'muted',
    mt: '7px',
    whiteSpace: 'nowrap'
  });

  const actionGroup = css({
    ml: 'auto',
    display: 'flex',
    gap: '6px'
  });

  const roundBtn = css({
    w: '34px',
    h: '34px',
    flex: 'none',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'ink-2',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
    _hover: {
      borderColor: 'accent',
      color: 'accent-deep',
      bg: 'accent-soft'
    },
    '&[data-accent="true"]': {
      bg: 'ink',
      borderColor: 'ink',
      color: 'white',
      _hover: {
        bg: 'accent',
        borderColor: 'accent',
        color: 'white'
      }
    },
    '& svg': {
      w: '15px',
      h: '15px'
    }
  });

  const sentenceBox = css({
    bg: 'paper',
    rounded: '8px',
    p: '12px 14px 13px',
    mb: '12px'
  });

  const sentenceKicker = css({
    m: '0 0 4px',
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: 'muted'
  });

  const glossText = css({
    m: '0 0 9px',
    fontSize: '18px',
    fontWeight: 700,
    lineHeight: 1.25,
    color: 'ink',
    _narrow: {
      fontSize: '17px'
    }
  });

  const glossAloneText = css({
    m: 0,
    fontSize: '18px',
    fontWeight: 700,
    lineHeight: 1.25,
    color: 'ink',
    _narrow: {
      fontSize: '17px'
    }
  });

  const sentenceHeaderClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px'
  });

  const editButtonClass = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '24px',
    h: '24px',
    border: '0',
    rounded: '8px',
    bg: 'transparent',
    color: 'muted',
    cursor: 'pointer',
    _hover: {
      bg: 'accent-soft',
      color: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const glossFormClass = css({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap',
    m: '0 0 9px'
  });

  const glossInputClass = css({
    flex: '1',
    minW: '140px',
    h: '34px',
    px: '10px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    fontFamily: 'inherit',
    fontSize: '14px',
    color: 'ink',
    _placeholder: {
      color: 'muted'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '-1px'
    }
  });

  const glossSaveButtonClass = css({
    h: '30px',
    px: '11px',
    border: '1px solid',
    borderColor: 'ink',
    rounded: '8px',
    bg: 'ink',
    color: 'white',
    fontSize: '12px',
    fontWeight: 700,
    cursor: 'pointer',
    _hover: {
      bg: '#000'
    }
  });

  const glossCancelButtonClass = css({
    h: '30px',
    px: '9px',
    border: '0',
    rounded: '8px',
    bg: 'transparent',
    color: 'muted',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    _hover: {
      color: 'accent-deep',
      bg: 'accent-soft'
    }
  });

  const sentenceText = css({
    m: '0 0 4px',
    fontFamily: 'serif',
    fontSize: '17.5px',
    lineHeight: 1.5,
    color: 'ink',
    overflowWrap: 'anywhere',
    '& mark': {
      bg: 'accent',
      color: 'white',
      rounded: '8px',
      p: '1px 4px',
      m: '0 1px',
      fontWeight: 500
    }
  });

  const translationText = css({
    m: 0,
    fontSize: '12.5px',
    lineHeight: 1.45,
    color: 'muted',
    fontStyle: 'italic'
  });

  const tagRow = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px',
    m: '0 0 10px'
  });

  const tag = css({
    fontSize: '11.5px',
    fontWeight: 600,
    p: '5px 8px',
    rounded: '8px',
    bg: 'rgba(32, 36, 43, 0.055)',
    color: 'ink-2'
  });

  const tagLemma = css({
    bg: 'teal-soft',
    color: 'teal'
  });

  const noteText = css({
    m: '0 0 11px',
    fontSize: '13.5px',
    lineHeight: 1.55,
    color: 'ink-2'
  });

  const alsoRow = css({
    display: 'flex',
    gap: '8px',
    alignItems: 'baseline',
    m: '0 0 13px',
    fontSize: '13px',
    color: 'ink-2',
    lineHeight: 1.45
  });

  const alsoLabel = css({
    flex: 'none',
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'muted'
  });

  const saveButton = css({
    w: '100%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px solid',
    borderColor: 'ink',
    rounded: '8px',
    bg: 'ink',
    color: 'white',
    fontWeight: 700,
    fontSize: '14px',
    p: '12px 14px',
    transition: 'background 0.15s, transform 0.15s, color 0.15s, border-color 0.15s',
    _hover: {
      bg: '#000',
      transform: 'translateY(-1px)'
    },
    '& svg': {
      w: '15px',
      h: '15px'
    },
    '&[data-saved="true"]': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.32)',
      color: 'accent-deep'
    },
    '&[data-saved="true"]:hover': {
      bg: '#F8DFD1'
    },
    '&[data-saved="true"] svg': {
      fill: 'currentColor'
    }
  });
</script>

{#if showArrow}
  <div class={cardArrow} data-above={above} style={`left:${arrowLeft}px`}></div>
{/if}
<button type="button" class={cardClose} aria-label="Close" onclick={onClose}>
  <X strokeWidth={2.4} />
</button>

<div class={cardBody}>
  <div class={kickerRow}>
    <span class={kickerLabel}>Word</span>
    {#if entry.pos}
      <span class={posBadge}>{entry.pos}</span>
    {/if}
  </div>

  <div class={headingRow}>
    <h3 class={wordHeading}>{displayWord}</h3>
    {#if subtitle}
      <span class={subtitleText}>{subtitle}</span>
    {/if}
    <div class={actionGroup}>
      <button
        type="button"
        class={roundBtn}
        aria-label="Hear the word"
        title="Hear the word"
        onclick={onSpeak}
      >
        <Volume2 strokeWidth={1.8} />
      </button>
      {#if onReplayClip}
        <button
          type="button"
          class={roundBtn}
          data-accent="true"
          aria-label="Replay in the video"
          title="Replay in the video"
          onclick={onReplayClip}
        >
          <SquarePlay strokeWidth={1.8} />
        </button>
      {/if}
    </div>
  </div>

  <div class={sentenceBox}>
    <div class={sentenceHeaderClass}>
      <p class={sentenceKicker}>{line ? 'In this sentence' : 'Meaning'}</p>
      {#if onEditGloss && !editingGloss}
        <button
          type="button"
          class={editButtonClass}
          title="Edit translation"
          aria-label="Edit translation"
          onclick={startEditingGloss}
        >
          <Pencil strokeWidth={2} />
        </button>
      {/if}
    </div>

    {#if editingGloss}
      <form class={glossFormClass} onsubmit={saveGloss}>
        <input
          bind:this={glossInput}
          bind:value={glossDraft}
          class={glossInputClass}
          aria-label="Translation"
          placeholder="Translation…"
          maxlength="500"
        />
        <button type="submit" class={glossSaveButtonClass}>Save</button>
        <button type="button" class={glossCancelButtonClass} onclick={cancelEditingGloss}>
          Cancel
        </button>
      </form>
    {:else if line}
      <p class={glossText}>{entry.g}</p>
    {:else}
      <p class={glossAloneText}>{entry.g}</p>
    {/if}

    {#if line}
      <p class={sentenceText}>
        {#each line.w as word, wi (wi)}{wi > 0 ? ' ' : ''}{#if wi === token.li}<mark
              >{word.display ?? word.w}</mark
            >{word.p ?? ''}{:else}{word.display ?? word.w}{word.p ?? ''}{/if}{/each}
      </p>
      {#if line.tr}
        <p class={translationText}>{line.tr}</p>
      {/if}
    {/if}
  </div>

  <div class={tagRow}>
    {#if entry.pos}
      <span class={tag}>{entry.pos}</span>
    {/if}
    <span class={`${tag} ${tagLemma}`}>lemma: {lemma}</span>
  </div>

  {#if entry.note}
    <p class={noteText}>{entry.note}</p>
  {/if}

  {#if entry.also?.length}
    <div class={alsoRow}>
      <span class={alsoLabel}>Also</span>
      <span>{entry.also.join(' · ')}</span>
    </div>
  {/if}

  <button
    type="button"
    class={saveButton}
    data-saved={saved}
    aria-pressed={saved}
    onclick={onToggleSave}
  >
    <Bookmark strokeWidth={1.9} />
    <span>{saved ? 'Saved to words' : 'Save word'}</span>
  </button>
</div>

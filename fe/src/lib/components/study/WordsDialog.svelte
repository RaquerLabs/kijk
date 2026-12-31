<script lang="ts">
  import { resolve } from '$app/paths';
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Modal } from '$lib/components';
  import type { SavedWord } from '$lib/lesson';

  let {
    savedWords,
    title = 'Word list',
    subtitle,
    showAllWordsLink = true,
    onClose,
    onRemoveSaved
  }: {
    savedWords: SavedWord[];
    title?: string;
    subtitle?: string;
    showAllWordsLink?: boolean;
    onClose: () => void;
    onRemoveSaved: (key: string) => void;
  } = $props();

  const wordCount = $derived(savedWords.length);
  const resolvedSubtitle = $derived(
    subtitle ??
      (wordCount === 0
        ? 'Words you save while watching this video appear here.'
        : `${wordCount} saved ${wordCount === 1 ? 'word' : 'words'} in this video`)
  );

  const wrapperClass = css({ display: 'contents' });
  const listClass = css({ display: 'flex', flexDirection: 'column', gap: '2px' });

  const emptyMessageClass = css({
    m: 0,
    p: '14px 4px 8px',
    fontSize: '13.5px',
    color: 'muted',
    lineHeight: 1.5
  });

  const rowClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    p: '8px 6px',
    rounded: '8px',
    _hover: {
      bg: 'paper'
    }
  });

  const wordInfoClass = css({ minW: 0 });

  const wordTextClass = css({
    fontFamily: 'serif',
    fontSize: '19px',
    fontWeight: 500,
    mr: '7px'
  });

  const glossTextClass = css({
    fontSize: '13px',
    color: 'muted'
  });

  const allWordsLinkClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    mt: '12px',
    px: '10px',
    py: '7px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'paper',
    fontSize: '12.5px',
    fontWeight: 600,
    color: 'ink-2',
    textDecoration: 'none',
    transition: 'background 0.14s, color 0.14s, border-color 0.14s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.35)',
      color: 'accent-deep'
    }
  });
</script>

<div data-words-modal class={wrapperClass}>
  <Modal {title} subtitle={resolvedSubtitle} {onClose}>
    <div class={listClass}>
      {#if wordCount === 0}
        <p class={emptyMessageClass}>
          No saved words in this video yet. Click a word in the transcript and save it to build your
          list.
        </p>
      {:else}
        {#each savedWords as item (item.key)}
          <div class={rowClass}>
            <div class={wordInfoClass}>
              <b class={wordTextClass}>{item.word}</b>
              <span class={glossTextClass}>{item.gloss}</span>
            </div>
            <Button
              variant="ghost"
              size="iconMd"
              centered
              fit
              aria-label={`Remove ${item.word}`}
              onclick={(event) => {
                event.stopPropagation();
                onRemoveSaved(item.key);
              }}
            >
              <X strokeWidth={2.3} />
            </Button>
          </div>
        {/each}
      {/if}
    </div>

    {#if showAllWordsLink}
      <a href={resolve('/words')} class={allWordsLinkClass}>View all saved words</a>
    {/if}
  </Modal>
</div>

<script lang="ts">
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Modal } from '$lib/components';
  import type { SavedWord } from '$lib/lesson';

  let {
    savedWords,
    onClose,
    onRemoveSaved
  }: {
    savedWords: SavedWord[];
    onClose: () => void;
    onRemoveSaved: (key: string) => void;
  } = $props();

  const wordCount = $derived(savedWords.length);
  const subtitle = $derived(
    wordCount === 0
      ? 'Words you save from a lesson appear here.'
      : `${wordCount} saved ${wordCount === 1 ? 'word' : 'words'}`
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
</script>

<div data-words-modal class={wrapperClass}>
  <Modal title="Word list" {subtitle} {onClose}>
    <div class={listClass}>
      {#if wordCount === 0}
        <p class={emptyMessageClass}>
          No saved words yet. Click a word in the transcript and save it to build your list.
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
  </Modal>
</div>

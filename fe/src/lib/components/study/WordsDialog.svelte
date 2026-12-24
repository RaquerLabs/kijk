<script lang="ts">
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import Modal from '$lib/components/Modal.svelte';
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

  const removeButton = css({
    flex: 'none',
    border: '0',
    bg: 'transparent',
    color: 'muted',
    p: '6px',
    rounded: '8px',
    display: 'flex',
    _hover: {
      color: 'accent-deep',
      bg: 'accent-soft'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });
</script>

<div data-words-modal class={css({ display: 'contents' })}>
  <Modal
    title="Word list"
    subtitle={savedWords.length === 0
      ? 'Words you save from a lesson appear here.'
      : `${savedWords.length} saved ${savedWords.length === 1 ? 'word' : 'words'}`}
    {onClose}
  >
    <div class={css({ display: 'flex', flexDirection: 'column', gap: '2px' })}>
      {#if savedWords.length === 0}
        <p
          class={css({
            m: 0,
            p: '14px 4px 8px',
            fontSize: '13.5px',
            color: 'muted',
            lineHeight: 1.5
          })}
        >
          No saved words yet. Click a word in the transcript and save it to build your list.
        </p>
      {:else}
        {#each savedWords as item (item.key)}
          <div
            class={css({
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
              p: '8px 6px',
              rounded: '10px',
              _hover: {
                bg: 'paper'
              }
            })}
          >
            <div class={css({ minW: 0 })}>
              <b
                class={css({
                  fontFamily: 'serif',
                  fontSize: '19px',
                  fontWeight: 500,
                  mr: '7px'
                })}
              >
                {item.word}
              </b>
              <span class={css({ fontSize: '13px', color: 'muted' })}>{item.gloss}</span>
            </div>
            <button
              type="button"
              class={removeButton}
              aria-label={`Remove ${item.word}`}
              onclick={(event) => {
                event.stopPropagation();
                onRemoveSaved(item.key);
              }}
            >
              <X strokeWidth={2.3} />
            </button>
          </div>
        {/each}
      {/if}
    </div>
  </Modal>
</div>

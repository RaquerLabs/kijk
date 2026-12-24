<script lang="ts">
  import { ArrowLeft, Bookmark, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import type { SavedWord } from '$lib/lesson/sample';

  let {
    title,
    meta,
    savedWords,
    panelOpen,
    onNewVideo,
    onTogglePanel,
    onRemoveSaved
  }: {
    title: string;
    meta: string;
    savedWords: SavedWord[];
    panelOpen: boolean;
    onNewVideo: () => void;
    onTogglePanel: () => void;
    onRemoveSaved: (key: string) => void;
  } = $props();

  const ghostBtn = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'rgba(255, 252, 246, 0.72)',
    rounded: 'full',
    p: '9px 13px 9px 10px',
    fontSize: '13.5px',
    fontWeight: 600,
    color: 'ink-2',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
    _hover: {
      bg: 'card',
      borderColor: '#d6ccbb',
      color: 'ink'
    },
    '& svg': {
      w: '15px',
      h: '15px'
    },
    _mobile: {
      p: '8px 11px 8px 9px',
      fontSize: '12.5px',
      '& span': {
        display: 'none'
      }
    }
  });

  const wordsBtn = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    rounded: 'full',
    p: '7px 8px 7px 12px',
    fontSize: '13.5px',
    fontWeight: 600,
    color: 'ink',
    transition: 'border-color 0.15s, transform 0.15s',
    _hover: {
      borderColor: 'rgba(228, 87, 46, 0.45)',
      transform: 'translateY(-1px)'
    },
    '& > svg': {
      w: '15px',
      h: '15px',
      color: 'accent'
    },
    _mobile: {
      p: '7px 8px 7px 10px',
      fontSize: '12.5px'
    }
  });

  const removeBtn = css({
    flex: 'none',
    border: '0',
    bg: 'transparent',
    color: 'muted',
    p: '5px',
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

<header
  class={css({
    position: 'sticky',
    top: 0,
    zIndex: 40,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '14px',
    p: '13px 24px',
    minH: '68px',
    bg: 'rgba(243, 238, 228, 0.88)',
    backdropFilter: 'blur(14px)',
    _mobile: {
      p: '10px 12px',
      gap: '8px',
      minH: '60px'
    }
  })}
>
  <button type="button" class={ghostBtn} onclick={onNewVideo}>
    <ArrowLeft strokeWidth={2.1} />
    <span>New video</span>
  </button>

  <div
    class={css({
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      gap: '9px',
      minW: 0,
      flex: 1,
      _phone: {
        display: 'none'
      }
    })}
  >
    <span
      class={css({
        fontSize: '13.5px',
        fontWeight: 600,
        whiteSpace: 'nowrap',
        overflow: 'hidden',
        textOverflow: 'ellipsis',
        maxW: '420px',
        _compact: {
          maxW: '260px'
        }
      })}
    >
      {title}
    </span>
    <span
      class={css({
        flex: 'none',
        fontSize: '11px',
        fontWeight: 600,
        color: 'muted',
        bg: 'rgba(255, 252, 246, 0.7)',
        border: '1px solid',
        borderColor: 'line',
        p: '5px 9px',
        rounded: 'full',
        _compact: {
          display: 'none'
        }
      })}
    >
      {meta}
    </span>
  </div>

  <div class={css({ position: 'relative' })}>
    <button
      type="button"
      class={wordsBtn}
      aria-haspopup="true"
      aria-expanded={panelOpen}
      data-words-btn
      onclick={onTogglePanel}
    >
      <Bookmark strokeWidth={1.9} />
      <span
        class={css({
          _compact: {
            display: 'none'
          }
        })}
      >
        Saved words
      </span>
      <span
        class={css({
          display: 'none',
          _compact: {
            display: 'inline'
          }
        })}
      >
        Words
      </span>
      <span
        class={css({
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minW: '22px',
          h: '22px',
          px: '6px',
          rounded: 'full',
          bg: 'accent-soft',
          color: 'accent-deep',
          fontSize: '12px',
          fontWeight: 700
        })}
      >
        {savedWords.length}
      </span>
    </button>

    {#if panelOpen}
      <div
        class={css({
          position: 'absolute',
          right: 0,
          top: 'calc(100% + 9px)',
          w: '296px',
          bg: 'card',
          border: '1px solid',
          borderColor: 'line',
          rounded: '18px',
          boxShadow: 'lg',
          p: '14px',
          zIndex: 80,
          animationName: 'cardIn',
          animationDuration: '160ms',
          animationTimingFunction: 'ease-out',
          _motionReduce: {
            animationName: 'none'
          },
          _mobile: {
            w: 'min(290px, calc(100vw - 24px))'
          }
        })}
        data-words-panel
      >
        <p
          class={css({
            m: '0 0 8px',
            fontSize: '10.5px',
            fontWeight: 700,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: 'muted'
          })}
        >
          Saved words
        </p>
        <div
          class={css({
            display: 'flex',
            flexDirection: 'column',
            gap: '2px',
            maxH: '280px',
            overflowY: 'auto'
          })}
        >
          {#if savedWords.length === 0}
            <p class={css({ m: '4px 2px 2px', fontSize: '13px', color: 'muted', lineHeight: 1.5 })}>
              No saved words yet. Click a word in the transcript and save it here.
            </p>
          {:else}
            {#each savedWords as item (item.key)}
              <div
                class={css({
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '10px',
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
                      fontSize: '18px',
                      fontWeight: 500,
                      mr: '6px'
                    })}
                  >
                    {item.word}
                  </b>
                  <span class={css({ fontSize: '12.5px', color: 'muted' })}>{item.gloss}</span>
                </div>
                <button
                  type="button"
                  class={removeBtn}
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
      </div>
    {/if}
  </div>
</header>

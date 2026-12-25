<script lang="ts">
  import type { Snippet } from 'svelte';
  import { X } from '@lucide/svelte';
  import { css } from 'styled-system/css';

  let {
    title,
    subtitle,
    wide = false,
    onClose,
    children
  }: {
    title: string;
    subtitle?: string;
    wide?: boolean;
    onClose: () => void;
    children: Snippet;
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
      p: '12px'
    }
  });

  const dialog = $derived(
    css({
      w: wide ? 'min(640px, 100%)' : 'min(520px, 100%)',
      maxH: wide ? 'min(84vh, 720px)' : 'min(78vh, 640px)',
      display: 'flex',
      flexDirection: 'column',
      bg: 'card',
      border: '1px solid',
      borderColor: 'line',
      rounded: '8px',
      boxShadow: 'lg',
      overflow: 'hidden',
      _mobile: {
        rounded: '8px'
      }
    })
  );

  const header = css({
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    p: '20px 22px 16px',
    borderBottom: '1px solid',
    borderColor: 'line-2',
    _mobile: {
      p: '17px 18px 14px'
    }
  });

  const closeButton = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '30px',
    h: '30px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'paper',
    color: 'muted',
    transition: 'background 0.15s, color 0.15s, border-color 0.15s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.35)',
      color: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const body = css({
    p: '16px 22px 22px',
    overflowY: 'auto',
    scrollbarWidth: 'thin',
    scrollbarColor: 'token(colors.scrollbar) transparent',
    _mobile: {
      p: '14px 18px 18px'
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
  <div class={dialog} role="dialog" aria-modal="true" aria-label={title}>
    <header class={header}>
      <div>
        <h2
          class={css({
            m: subtitle ? '0 0 3px' : 0,
            fontFamily: 'serif',
            fontSize: '25px',
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1.1
          })}
        >
          {title}
        </h2>
        {#if subtitle}
          <p class={css({ m: 0, fontSize: '13px', color: 'muted' })}>{subtitle}</p>
        {/if}
      </div>
      <button type="button" class={closeButton} aria-label={`Close ${title}`} onclick={onClose}>
        <X strokeWidth={2.4} />
      </button>
    </header>

    <div class={body}>
      {@render children()}
    </div>
  </div>
</div>

<script lang="ts">
  import { page } from '$app/state';
  import { resolve } from '$app/paths';
  import { css } from 'styled-system/css';
  import Brand from './Brand.svelte';

  let { showNav = false }: { showNav?: boolean } = $props();

  const pathname = $derived(page.url.pathname);
  const isSpeak = $derived(pathname === resolve('/speak'));
  const isHome = $derived(pathname === resolve('/'));

  const navClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    p: '3px',
    rounded: '10px',
    bg: 'rgba(255, 252, 246, 0.75)',
    border: '1px solid',
    borderColor: 'line'
  });

  const navLinkBase = css({
    px: '12px',
    py: '5px',
    rounded: '7px',
    fontSize: '12.5px',
    fontWeight: 600,
    textDecoration: 'none',
    transition: 'background 0.14s, color 0.14s'
  });

  const navLinkIdle = css({
    color: 'ink-2',
    '&:hover': {
      color: 'accent-deep',
      bg: 'accent-soft'
    }
  });

  const navLinkActive = css({
    bg: 'accent',
    color: 'white',
    '&:hover': {
      bg: 'accent-deep',
      color: 'white'
    }
  });
</script>

<header
  class={css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '18px',
    width: 'full',
    p: '20px 32px',
    minH: '68px',
    _mobile: {
      p: '15px 16px',
      minH: '60px',
      gap: '12px'
    }
  })}
>
  <a
    href={resolve('/')}
    class={css({
      display: 'inline-flex',
      color: 'inherit',
      textDecoration: 'none',
      _hover: {
        opacity: 0.8
      }
    })}
  >
    <Brand />
  </a>

  {#if showNav}
    <nav class={navClass} aria-label="Main navigation">
      <a
        href={resolve('/')}
        class={`${navLinkBase} ${isHome ? navLinkActive : navLinkIdle}`}
        aria-current={isHome ? 'page' : undefined}
      >
        Watch
      </a>
      <a
        href={resolve('/speak')}
        class={`${navLinkBase} ${isSpeak ? navLinkActive : navLinkIdle}`}
        aria-current={isSpeak ? 'page' : undefined}
      >
        Speak
      </a>
    </nav>
  {/if}
</header>

<script lang="ts">
  import { goto } from '$app/navigation';
  import { resolve } from '$app/paths';
  import { page } from '$app/state';
  import { css } from 'styled-system/css';
  import { preferredLanguage } from '$lib/language.svelte';
  import type { LanguageCode } from '$lib/languages';
  import Brand from './Brand.svelte';
  import LanguagePicker from './LanguagePicker.svelte';

  let { showNav = false }: { showNav?: boolean } = $props();

  const pathname = $derived(page.url.pathname);
  const isSpeak = $derived(pathname === resolve('/speak'));
  const isWords = $derived(pathname === resolve('/words'));
  const isHome = $derived(pathname === resolve('/'));
  const speakEnabled = $derived(preferredLanguage.current === 'zh');

  function handleLanguageChange(code: LanguageCode) {
    preferredLanguage.set(code);
    if (isSpeak && code !== 'zh') {
      void goto(resolve('/'));
    }
  }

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

  const navLinkDisabled = css({
    border: 'none',
    bg: 'transparent',
    color: 'muted',
    opacity: 0.5,
    cursor: 'not-allowed'
  });
</script>

<header
  class={css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '14px',
    width: 'full',
    p: '20px 32px',
    minH: '68px',
    _mobile: {
      p: '15px 16px',
      minH: '60px',
      gap: '10px'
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
        href={resolve('/words')}
        class={`${navLinkBase} ${isWords ? navLinkActive : navLinkIdle}`}
        aria-current={isWords ? 'page' : undefined}
      >
        Words
      </a>
      {#if speakEnabled}
        <a
          href={resolve('/speak')}
          class={`${navLinkBase} ${isSpeak ? navLinkActive : navLinkIdle}`}
          aria-current={isSpeak ? 'page' : undefined}
        >
          Speak
        </a>
      {:else}
        <button
          type="button"
          class={`${navLinkBase} ${navLinkDisabled}`}
          disabled
          aria-disabled="true"
          title="Speak is currently available for Chinese only"
        >
          Speak
        </button>
      {/if}
    </nav>

    <LanguagePicker value={preferredLanguage.current} onChange={handleLanguageChange} />
  {/if}
</header>

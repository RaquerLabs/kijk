<script lang="ts">
  import { onDestroy } from 'svelte';
  import { ArrowRight, History } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { createStartForm } from '$lib/home/start-form.svelte';

  let {
    onStart,
    onOpenCached
  }: {
    onStart: (videoId: string) => void;
    onOpenCached: () => void;
  } = $props();

  let inputEl = $state<HTMLInputElement>();
  const form = createStartForm((videoId) => onStart(videoId), {
    focusInput: () => inputEl?.focus()
  });
  onDestroy(form.destroy);

  const inputClass = css({
    flex: '1',
    minW: '0',
    border: '0',
    bg: 'transparent',
    p: '13px 2px',
    fontSize: '16px',
    color: 'ink',
    outline: 'none',
    _focusVisible: {
      outline: 'none'
    },
    '&::placeholder': {
      color: 'placeholder'
    },
    _mobile: {
      p: '12px 1px',
      fontSize: '15px'
    }
  });

  const startBtn = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    border: '0',
    rounded: '16px',
    bg: 'accent',
    color: 'white',
    fontWeight: 700,
    fontSize: '15.5px',
    p: '14px 18px 14px 22px',
    boxShadow: 'accent',
    transition: 'transform 0.15s, background 0.15s, box-shadow 0.15s',
    _hover: {
      bg: 'accent-deep',
      transform: 'translateY(-1px)',
      boxShadow: 'accent-hover'
    },
    '& svg': {
      w: '17px',
      h: '17px'
    },
    _mobile: {
      p: '12px 14px 12px 16px',
      fontSize: '14.5px',
      rounded: '14px'
    },
    _narrow: {
      p: '12px 12px 12px 14px',
      gap: '4px',
      '& svg': {
        display: 'none'
      }
    }
  });
</script>

<form
  class={css({
    maxW: '720px',
    mx: 'auto',
    display: 'flex',
    alignItems: 'center',
    gap: '10px',
    p: '9px 10px 9px 18px',
    bg: 'card',
    border: '1px solid',
    borderColor: 'line',
    rounded: '24px',
    boxShadow: 'lg',
    transition: 'border-color 0.2s, box-shadow 0.2s',
    _focusWithin: {
      borderColor: 'rgba(228, 87, 46, 0.65)',
      boxShadow: 'focus'
    },
    '&[data-shaking="true"]': {
      animationName: 'shake',
      animationDuration: '360ms',
      animationTimingFunction: 'ease',
      _motionReduce: {
        animationName: 'none'
      }
    },
    _mobile: {
      p: '8px 8px 8px 14px',
      gap: '7px',
      rounded: '21px'
    }
  })}
  data-shaking={form.shaking}
  novalidate
  onsubmit={form.handleSubmit}
>
  <span
    class={css({
      flex: 'none',
      display: 'flex',
      w: '26px',
      h: '26px',
      _mobile: {
        w: '23px',
        h: '23px'
      }
    })}
    aria-hidden="true"
  >
    <svg viewBox="0 0 24 24" class={css({ display: 'block', w: '100%', h: '100%' })}>
      <rect x="2" y="5" width="20" height="14" rx="4.5" class={css({ fill: 'youtube-red' })} />
      <path d="M10 9.2l6 2.8-6 2.8z" class={css({ fill: 'white' })} />
    </svg>
  </span>

  <input
    bind:this={inputEl}
    bind:value={form.url}
    type="text"
    inputmode="url"
    autocomplete="off"
    spellcheck="false"
    placeholder="Paste a YouTube link"
    aria-label="YouTube link"
    class={inputClass}
    oninput={() => form.clearHint()}
  />

  <button type="submit" class={startBtn}>
    Start
    <ArrowRight strokeWidth={2.3} />
  </button>
</form>

<p
  class={css({
    minH: '21px',
    m: '10px 0 0',
    fontSize: '13.5px',
    fontWeight: 600,
    color: 'accent-deep'
  })}
  role="status"
>
  {form.hint}
</p>

<div
  class={css({
    mt: '2px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '10px',
    flexWrap: 'wrap',
    fontSize: '14px',
    color: 'muted'
  })}
>
  <span>Already prepared a lesson?</span>
  <button
    type="button"
    class={css({
      display: 'inline-flex',
      alignItems: 'center',
      gap: '8px',
      p: '6px 13px 6px 7px',
      rounded: 'full',
      border: '1px solid',
      borderColor: 'line',
      bg: 'rgba(255, 252, 246, 0.7)',
      fontSize: '13.5px',
      fontWeight: 600,
      color: 'ink',
      transition: 'border-color 0.15s, background 0.15s, transform 0.15s',
      _hover: {
        borderColor: 'rgba(228, 87, 46, 0.5)',
        bg: 'card',
        transform: 'translateY(-1px)'
      }
    })}
    onclick={onOpenCached}
  >
    <span
      class={css({
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        w: '22px',
        h: '22px',
        rounded: 'full',
        bg: 'ink',
        color: 'white',
        '& svg': {
          w: '11px',
          h: '11px'
        }
      })}
    >
      <History strokeWidth={2.2} />
    </span>
    Cached videos
  </button>
</div>

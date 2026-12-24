<script lang="ts">
  import type { Snippet } from 'svelte';
  import { css } from 'styled-system/css';

  let {
    title = '',
    ariaLabel,
    titleAlign = 'start',
    fillsHeight = false,
    children
  }: {
    title?: string;
    ariaLabel?: string;
    titleAlign?: 'start' | 'center';
    fillsHeight?: boolean;
    children: Snippet;
  } = $props();

  const card = $derived(
    css({
      position: 'relative',
      flex: fillsHeight ? '1' : 'none',
      minH: fillsHeight ? '190px' : undefined,
      minW: 0,
      m: 0,
      p: 0,
      display: 'flex',
      flexDirection: 'column',
      bg: 'card',
      border: '1px solid',
      borderColor: 'line',
      rounded: '24px',
      boxShadow: 'panel',
      _mobile: {
        rounded: '20px'
      }
    })
  );

  const legend = $derived(
    css({
      maxW: 'calc(100% - 20px)',
      p: '0 10px',
      ml: titleAlign === 'center' ? 'auto' : '10px',
      mr: titleAlign === 'center' ? 'auto' : undefined,
      textAlign: titleAlign === 'center' ? 'center' : undefined,
      bg: 'card',
      rounded: '6px',
      fontFamily: 'serif',
      fontSize: '20px',
      fontWeight: 500,
      lineHeight: 1,
      letterSpacing: '-0.02em',
      color: 'ink',
      whiteSpace: 'nowrap',
      overflow: 'hidden',
      textOverflow: 'ellipsis'
    })
  );
</script>

<fieldset class={card} aria-label={ariaLabel}>
  {#if title}
    <legend class={legend}>{title}</legend>
  {/if}
  {@render children()}
</fieldset>

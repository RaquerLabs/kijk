<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { css } from 'styled-system/css';

  let {
    active,
    centered = false,
    badge,
    icon,
    children,
    ...rest
  }: HTMLButtonAttributes & {
    active?: boolean;
    centered?: boolean;
    badge?: number | string;
    icon?: Snippet;
    children?: Snippet;
  } = $props();

  const buttonClass = $derived(
    css({
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: centered ? 'center' : 'flex-start',
      gap: '6px',
      w: '100%',
      h: '38px',
      px: '6px',
      border: '1px solid',
      borderColor: 'line',
      bg: 'card',
      rounded: '12px',
      fontSize: '12px',
      fontWeight: 600,
      color: 'ink-2',
      whiteSpace: 'nowrap',
      transition: 'background 0.15s, border-color 0.15s, color 0.15s, transform 0.15s',
      _hover: {
        bg: 'accent-soft',
        borderColor: 'rgba(228, 87, 46, 0.4)',
        color: 'accent-deep',
        transform: 'translateY(-1px)'
      },
      '&[aria-expanded="true"], &[aria-pressed="true"]': {
        bg: 'accent-soft',
        borderColor: 'rgba(228, 87, 46, 0.4)',
        color: 'accent-deep'
      },
      '& svg': {
        flex: 'none',
        w: '15px',
        h: '15px'
      },
      _mobile: {
        justifyContent: 'center',
        gap: '4px',
        w: 'auto',
        h: '34px',
        px: '4px',
        fontSize: '11px',
        rounded: '10px'
      }
    })
  );

  const panelLabel = css({
    _mobile: {
      display: 'none'
    }
  });

  const badgeStyle = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minW: '18px',
    h: '18px',
    px: '5px',
    rounded: 'full',
    bg: 'accent-soft',
    color: 'accent-deep',
    fontSize: '10.5px',
    fontWeight: 700
  });
</script>

<button type="button" {...rest} aria-pressed={active} class={buttonClass}>
  {#if icon}
    {@render icon()}
  {:else if badge !== undefined}
    <span class={badgeStyle}>{badge}</span>
  {/if}
  {#if children}
    <span class={icon ? panelLabel : undefined}>{@render children()}</span>
  {/if}
  {#if icon && badge !== undefined}
    <span class={badgeStyle}>{badge}</span>
  {/if}
</button>

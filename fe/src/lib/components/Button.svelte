<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { css, cx } from 'styled-system/css';

  type ButtonVariant = 'default' | 'dashed' | 'ghost' | 'plain';
  type ButtonSize = 'md' | 'sm' | 'iconMd' | 'icon';

  let {
    active,
    centered = false,
    fit = false,
    variant = 'default',
    size = 'md',
    badge,
    icon,
    children,
    class: extraClass = '',
    ...rest
  }: HTMLButtonAttributes & {
    active?: boolean;
    centered?: boolean;
    fit?: boolean;
    variant?: ButtonVariant;
    size?: ButtonSize;
    badge?: number | string;
    icon?: Snippet;
    children?: Snippet;
    class?: string;
  } = $props();

  const isIconSize = $derived(size === 'icon' || size === 'iconMd');

  const baseClass = $derived(
    css({
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: centered ? 'center' : 'flex-start',
      textAlign: centered ? 'center' : 'left',
      flex: fit || isIconSize ? 'none' : undefined,
      w: isIconSize ? undefined : fit ? 'auto' : '100%',
      rounded: '8px',
      fontSize: '12px',
      fontWeight: 600,
      whiteSpace: 'nowrap',
      cursor: 'pointer',
      transition: 'background 0.15s, border-color 0.15s, color 0.15s, transform 0.15s',
      _disabled: {
        opacity: 0.35,
        cursor: 'not-allowed',
        transform: 'none'
      },
      '& svg': {
        flex: 'none'
      }
    })
  );

  const variantClasses: Record<ButtonVariant, string> = {
    default: css({
      border: '1px solid',
      borderColor: 'line',
      bg: 'card',
      color: 'ink-2',
      '&:hover:not(:disabled)': {
        bg: 'accent-soft',
        borderColor: 'rgba(228, 87, 46, 0.4)',
        color: 'accent-deep',
        transform: 'translateY(-1px)'
      },
      '&[aria-expanded="true"], &[aria-pressed="true"]': {
        bg: 'accent-soft',
        borderColor: 'rgba(228, 87, 46, 0.4)',
        color: 'accent-deep'
      }
    }),
    dashed: css({
      border: '1px dashed',
      borderColor: 'line',
      bg: 'transparent',
      color: 'muted',
      '&:hover:not(:disabled)': {
        borderStyle: 'solid',
        borderColor: 'rgba(228, 87, 46, 0.45)',
        bg: 'accent-soft',
        color: 'accent-deep'
      }
    }),
    ghost: css({
      border: '0',
      bg: 'transparent',
      color: 'muted',
      '&:hover:not(:disabled)': {
        bg: 'accent-soft',
        color: 'accent-deep'
      }
    }),
    plain: css({
      border: '0',
      bg: 'transparent',
      color: 'inherit'
    })
  };

  const sizeClasses: Record<ButtonSize, string> = {
    md: css({
      gap: '6px',
      h: '38px',
      px: '6px',
      '& svg': {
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
        rounded: '8px'
      }
    }),
    sm: css({
      gap: '7px',
      minW: '36px',
      h: '36px',
      px: '10px',
      '& svg': {
        w: '14px',
        h: '14px'
      }
    }),
    iconMd: css({
      w: '30px',
      h: '30px',
      p: 0,
      '& svg': {
        w: '14px',
        h: '14px'
      }
    }),
    icon: css({
      w: '18px',
      h: '18px',
      p: 0,
      '& svg': {
        w: '10px',
        h: '10px'
      }
    })
  };

  const buttonContent = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    lineHeight: 1
  });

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
    rounded: '8px',
    bg: 'accent-soft',
    color: 'accent-deep',
    fontSize: '10.5px',
    fontWeight: 700
  });
</script>

<button
  type="button"
  {...rest}
  aria-pressed={active}
  class={cx(baseClass, variantClasses[variant], sizeClasses[size], extraClass)}
>
  {#if icon}
    {@render icon()}
  {:else if badge !== undefined}
    <span class={badgeStyle}>{badge}</span>
  {/if}
  {#if children}
    <span class={cx(buttonContent, icon ? panelLabel : undefined)}>{@render children()}</span>
  {/if}
  {#if icon && badge !== undefined}
    <span class={badgeStyle}>{badge}</span>
  {/if}
</button>

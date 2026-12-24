<script lang="ts">
  import { resolve } from '$app/paths';
  import { css } from 'styled-system/css';
  import Brand from './Brand.svelte';
</script>

<header
  class={css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '14px',
    width: 'full',
    p: '20px 32px',
    minH: '68px',
    _mobile: {
      p: '15px 16px',
      minH: '60px'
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
</header>

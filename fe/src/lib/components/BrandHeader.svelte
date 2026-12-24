<script lang="ts">
  import { css } from 'styled-system/css';
  import Brand from './Brand.svelte';

  const protoTag = css({
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.11em',
    textTransform: 'uppercase',
    color: 'muted',
    border: '1px solid',
    borderColor: 'line',
    rounded: 'full',
    p: '7px 11px',
    bg: 'rgba(255, 252, 246, 0.55)'
  });
</script>

<header
  class={css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '14px',
    p: '20px 32px',
    minH: '68px',
    _mobile: {
      p: '15px 16px',
      minH: '60px'
    }
  })}
>
  <Brand />
  <span class={protoTag}>Design prototype</span>
</header>

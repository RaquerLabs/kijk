<script lang="ts">
  import { css } from 'styled-system/css';
</script>

<div
  class={css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '9px',
    fontFamily: 'serif',
    fontSize: '27px',
    fontWeight: 600,
    letterSpacing: '-0.025em',
    lineHeight: 1,
    userSelect: 'none',
    _mobile: {
      fontSize: '24px'
    }
  })}
>
  <span
    class={css({
      display: 'inline-flex',
      alignItems: 'center',
      justifyContent: 'center',
      w: '30px',
      h: '30px',
      pb: '4px',
      rounded: '9px',
      bg: 'accent',
      color: 'white',
      fontSize: '22px',
      fontStyle: 'italic',
      fontWeight: 700,
      boxShadow: 'mark',
      _mobile: {
        w: '27px',
        h: '27px',
        fontSize: '20px'
      }
    })}
  >
    k
  </span>
  <span>kijk</span>
</div>

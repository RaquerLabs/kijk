<script lang="ts">
  import { css } from 'styled-system/css';

  let { message }: { message: string } = $props();
</script>

{#if message}
  <div
    class={css({
      position: 'fixed',
      left: '50%',
      bottom: '24px',
      transform: 'translateX(-50%)',
      bg: 'ink',
      color: 'white',
      fontSize: '13px',
      fontWeight: 600,
      p: '10px 16px',
      rounded: 'full',
      boxShadow: 'toast',
      zIndex: 200,
      animationName: 'toastIn',
      animationDuration: '200ms',
      animationTimingFunction: 'ease',
      whiteSpace: 'nowrap',
      maxW: 'calc(100vw - 32px)',
      overflow: 'hidden',
      textOverflow: 'ellipsis',
      _motionReduce: {
        animationName: 'none'
      }
    })}
    role="status"
  >
    {message}
  </div>
{/if}

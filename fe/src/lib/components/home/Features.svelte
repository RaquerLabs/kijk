<script lang="ts">
  import { css } from 'styled-system/css';

  const features = [
    { num: '01', title: 'Follow along', body: 'Every word lights up as it’s spoken.' },
    { num: '02', title: 'Click to understand', body: 'Meaning, grammar and sound in one card.' },
    { num: '03', title: 'Save what sticks', body: 'Keep the words you want to remember.' }
  ];
</script>

<div
  class={css({
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: '24px',
    maxW: '900px',
    w: '100%',
    m: 'clamp(38px, 7vh, 72px) auto 0',
    pt: '26px',
    borderTop: '1px solid',
    borderColor: 'line',
    _mobile: {
      gridTemplateColumns: '1fr',
      gap: '14px',
      mt: '34px',
      pt: '20px'
    },
    _short: {
      display: 'none'
    }
  })}
>
  {#each features as feature (feature.num)}
    <div
      class={css({
        display: 'flex',
        alignItems: 'flex-start',
        gap: '11px',
        textAlign: 'left',
        _mobile: {
          px: '4px'
        }
      })}
    >
      <span
        class={css({
          fontFamily: 'mono',
          fontSize: '10.5px',
          letterSpacing: '0.06em',
          color: 'accent',
          pt: '3px'
        })}
      >
        {feature.num}
      </span>
      <div>
        <strong
          class={css({
            display: 'block',
            m: '0 0 4px',
            fontSize: '14.5px',
            letterSpacing: '-0.01em'
          })}
        >
          {feature.title}
        </strong>
        <p class={css({ m: '0', fontSize: '13px', lineHeight: '1.45', color: 'muted' })}>
          {feature.body}
        </p>
      </div>
    </div>
  {/each}
</div>

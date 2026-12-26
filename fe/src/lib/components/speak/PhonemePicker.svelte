<script lang="ts">
  import { css } from 'styled-system/css';
  import { MANDARIN_PHONEMES, PHONEME_GROUPS, type PhonemePreset } from '$lib/speak';

  let {
    selectedId,
    onSelect
  }: {
    selectedId: string;
    onSelect: (phoneme: PhonemePreset) => void;
  } = $props();

  const grouped = PHONEME_GROUPS.map((group) => ({
    group,
    items: MANDARIN_PHONEMES.filter((p) => p.group === group.id)
  }));

  const listClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    p: '14px 16px 16px'
  });

  const groupClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '7px'
  });

  const groupHeader = css({
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '10px',
    flexWrap: 'wrap'
  });

  const groupLabel = css({
    fontSize: '11.5px',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'ink-2'
  });

  const groupHint = css({
    fontSize: '11.5px',
    color: 'muted'
  });

  const gridClass = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '7px'
  });

  const tileBase = css({
    display: 'inline-flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    minW: '62px',
    px: '10px',
    py: '7px',
    rounded: '8px',
    border: '1px solid',
    cursor: 'pointer',
    transition: 'background 0.14s, border-color 0.14s, transform 0.14s, box-shadow 0.14s'
  });

  const tileIdle = css({
    borderColor: 'line',
    bg: 'card-lift',
    color: 'ink',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      transform: 'translateY(-1px)'
    }
  });

  const tileActive = css({
    bg: 'accent',
    borderColor: 'accent-deep',
    color: 'white',
    boxShadow: 'mark',
    '&:hover': {
      bg: 'accent-deep',
      borderColor: 'accent-deep',
      color: 'white'
    }
  });

  const pinyinClass = css({
    fontFamily: 'serif',
    fontSize: '18px',
    fontWeight: 600,
    lineHeight: 1.1
  });

  const ipaClass = css({
    fontFamily: 'mono',
    fontSize: '10.5px',
    opacity: 0.78,
    mt: '2px'
  });
</script>

<div class={listClass}>
  {#each grouped as { group, items } (group.id)}
    <div class={groupClass}>
      <div class={groupHeader}>
        <span class={groupLabel}>{group.label}</span>
        <span class={groupHint}>{group.hint}</span>
      </div>
      <div class={gridClass}>
        {#each items as phoneme (phoneme.id)}
          {@const active = phoneme.id === selectedId}
          <button
            type="button"
            class={`${tileBase} ${active ? tileActive : tileIdle}`}
            aria-pressed={active}
            onclick={() => onSelect(phoneme)}
          >
            <span class={pinyinClass}>{phoneme.pinyin}</span>
            <span class={ipaClass}>{phoneme.ipa}</span>
          </button>
        {/each}
      </div>
    </div>
  {/each}
</div>

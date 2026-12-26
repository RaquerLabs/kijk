<script lang="ts">
  import { RotateCcw, Volume2 } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button } from '$lib/components';
  import { findPhoneme, type PhonemeExample, type PhonemePreset } from '$lib/speak';
  import { speakLessonWord } from '$lib/study/speech';

  let {
    phoneme,
    isCustomized = false,
    onCompare,
    onReset
  }: {
    phoneme: PhonemePreset;
    isCustomized?: boolean;
    onCompare: (target: PhonemePreset) => void;
    onReset: () => void;
  } = $props();

  const compareTargets = $derived(phoneme.compareWith.map((id) => findPhoneme(id)));

  let speakingHanzi = $state<string | null>(null);
  let fallbackTimer: ReturnType<typeof setTimeout> | null = null;

  $effect(() => {
    return () => {
      if (fallbackTimer) clearTimeout(fallbackTimer);
    };
  });

  function playExample(example: PhonemeExample) {
    if (fallbackTimer) {
      clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }

    const started = speakLessonWord(example.hanzi, 'zh', {
      onEnd: () => {
        if (speakingHanzi === example.hanzi) speakingHanzi = null;
      }
    });

    if (started) {
      speakingHanzi = example.hanzi;
      fallbackTimer = setTimeout(() => {
        if (speakingHanzi === example.hanzi) speakingHanzi = null;
      }, 2200);
    }
  }

  const bodyClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    p: '14px 16px 16px'
  });

  const topRow = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '12px',
    flexWrap: 'wrap'
  });

  const titleGroup = css({
    display: 'flex',
    alignItems: 'baseline',
    gap: '10px',
    flexWrap: 'wrap'
  });

  const bigSymbol = css({
    fontFamily: 'serif',
    fontSize: '34px',
    fontWeight: 600,
    lineHeight: 1,
    color: 'accent'
  });

  const ipaTag = css({
    fontFamily: 'mono',
    fontSize: '13px',
    color: 'muted',
    px: '7px',
    py: '2px',
    rounded: '6px',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line'
  });

  const nameText = css({
    fontSize: '15px',
    fontWeight: 600,
    color: 'ink'
  });

  const customBadge = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  });

  const customPill = css({
    fontSize: '11px',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    px: '8px',
    py: '3px',
    rounded: '999px',
    bg: 'accent-soft',
    color: 'accent-deep'
  });

  const tipBox = css({
    m: 0,
    p: '12px 14px',
    rounded: '8px',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line-2',
    fontSize: '14px',
    lineHeight: 1.55,
    color: 'ink'
  });

  const airCueText = css({
    m: '6px 0 0',
    fontSize: '12.5px',
    color: 'teal',
    fontWeight: 600
  });

  const sectionLabel = css({
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'muted',
    mb: '6px'
  });

  const examplesRow = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px'
  });

  const exampleCardBase = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '9px',
    px: '11px',
    py: '7px',
    rounded: '8px',
    border: '1px solid',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'background 0.14s, border-color 0.14s, transform 0.14s'
  });

  const exampleCardIdle = css({
    bg: 'card-lift',
    borderColor: 'line',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      transform: 'translateY(-1px)'
    }
  });

  const exampleCardPlaying = css({
    bg: 'accent-soft',
    borderColor: 'accent'
  });

  const speakerIcon = css({
    w: '14px',
    h: '14px',
    color: 'muted',
    flex: 'none',
    ml: '2px'
  });

  const speakerIconActive = css({
    w: '14px',
    h: '14px',
    color: 'accent',
    flex: 'none',
    ml: '2px'
  });

  const hanziClass = css({
    fontSize: '20px',
    fontWeight: 600,
    color: 'ink',
    lineHeight: 1
  });

  const exampleMeta = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '1px'
  });

  const examplePinyin = css({
    fontSize: '13px',
    fontWeight: 600,
    color: 'accent-deep',
    lineHeight: 1.15
  });

  const exampleMeaning = css({
    fontSize: '11.5px',
    color: 'muted',
    lineHeight: 1.15
  });

  const compareRow = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  });

  const compareChip = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    px: '10px',
    py: '5px',
    rounded: '999px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'ink-2',
    fontSize: '12px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 0.14s, border-color 0.14s, color 0.14s',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    }
  });
</script>

<div class={bodyClass}>
  <div class={topRow}>
    <div class={titleGroup}>
      <span class={bigSymbol}>{phoneme.pinyin}</span>
      <span class={ipaTag}>{phoneme.ipa}</span>
      <span class={nameText}>{phoneme.name}</span>
    </div>

    {#if isCustomized}
      <div class={customBadge}>
        <span class={customPill}>Customized</span>
        <Button size="sm" fit onclick={onReset}>
          {#snippet icon()}
            <RotateCcw />
          {/snippet}
          Reset
        </Button>
      </div>
    {/if}
  </div>

  <div class={tipBox}>
    <p class={css({ m: 0 })}>{phoneme.tip}</p>
    <p class={airCueText}>{phoneme.airCue}</p>
  </div>

  <div>
    <div class={sectionLabel}>Example words · click to listen</div>
    <div class={examplesRow}>
      {#each phoneme.examples as ex (ex.hanzi)}
        {@const playing = speakingHanzi === ex.hanzi}
        <button
          type="button"
          class={`${exampleCardBase} ${playing ? exampleCardPlaying : exampleCardIdle}`}
          aria-label={`Play pronunciation for ${ex.hanzi} (${ex.pinyin}, ${ex.meaning})`}
          onclick={() => playExample(ex)}
        >
          <span class={hanziClass}>{ex.hanzi}</span>
          <div class={exampleMeta}>
            <span class={examplePinyin}>{ex.pinyin}</span>
            <span class={exampleMeaning}>{ex.meaning}</span>
          </div>
          <Volume2 class={playing ? speakerIconActive : speakerIcon} aria-hidden="true" />
        </button>
      {/each}
    </div>
  </div>

  {#if compareTargets.length > 0}
    <div>
      <div class={sectionLabel}>Compare mouth movement with</div>
      <div class={compareRow}>
        {#each compareTargets as target (target.id)}
          <button type="button" class={compareChip} onclick={() => onCompare(target)}>
            <span>{phoneme.pinyin} → <strong>{target.pinyin}</strong></span>
            <span class={css({ fontFamily: 'mono', fontSize: '11px', opacity: 0.72 })}>
              {target.ipa}
            </span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>

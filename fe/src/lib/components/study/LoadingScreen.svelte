<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Check } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader } from '$lib/components';
  import { fmtVideoLength, type Lesson } from '$lib/lesson';
  import { loadingSteps, createLoadingProgress } from '$lib/study/loading-progress.svelte';

  let {
    videoId,
    lesson,
    languageLabel,
    error,
    onDone,
    onRetry,
    onBack
  }: {
    videoId: string;
    lesson: Lesson | null;
    languageLabel: string;
    error: string | null;
    onDone: () => void;
    onRetry: () => void;
    onBack: () => void;
  } = $props();

  const progress = createLoadingProgress(() => {
    if (!error) onDone();
  });
  onMount(progress.start);
  onDestroy(progress.stop);

  const loadingStepItems = $derived(loadingSteps(languageLabel));

  function stepState(index: number): 'done' | 'active' | undefined {
    const allStepsDone = progress.completed >= loadingStepItems.length;
    const waitingForLesson = allStepsDone && !lesson;
    if (waitingForLesson && index === loadingStepItems.length - 1) return 'active';
    if (index < progress.completed) return 'done';
    if (index === progress.completed) return 'active';
    return undefined;
  }

  const loadingMain = css({
    flex: '1',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: '16px 24px 56px'
  });

  const loadCard = css({
    w: 'min(500px, 100%)',
    textAlign: 'center',
    bg: 'rgba(255, 252, 246, 0.78)',
    border: '1px solid',
    borderColor: 'line',
    rounded: '28px',
    p: '16px 16px 26px',
    boxShadow: 'lg',
    backdropFilter: 'blur(10px)'
  });

  const loadThumb = css({
    position: 'relative',
    aspectRatio: '16 / 8.4',
    rounded: '18px',
    overflow: 'hidden',
    bg: '#1d1d1d',
    mb: '22px'
  });

  const thumbImg = css({
    w: '100%',
    h: '100%',
    objectFit: 'cover',
    opacity: 0.72,
    filter: 'saturate(0.85)'
  });

  const thumbShade = css({
    position: 'absolute',
    inset: 0,
    background: 'linear-gradient(180deg, rgba(15, 15, 20, 0.02), rgba(15, 15, 20, 0.5))'
  });

  const durChip = css({
    position: 'absolute',
    right: '12px',
    bottom: '12px',
    bg: 'rgba(20, 20, 24, 0.78)',
    color: 'white',
    fontSize: '11.5px',
    fontWeight: 600,
    p: '4px 8px',
    rounded: '7px'
  });

  const spinner = css({
    position: 'absolute',
    left: '50%',
    top: '50%',
    w: '42px',
    h: '42px',
    ml: '-21px',
    mt: '-21px',
    rounded: 'full',
    border: '3px solid',
    borderColor: 'rgba(255, 255, 255, 0.35)',
    borderTopColor: 'white',
    animationName: 'spin',
    animationDuration: '1s',
    animationTimingFunction: 'linear',
    animationIterationCount: 'infinite'
  });

  const loadKicker = css({
    m: '0 0 8px',
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'accent-deep'
  });

  const loadTitle = css({
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: '26px',
    lineHeight: 1.14,
    letterSpacing: '-0.02em',
    m: '0 12px 6px'
  });

  const loadSub = css({
    m: '0 0 22px',
    fontSize: '13px',
    color: 'muted'
  });

  const steps = css({
    textAlign: 'left',
    borderTop: '1px solid',
    borderColor: 'line',
    m: '0 8px 4px'
  });

  const step = css({
    display: 'flex',
    alignItems: 'center',
    gap: '11px',
    p: '12px 2px',
    borderBottom: '1px solid',
    borderColor: 'line-2',
    fontSize: '14px',
    color: 'muted',
    transition: 'color 0.25s',
    '&[data-state="active"]': {
      color: 'ink',
      fontWeight: 600
    },
    '&[data-state="active"] [data-step-ico]': {
      borderColor: 'accent',
      borderTopColor: 'transparent',
      animationName: 'spin',
      animationDuration: '0.85s',
      animationTimingFunction: 'linear',
      animationIterationCount: 'infinite'
    },
    '&[data-state="active"] [data-step-ico] svg': {
      display: 'none'
    },
    '&[data-state="done"]': {
      color: 'ink-2'
    },
    '&[data-state="done"] [data-step-ico]': {
      bg: 'ink',
      borderColor: 'ink',
      color: 'white',
      animationName: 'none'
    }
  });

  const stepIco = css({
    w: '20px',
    h: '20px',
    flex: 'none',
    rounded: 'full',
    border: '1.5px solid',
    borderColor: 'line',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    color: 'transparent',
    transition: 'background 0.2s, border-color 0.2s, color 0.2s',
    '& svg': {
      w: '11px',
      h: '11px'
    }
  });

  const errorActions = css({
    display: 'flex',
    justifyContent: 'center',
    gap: '8px',
    flexWrap: 'wrap',
    m: '18px 8px 0'
  });

  const retryBtn = css({
    border: '0',
    bg: 'ink',
    color: 'white',
    rounded: 'full',
    fontWeight: 700,
    fontSize: '13.5px',
    p: '10px 16px',
    transition: 'background 0.15s, transform 0.15s',
    _hover: {
      bg: '#000',
      transform: 'translateY(-1px)'
    }
  });

  const backBtn = css({
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'ink-2',
    rounded: 'full',
    fontWeight: 600,
    fontSize: '13.5px',
    p: '10px 16px',
    transition: 'background 0.15s, color 0.15s',
    _hover: {
      bg: 'paper',
      color: 'ink'
    }
  });
</script>

<section
  class={css({
    position: 'relative',
    zIndex: 1,
    minH: '100vh',
    display: 'flex',
    flexDirection: 'column',
    animationName: 'screenIn',
    animationDuration: '280ms',
    animationTimingFunction: 'ease',
    animationFillMode: 'both',
    _motionReduce: {
      animationName: 'none'
    }
  })}
>
  <BrandHeader />

  <main class={loadingMain}>
    <div class={loadCard}>
      <div class={loadThumb}>
        <img class={thumbImg} src={`https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg`} alt="" />
        <div class={thumbShade}></div>
        {#if lesson}
          <span class={durChip}>{fmtVideoLength(lesson.duration)}</span>
        {/if}
        {#if !error}
          <span class={spinner} aria-hidden="true"></span>
        {/if}
      </div>

      {#if error}
        <p class={loadKicker}>Could not prepare this lesson</p>
        <h2 class={loadTitle}>{lesson?.title ?? 'Lesson unavailable'}</h2>
        <p class={loadSub} role="alert">{error}</p>

        <div class={errorActions}>
          <button type="button" class={retryBtn} onclick={onRetry}>Try again</button>
          <button type="button" class={backBtn} onclick={onBack}>New video</button>
        </div>
      {:else}
        <p class={loadKicker}>Preparing your lesson</p>
        <h2 class={loadTitle}>{lesson?.title ?? 'Fetching from YouTube'}</h2>
        <p class={loadSub}>
          {#if lesson}
            {lesson.channel} · {lesson.language}
          {:else}
            Checking {languageLabel} captions
          {/if}
        </p>

        <div class={steps} aria-live="polite">
          {#each loadingStepItems as label, index (label)}
            <div class={step} data-state={stepState(index)}>
              <span class={stepIco} data-step-ico>
                <Check strokeWidth={3} />
              </span>
              <span>{label}</span>
            </div>
          {/each}
        </div>
      {/if}
    </div>
  </main>
</section>

<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { Pause, Play, RotateCcw, SlidersHorizontal, Tag, Wind, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader, Button, Card } from '$lib/components';
  import { preferredLanguage } from '$lib/language.svelte';
  import {
    PhonemeCoachingCard,
    PhonemePicker,
    PoseControls,
    ThreeMouthDiagram,
    ToneTrainerCard
  } from '$lib/components/speak';
  import {
    AnimatedPose,
    buildWordAnimationPlan,
    DEFAULT_PHONEME_ID,
    findPhoneme,
    type ArticulationPose,
    type PhonemeExample,
    type PhonemePreset,
    type WordAnimationPlan
  } from '$lib/speak';
  import { speakLessonWord } from '$lib/study/speech';

  const initialPhoneme = findPhoneme(DEFAULT_PHONEME_ID);

  let selectedPhoneme = $state<PhonemePreset>(initialPhoneme);
  let targetPose = $state<ArticulationPose>({ ...initialPhoneme.pose });
  let isCustomized = $state(false);
  let showLabels = $state(true);
  let showAirflow = $state(true);
  let showControls = $state(true);
  const animatedPose = new AnimatedPose(initialPhoneme.pose);

  let activeWordPlan = $state<WordAnimationPlan | null>(null);
  let activeStepIndex = $state(-1);
  let wordTimeMs = $state(0);
  let isWordPlaying = $state(false);
  let livePitchLevel = $state<number | null>(null);

  function closeWordScrubber(returnToPose = true) {
    animatedPose.stopWord();
    activeWordPlan = null;
    activeStepIndex = -1;
    wordTimeMs = 0;
    isWordPlaying = false;
    if (returnToPose) {
      animatedPose.setTarget(targetPose, { durationMs: 280 });
    }
  }

  onMount(() => {
    if (preferredLanguage.current !== 'zh') {
      preferredLanguage.set('zh');
    }
  });

  onDestroy(() => {
    animatedPose.destroy();
  });

  function startWordPlayback(plan: WordAnimationPlan, startOffsetMs = 0, speakAudio = true) {
    activeWordPlan = plan;
    wordTimeMs = startOffsetMs;
    isWordPlaying = true;

    if (speakAudio && startOffsetMs === 0) {
      speakLessonWord(plan.hanzi, 'zh');
    }

    animatedPose.playWord(plan, {
      startOffsetMs,
      leadInMs: startOffsetMs === 0 ? 90 : 0,
      onFrame: (frame) => {
        wordTimeMs = frame.timeMs;
        activeStepIndex = frame.activeStepIndex;
      },
      onComplete: () => {
        isWordPlaying = false;
        wordTimeMs = plan.totalDurationMs;
        activeStepIndex = plan.keyframes.length - 1;
      }
    });
  }

  function playExampleWord(example: PhonemeExample) {
    const plan = buildWordAnimationPlan(example.hanzi, example.pinyin);
    if (plan.keyframes.length === 0) return;
    startWordPlayback(plan, 0, true);
  }

  function toggleWordPlayback() {
    if (!activeWordPlan) return;
    if (isWordPlaying) {
      animatedPose.stopWord();
      isWordPlaying = false;
      return;
    }
    const atEnd = wordTimeMs >= activeWordPlan.totalDurationMs - 8;
    startWordPlayback(activeWordPlan, atEnd ? 0 : wordTimeMs, atEnd);
  }

  function scrubWordTo(timeMs: number) {
    if (!activeWordPlan) return;
    isWordPlaying = false;
    const frame = animatedPose.scrubWord(activeWordPlan, timeMs);
    wordTimeMs = frame.timeMs;
    activeStepIndex = frame.activeStepIndex;
  }

  function selectPhoneme(phoneme: PhonemePreset) {
    closeWordScrubber(false);
    selectedPhoneme = phoneme;
    targetPose = { ...phoneme.pose };
    isCustomized = false;
    animatedPose.setTarget(targetPose);
  }

  function updatePose(patch: Partial<ArticulationPose>) {
    closeWordScrubber(false);
    targetPose = { ...targetPose, ...patch };
    isCustomized = true;
    animatedPose.setTarget(targetPose, { immediate: true });
  }

  function resetPose() {
    closeWordScrubber(false);
    targetPose = { ...selectedPhoneme.pose };
    isCustomized = false;
    animatedPose.setTarget(targetPose);
  }

  const pageClass = css({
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
  });

  const mainClass = css({
    flex: '1',
    w: 'min(1180px, 100%)',
    mx: 'auto',
    px: '24px',
    pb: '40px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    _mobile: {
      px: '14px',
      pb: '28px',
      gap: '14px'
    }
  });

  const headerBar = css({
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: '14px',
    flexWrap: 'wrap'
  });

  const titleClass = css({
    m: 0,
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: 'clamp(28px, 4vw, 38px)',
    lineHeight: 1.08,
    letterSpacing: '-0.03em',
    color: 'ink',
    '& em': {
      fontStyle: 'italic',
      color: 'accent'
    }
  });

  const subtitleClass = css({
    m: '4px 0 0',
    fontSize: '13.5px',
    color: 'muted'
  });

  const toolbarClass = css({
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    flexWrap: 'wrap'
  });

  const workspaceGrid = css({
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.35fr) minmax(300px, 0.95fr)',
    gap: '18px',
    alignItems: 'start',
    '@media (max-width: 960px)': {
      gridTemplateColumns: '1fr'
    }
  });

  const leftCol = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    minW: 0
  });

  const rightCol = css({
    position: 'sticky',
    top: '18px',
    display: 'flex',
    flexDirection: 'column',
    gap: '18px',
    minW: 0,
    '@media (max-width: 960px)': {
      position: 'static'
    }
  });

  const stageInner = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '10px',
    p: '14px 16px 16px'
  });

  const speakingBanner = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    mx: '16px',
    mt: '12px',
    px: '12px',
    py: '10px',
    rounded: '8px',
    bg: 'accent-soft',
    border: '1px solid rgba(228, 87, 46, 0.3)',
    fontSize: '12.5px',
    color: 'accent-deep'
  });

  const speakingTopRow = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px'
  });

  const speakingControls = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px'
  });

  const iconBtn = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '26px',
    h: '26px',
    rounded: '999px',
    border: '1px solid rgba(228, 87, 46, 0.38)',
    bg: 'rgba(255, 255, 255, 0.82)',
    color: 'accent-deep',
    cursor: 'pointer',
    transition: 'background 120ms ease, color 120ms ease, border-color 120ms ease',
    '&:hover': {
      bg: 'accent',
      color: '#FFFDF8',
      borderColor: 'accent'
    }
  });

  const closeBtn = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '24px',
    h: '24px',
    rounded: '999px',
    border: '1px solid transparent',
    bg: 'transparent',
    color: 'accent-deep',
    opacity: 0.72,
    cursor: 'pointer',
    transition: 'opacity 120ms ease, background 120ms ease',
    '&:hover': {
      opacity: 1,
      bg: 'rgba(228, 87, 46, 0.14)'
    }
  });

  const speakingWord = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    fontWeight: 700
  });

  const stepTrack = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    flexWrap: 'wrap'
  });

  const stepChip = css({
    px: '8px',
    py: '2px',
    rounded: '999px',
    fontSize: '11.5px',
    fontWeight: 700,
    fontFamily: 'mono',
    border: '1px solid',
    cursor: 'pointer',
    transition:
      'background 120ms ease, color 120ms ease, border-color 120ms ease, transform 120ms ease'
  });

  const stepChipIdle = css({
    bg: 'rgba(255, 255, 255, 0.78)',
    color: 'ink-2',
    borderColor: 'rgba(32, 36, 43, 0.14)',
    '&:hover': {
      borderColor: 'rgba(228, 87, 46, 0.45)',
      color: 'accent-deep'
    }
  });

  const stepChipActive = css({
    bg: 'accent',
    color: '#FFFDF8',
    borderColor: 'accent',
    transform: 'scale(1.06)'
  });

  const stepArrow = css({
    fontSize: '11px',
    opacity: 0.55
  });

  const scrubberRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '10px'
  });

  const scrubberRange = css({
    flex: '1',
    w: '100%',
    accentColor: 'token(colors.accent)',
    cursor: 'pointer'
  });

  const scrubberMeta = css({
    fontFamily: 'mono',
    fontSize: '11px',
    fontWeight: 600,
    color: 'accent-deep',
    opacity: 0.85,
    whiteSpace: 'nowrap'
  });
</script>

<svelte:head>
  <title>Speak — Mandarin Pronunciation Lab · Kijk</title>
  <meta
    name="description"
    content="Interactive Mandarin mouth and tongue diagram showing airflow, jaw opening, lip shape, and vocal cord cues for every sound."
  />
</svelte:head>

<section class={pageClass}>
  <BrandHeader showNav />

  <main class={mainClass}>
    <div class={headerBar}>
      <div>
        <h1 class={titleClass}>Mandarin <em>Pronunciation</em> Lab</h1>
        <p class={subtitleClass}>
          Pick a sound to see where your tongue, lips, jaw, and airflow go — or customize the shape
          yourself.
        </p>
      </div>

      <div class={toolbarClass}>
        <Button size="sm" fit active={showLabels} onclick={() => (showLabels = !showLabels)}>
          {#snippet icon()}
            <Tag />
          {/snippet}
          Labels
        </Button>
        <Button size="sm" fit active={showAirflow} onclick={() => (showAirflow = !showAirflow)}>
          {#snippet icon()}
            <Wind />
          {/snippet}
          Airflow
        </Button>
        <Button size="sm" fit active={showControls} onclick={() => (showControls = !showControls)}>
          {#snippet icon()}
            <SlidersHorizontal />
          {/snippet}
          Customize
        </Button>
      </div>
    </div>

    <div class={workspaceGrid}>
      <div class={leftCol}>
        <Card title="3D mouth & tongue position" ariaLabel="Interactive 3D mouth diagram">
          {#if activeWordPlan}
            {@const atEnd = wordTimeMs >= activeWordPlan.totalDurationMs - 8}
            <div class={speakingBanner} role="region" aria-label="Word animation scrubber">
              <div class={speakingTopRow}>
                <div class={speakingControls}>
                  <button
                    type="button"
                    class={iconBtn}
                    aria-label={isWordPlaying
                      ? 'Pause word animation'
                      : atEnd
                        ? 'Replay word animation'
                        : 'Play word animation'}
                    onclick={toggleWordPlayback}
                  >
                    {#if isWordPlaying}
                      <Pause class={css({ w: '13px', h: '13px' })} aria-hidden="true" />
                    {:else if atEnd}
                      <RotateCcw class={css({ w: '13px', h: '13px' })} aria-hidden="true" />
                    {:else}
                      <Play class={css({ w: '13px', h: '13px', ml: '1px' })} aria-hidden="true" />
                    {/if}
                  </button>
                  <span class={speakingWord}>
                    {activeWordPlan.hanzi} ({activeWordPlan.pinyin})
                  </span>
                </div>

                <div class={speakingControls}>
                  <div class={stepTrack}>
                    {#each activeWordPlan.keyframes as kf, idx (idx)}
                      {#if kf.label !== '·'}
                        {#if idx > 0 && activeWordPlan.keyframes[idx - 1].label !== '·'}
                          <span class={stepArrow} aria-hidden="true">→</span>
                        {/if}
                        <button
                          type="button"
                          class={`${stepChip} ${activeStepIndex === idx ? stepChipActive : stepChipIdle}`}
                          aria-pressed={activeStepIndex === idx}
                          onclick={() => scrubWordTo(activeWordPlan?.knotTimes[idx] ?? 0)}
                        >
                          {kf.label}
                        </button>
                      {/if}
                    {/each}
                  </div>
                  <button
                    type="button"
                    class={closeBtn}
                    aria-label="Close word scrubber"
                    onclick={() => closeWordScrubber(true)}
                  >
                    <X class={css({ w: '14px', h: '14px' })} aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div class={scrubberRow}>
                <input
                  type="range"
                  min="0"
                  max={Math.max(1, activeWordPlan.totalDurationMs)}
                  step="1"
                  value={Math.round(wordTimeMs)}
                  class={scrubberRange}
                  aria-label={`Scrub mouth animation for ${activeWordPlan.hanzi} (${activeWordPlan.pinyin})`}
                  oninput={(e) => scrubWordTo(Number(e.currentTarget.value))}
                />
                <span class={scrubberMeta}>
                  {Math.round((wordTimeMs / Math.max(1, activeWordPlan.totalDurationMs)) * 100)}%
                </span>
              </div>
            </div>
          {/if}
          <div class={stageInner}>
            <ThreeMouthDiagram
              pose={animatedPose.current}
              blend={animatedPose.blend}
              pitchLevel={livePitchLevel}
              {showLabels}
              {showAirflow}
            />
          </div>
        </Card>
        <Card title="How to say it" ariaLabel="Phoneme pronunciation coaching and examples">
          <PhonemeCoachingCard
            phoneme={selectedPhoneme}
            {isCustomized}
            speakingHanzi={activeWordPlan?.hanzi ?? null}
            onPlayExample={playExampleWord}
            onCompare={selectPhoneme}
            onReset={resetPose}
          />
        </Card>

        <Card title="Four Mandarin tones" ariaLabel="Interactive Mandarin four tones pitch trainer">
          <ToneTrainerCard
            onPlayWord={playExampleWord}
            onPitchChange={(level) => (livePitchLevel = level)}
          />
        </Card>

        {#if showControls}
          <Card title="Customize position" ariaLabel="Live mouth and tongue customization controls">
            <PoseControls
              pose={targetPose}
              {isCustomized}
              onChange={updatePose}
              onReset={resetPose}
            />
          </Card>
        {/if}
      </div>

      <div class={rightCol}>
        <Card title="Mandarin sounds" ariaLabel="Mandarin phoneme selector">
          <PhonemePicker selectedId={selectedPhoneme.id} onSelect={selectPhoneme} />
        </Card>
      </div>
    </div>
  </main>
</section>

<script lang="ts">
  import { Box, SlidersHorizontal, Tag, Wind } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader, Button, Card } from '$lib/components';
  import {
    FrontMouthDiagram,
    PhonemeCoachingCard,
    PhonemePicker,
    PoseControls,
    SideMouthDiagram,
    ThreeMouthDiagram
  } from '$lib/components/speak';
  import {
    AnimatedPose,
    DEFAULT_PHONEME_ID,
    findPhoneme,
    type ArticulationPose,
    type PhonemePreset
  } from '$lib/speak';

  const initialPhoneme = findPhoneme(DEFAULT_PHONEME_ID);

  let selectedPhoneme = $state<PhonemePreset>(initialPhoneme);
  let targetPose = $state<ArticulationPose>({ ...initialPhoneme.pose });
  let isCustomized = $state(false);
  let showLabels = $state(true);
  let showAirflow = $state(true);
  let showControls = $state(true);
  let show3D = $state(false);
  const animatedPose = new AnimatedPose(initialPhoneme.pose);

  function selectPhoneme(phoneme: PhonemePreset) {
    selectedPhoneme = phoneme;
    targetPose = { ...phoneme.pose };
    isCustomized = false;
    animatedPose.setTarget(targetPose);
  }

  function updatePose(patch: Partial<ArticulationPose>) {
    targetPose = { ...targetPose, ...patch };
    isCustomized = true;
    animatedPose.setTarget(targetPose, { immediate: true });
  }

  function resetPose() {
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
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1.65fr) minmax(175px, 0.85fr)',
    gap: '14px',
    p: '14px 16px 16px',
    alignItems: 'start',
    _mobile: {
      gridTemplateColumns: '1fr'
    }
  });

  const viewBlock = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    minW: 0
  });

  const viewHeading = css({
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    color: 'muted'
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
        <Button size="sm" fit active={show3D} onclick={() => (show3D = !show3D)}>
          {#snippet icon()}
            <Box />
          {/snippet}
          3D view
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
        <Card title="Mouth & tongue position" ariaLabel="Side and front mouth diagrams">
          <div class={stageInner}>
            <div class={viewBlock}>
              <span class={viewHeading}>{show3D ? '3D mouth' : 'Side cross-section'}</span>
              {#if show3D}
                <ThreeMouthDiagram pose={animatedPose.current} />
              {:else}
                <SideMouthDiagram
                  pose={animatedPose.current}
                  velumProgress={animatedPose.velumProgress}
                  {showLabels}
                  {showAirflow}
                  threeD={false}
                />
              {/if}
            </div>
            <div class={viewBlock}>
              <span class={viewHeading}>Front mirror view</span>
              <FrontMouthDiagram pose={animatedPose.current} {showAirflow} />
            </div>
          </div>
        </Card>
        <Card title="How to say it" ariaLabel="Phoneme pronunciation coaching and examples">
          <PhonemeCoachingCard
            phoneme={selectedPhoneme}
            {isCustomized}
            onCompare={selectPhoneme}
            onReset={resetPose}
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

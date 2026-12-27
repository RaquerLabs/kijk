<script lang="ts">
  import { onDestroy } from 'svelte';
  import { AudioWaveform, ListVideo, Volume2 } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button } from '$lib/components';
  import {
    buildToneSvgPath,
    findTone,
    MANDARIN_TONES,
    playTonePitchHum,
    sampleTonePitchLevel,
    stopTonePitchHum,
    TONE_MINIMAL_PAIRS,
    type PhonemeExample,
    type ToneMinimalPairItem,
    type ToneNumber
  } from '$lib/speak';

  let {
    onPlayWord,
    onPitchChange
  }: {
    onPlayWord?: (example: PhonemeExample) => void;
    onPitchChange?: (level: number | null) => void;
  } = $props();

  const PLOT_BOX = { left: 46, right: 392, top: 18, bottom: 130 };
  const MINI_BOX = { left: 4, right: 34, top: 4, bottom: 18 };

  let selectedPairId = $state(TONE_MINIMAL_PAIRS[0].id);
  let selectedTone = $state<ToneNumber>(1);
  let playheadU = $state(0);
  let isAnimating = $state(false);
  let isPlayingAll = $state(false);
  let isDraggingGraph = $state(false);

  let svgEl: SVGSVGElement | undefined;
  let raf = 0;
  let sequenceTimers: ReturnType<typeof setTimeout>[] = [];

  const activePairSet = $derived(
    TONE_MINIMAL_PAIRS.find((s) => s.id === selectedPairId) ?? TONE_MINIMAL_PAIRS[0]
  );
  const activeTone = $derived(findTone(selectedTone));
  const activeWord = $derived<ToneMinimalPairItem | undefined>(
    activePairSet.items.find((item) => item.tone === selectedTone)
  );

  const activeCurvePath = $derived(buildToneSvgPath(selectedTone, PLOT_BOX));
  const ghostCurves = $derived(
    MANDARIN_TONES.filter((t) => t.tone !== selectedTone && t.tone !== 5).map((t) => ({
      tone: t.tone,
      d: buildToneSvgPath(t.tone, PLOT_BOX)
    }))
  );

  const liveLevel = $derived(sampleTonePitchLevel(selectedTone, playheadU));
  const playheadX = $derived(PLOT_BOX.left + (PLOT_BOX.right - PLOT_BOX.left) * playheadU);
  const playheadY = $derived(
    PLOT_BOX.bottom - ((liveLevel - 1) / 4) * (PLOT_BOX.bottom - PLOT_BOX.top)
  );

  const pitchHeightTag = $derived.by(() => {
    if (liveLevel >= 4.2) return 'High';
    if (liveLevel >= 2.6) return 'Mid';
    return 'Low';
  });

  function stopAnimations() {
    if (raf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(raf);
    }
    raf = 0;
    for (const timer of sequenceTimers) {
      clearTimeout(timer);
    }
    sequenceTimers = [];
    isAnimating = false;
    isPlayingAll = false;
    stopTonePitchHum();
    onPitchChange?.(null);
  }

  onDestroy(stopAnimations);

  function animatePlayhead(tone: ToneNumber, onDone?: () => void) {
    if (raf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(raf);
      raf = 0;
    }

    const preset = findTone(tone);
    const start = performance.now();
    isAnimating = true;
    playheadU = 0;

    const step = (now: number) => {
      const u = Math.min(1, Math.max(0, (now - start) / preset.durationMs));
      playheadU = u;
      onPitchChange?.(sampleTonePitchLevel(tone, u));
      if (u < 1) {
        raf = requestAnimationFrame(step);
      } else {
        raf = 0;
        isAnimating = false;
        onPitchChange?.(null);
        onDone?.();
      }
    };

    if (typeof requestAnimationFrame === 'function') {
      raf = requestAnimationFrame(step);
    } else {
      playheadU = 1;
      isAnimating = false;
      onDone?.();
    }
  }

  function triggerTone(tone: ToneNumber, mode: 'word' | 'hum' | 'both' = 'word') {
    stopAnimations();
    selectedTone = tone;
    const item = activePairSet.items.find((it) => it.tone === tone);

    if (mode === 'hum' || mode === 'both') {
      playTonePitchHum(tone);
    }
    if ((mode === 'word' || mode === 'both') && item) {
      onPlayWord?.({ hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning });
    }
    animatePlayhead(tone);
  }

  function playAllFour() {
    stopAnimations();
    isPlayingAll = true;
    const tones: ToneNumber[] = [1, 2, 3, 4];

    let offsetMs = 0;
    tones.forEach((tone, idx) => {
      const preset = findTone(tone);
      const run = () => {
        selectedTone = tone;
        playTonePitchHum(tone);
        const item = activePairSet.items.find((it) => it.tone === tone);
        if (item) {
          onPlayWord?.({ hanzi: item.hanzi, pinyin: item.pinyin, meaning: item.meaning });
        }
        animatePlayhead(tone, () => {
          if (idx === tones.length - 1) {
            isPlayingAll = false;
          }
        });
      };

      if (offsetMs === 0) {
        run();
      } else {
        sequenceTimers.push(setTimeout(run, offsetMs));
      }
      offsetMs += preset.durationMs + 280;
    });
  }

  function selectPairSet(id: string) {
    stopAnimations();
    selectedPairId = id;
    const nextSet = TONE_MINIMAL_PAIRS.find((s) => s.id === id) ?? TONE_MINIMAL_PAIRS[0];
    if (!nextSet.items.some((it) => it.tone === selectedTone)) {
      selectedTone = 1;
    }
    playheadU = 0;
  }

  function scrubGraphAtClientX(clientX: number) {
    if (!svgEl) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0) return;
    const svgX = ((clientX - rect.left) / rect.width) * 420;
    const u = Math.min(1, Math.max(0, (svgX - PLOT_BOX.left) / (PLOT_BOX.right - PLOT_BOX.left)));
    playheadU = u;
    onPitchChange?.(sampleTonePitchLevel(selectedTone, u));
  }

  function handleGraphPointerDown(e: PointerEvent) {
    stopAnimations();
    isDraggingGraph = true;
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
    scrubGraphAtClientX(e.clientX);
  }

  function handleGraphPointerMove(e: PointerEvent) {
    if (!isDraggingGraph) return;
    scrubGraphAtClientX(e.clientX);
  }

  function handleGraphPointerUp() {
    if (!isDraggingGraph) return;
    isDraggingGraph = false;
    onPitchChange?.(null);
  }

  const bodyClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    p: '14px 16px 16px'
  });

  const topBar = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '8px'
  });

  const pairRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '5px',
    flexWrap: 'wrap'
  });

  const pairLabel = css({
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    color: 'muted',
    mr: '2px'
  });

  const pairChip = css({
    px: '8px',
    py: '3.5px',
    rounded: '999px',
    border: '1px solid',
    fontSize: '11.5px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 120ms ease, border-color 120ms ease, color 120ms ease'
  });

  const pairChipIdle = css({
    borderColor: 'line',
    bg: 'card-lift',
    color: 'ink-2',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    }
  });

  const pairChipActive = css({
    bg: 'accent-soft',
    borderColor: 'accent',
    color: 'accent-deep'
  });

  const actionsRow = css({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap'
  });

  const toneGrid = css({
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(106px, 1fr))',
    gap: '7px'
  });

  const toneTile = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    p: '8px 10px',
    rounded: '8px',
    border: '1px solid',
    textAlign: 'left',
    cursor: 'pointer',
    transition: 'background 140ms ease, border-color 140ms ease, transform 140ms ease'
  });

  const toneTileIdle = css({
    bg: 'card-lift',
    borderColor: 'line',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      transform: 'translateY(-1px)'
    }
  });

  const toneTileActive = css({
    bg: 'accent-soft',
    borderColor: 'accent',
    boxShadow: '0 0 0 1px rgba(228, 87, 46, 0.25)'
  });

  const toneTileTop = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '6px'
  });

  const toneNumTag = css({
    fontSize: '10.5px',
    fontWeight: 700,
    letterSpacing: '0.06em',
    textTransform: 'uppercase',
    color: 'muted'
  });

  const toneWordRow = css({
    display: 'flex',
    alignItems: 'baseline',
    gap: '6px'
  });

  const toneHanzi = css({
    fontSize: '19px',
    fontWeight: 600,
    color: 'ink',
    lineHeight: 1.1
  });

  const tonePinyin = css({
    fontSize: '13px',
    fontWeight: 700,
    color: 'accent-deep'
  });

  const toneMeaning = css({
    fontSize: '11px',
    color: 'muted',
    lineHeight: 1.2
  });

  const graphWrap = css({
    position: 'relative',
    w: '100%',
    rounded: '8px',
    bg: '#FBF7EE',
    border: '1px solid',
    borderColor: 'line-2',
    overflow: 'hidden'
  });

  const graphSvg = css({
    display: 'block',
    w: '100%',
    h: 'auto',
    touchAction: 'none',
    cursor: 'ew-resize'
  });

  const graphFooter = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    flexWrap: 'wrap',
    px: '12px',
    py: '6px',
    borderTop: '1px solid',
    borderColor: 'line-2',
    fontSize: '11.5px',
    color: 'muted'
  });

  const pitchPill = css({
    fontFamily: 'mono',
    fontWeight: 700,
    color: 'accent-deep'
  });

  const tipBox = css({
    p: '11px 13px',
    rounded: '8px',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line-2',
    fontSize: '13.5px',
    lineHeight: 1.5,
    color: 'ink'
  });

  const cueText = css({
    m: '5px 0 0',
    fontSize: '12px',
    fontWeight: 600,
    color: 'teal'
  });
</script>

<div class={bodyClass}>
  <div class={topBar}>
    <div class={pairRow} role="group" aria-label="Minimal pair syllables">
      <span class={pairLabel}>Syllable:</span>
      {#each TONE_MINIMAL_PAIRS as set (set.id)}
        <button
          type="button"
          class={`${pairChip} ${selectedPairId === set.id ? pairChipActive : pairChipIdle}`}
          aria-pressed={selectedPairId === set.id}
          onclick={() => selectPairSet(set.id)}
        >
          {set.label}
        </button>
      {/each}
    </div>

    <div class={actionsRow}>
      <Button size="sm" fit onclick={() => triggerTone(selectedTone, 'word')}>
        {#snippet icon()}
          <Volume2 />
        {/snippet}
        Speak
      </Button>
      <Button size="sm" fit onclick={() => triggerTone(selectedTone, 'hum')}>
        {#snippet icon()}
          <AudioWaveform />
        {/snippet}
        Pitch hum
      </Button>
      <Button size="sm" fit active={isPlayingAll} onclick={playAllFour}>
        {#snippet icon()}
          <ListVideo />
        {/snippet}
        Play 1–4
      </Button>
    </div>
  </div>

  <!-- Tone selector cards -->
  <div class={toneGrid}>
    {#each activePairSet.items as item (item.tone)}
      {@const preset = findTone(item.tone)}
      {@const active = selectedTone === item.tone}
      <button
        type="button"
        class={`${toneTile} ${active ? toneTileActive : toneTileIdle}`}
        aria-pressed={active}
        onclick={() => triggerTone(item.tone, 'both')}
      >
        <div class={toneTileTop}>
          <span class={toneNumTag}>{preset.shortLabel}</span>
          <svg viewBox="0 0 38 22" width="38" height="22" aria-hidden="true">
            <path
              d={buildToneSvgPath(item.tone, MINI_BOX, 16)}
              fill="none"
              stroke={active ? '#E4572E' : '#8D8577'}
              stroke-width={active ? '2.4' : '1.9'}
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </div>
        <div class={toneWordRow}>
          <span class={toneHanzi}>{item.hanzi}</span>
          <span class={tonePinyin}>{item.pinyin}</span>
        </div>
        <span class={toneMeaning}>{item.meaning}</span>
      </button>
    {/each}
  </div>

  <!-- 5-level Chao pitch contour graph -->
  <div class={graphWrap}>
    <svg
      bind:this={svgEl}
      viewBox="0 0 420 152"
      class={graphSvg}
      role="img"
      aria-label={`Mandarin ${activeTone.label} pitch contour graph — drag horizontally to trace pitch`}
      onpointerdown={handleGraphPointerDown}
      onpointermove={handleGraphPointerMove}
      onpointerup={handleGraphPointerUp}
      onpointercancel={handleGraphPointerUp}
    >
      <!-- 5-level voice range gridlines -->
      {#each [5, 4, 3, 2, 1] as level (level)}
        {@const y = PLOT_BOX.bottom - ((level - 1) / 4) * (PLOT_BOX.bottom - PLOT_BOX.top)}
        <line
          x1={PLOT_BOX.left}
          y1={y}
          x2={PLOT_BOX.right}
          y2={y}
          stroke={level === 3 ? '#D6CEBE' : '#EAE3D5'}
          stroke-width={level === 3 ? '1.2' : '1'}
          stroke-dasharray={level === 3 ? '4 4' : undefined}
        />
        <text
          x="10"
          y={y + 3.5}
          fill="#8A8275"
          font-size="9.5"
          font-weight="600"
          font-family="monospace"
        >
          {level === 5 ? '5 Hi' : level === 3 ? '3 Mid' : level === 1 ? '1 Lo' : String(level)}
        </text>
      {/each}

      <!-- Ghost comparison contours for the other 3 main tones -->
      {#each ghostCurves as ghost (ghost.tone)}
        <path
          d={ghost.d}
          fill="none"
          stroke="#CFC6B4"
          stroke-width="1.6"
          stroke-linecap="round"
          stroke-dasharray="4 4"
          opacity="0.72"
        />
      {/each}

      <!-- Active tone contour -->
      <path
        d={activeCurvePath}
        fill="none"
        stroke="#E4572E"
        stroke-width="3.6"
        stroke-linecap="round"
        stroke-linejoin="round"
      />

      <!-- Vertical playhead guide + live pitch dot -->
      <line
        x1={playheadX}
        y1={PLOT_BOX.top}
        x2={playheadX}
        y2={PLOT_BOX.bottom}
        stroke="rgba(228, 87, 46, 0.28)"
        stroke-width="1.4"
        stroke-dasharray="3 3"
      />
      {#if isAnimating || isDraggingGraph}
        <circle cx={playheadX} cy={playheadY} r="10.5" fill="rgba(228, 87, 46, 0.2)" />
      {/if}
      <circle
        cx={playheadX}
        cy={playheadY}
        r="5.5"
        fill="#E4572E"
        stroke="#FFFDF8"
        stroke-width="2"
      />

      <!-- Chao notation badge -->
      <text
        x={PLOT_BOX.right}
        y="144"
        text-anchor="end"
        fill="#8A8275"
        font-size="9.5"
        font-weight="700"
        font-family="monospace"
      >
        Chao {activeTone.chao} · {activeWord
          ? `${activeWord.hanzi} ${activeWord.pinyin}`
          : activeTone.mark}
      </text>
    </svg>

    <div class={graphFooter}>
      <span>Drag across the curve to trace pitch height</span>
      <span class={pitchPill}>
        Pitch {liveLevel.toFixed(1)}/5 ({pitchHeightTag})
      </span>
    </div>
  </div>

  <!-- Coaching note for active tone -->
  <div class={tipBox}>
    <strong>{activeTone.label}</strong> — {activeTone.tip}
    <p class={cueText}>{activeTone.englishCue}</p>
  </div>
</div>

<script lang="ts">
  import { RotateCcw } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button } from '$lib/components';
  import type { AirflowMode, ArticulationPose, LipClosure } from '$lib/speak';

  let {
    pose,
    isCustomized = false,
    onChange,
    onReset
  }: {
    pose: ArticulationPose;
    isCustomized?: boolean;
    onChange: (patch: Partial<ArticulationPose>) => void;
    onReset: () => void;
  } = $props();

  const lipClosures: { value: LipClosure; label: string }[] = [
    { value: 'open', label: 'Open' },
    { value: 'bilabial', label: 'Lips sealed' },
    { value: 'labiodental', label: 'Teeth on lip' }
  ];

  const airflowModes: { value: AirflowMode; label: string }[] = [
    { value: 'smooth', label: 'Smooth' },
    { value: 'turbulent', label: 'Friction' },
    { value: 'stop', label: 'Stop' },
    { value: 'aspirated', label: 'Strong puff' },
    { value: 'nasal', label: 'Nasal' },
    { value: 'lateral', label: 'Sides' }
  ];

  const wrapClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '14px',
    p: '14px 16px 16px'
  });

  const gridClass = css({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    gap: '12px 18px',
    _mobile: {
      gridTemplateColumns: '1fr'
    }
  });

  const controlClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '5px'
  });

  const labelRow = css({
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    fontSize: '12px',
    fontWeight: 600,
    color: 'ink'
  });

  const valueHint = css({
    fontFamily: 'mono',
    fontSize: '11px',
    color: 'muted'
  });

  const rangeClass = css({
    w: '100%',
    accentColor: 'token(colors.accent)',
    cursor: 'pointer'
  });

  const endsRow = css({
    display: 'flex',
    justifyContent: 'space-between',
    fontSize: '10.5px',
    color: 'muted'
  });

  const divider = css({
    h: '1px',
    bg: 'line-2',
    my: '2px'
  });

  const chipRow = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  });

  const chip = css({
    px: '9px',
    py: '5px',
    rounded: '7px',
    border: '1px solid',
    fontSize: '11.5px',
    fontWeight: 600,
    cursor: 'pointer',
    transition: 'background 0.14s, border-color 0.14s, color 0.14s'
  });

  const chipIdle = css({
    borderColor: 'line',
    bg: 'card-lift',
    color: 'ink-2',
    '&:hover': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    }
  });

  const chipActive = css({
    bg: 'accent-soft',
    borderColor: 'accent',
    color: 'accent-deep'
  });

  const chipActiveTeal = css({
    bg: 'teal-soft',
    borderColor: 'teal',
    color: 'teal'
  });

  const footerRow = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '10px',
    flexWrap: 'wrap',
    pt: '4px'
  });

  const footerHint = css({
    fontSize: '12px',
    color: 'muted',
    m: 0
  });

  function pct(n: number): string {
    return `${Math.round(n * 100)}%`;
  }
</script>

<div class={wrapClass}>
  <div class={gridClass}>
    <label class={controlClass}>
      <span class={labelRow}>
        <span>Jaw opening</span>
        <span class={valueHint}>{pct(pose.jawOpen)}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.02"
        value={pose.jawOpen}
        class={rangeClass}
        oninput={(e) => onChange({ jawOpen: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Closed</span>
        <span>Wide open</span>
      </span>
    </label>

    <label class={controlClass}>
      <span class={labelRow}>
        <span>Lip rounding</span>
        <span class={valueHint}>
          {pose.lipRounding > 0.1
            ? `Rounded ${pct(pose.lipRounding)}`
            : pose.lipRounding < -0.1
              ? `Spread ${pct(-pose.lipRounding)}`
              : 'Neutral'}
        </span>
      </span>
      <input
        type="range"
        min="-1"
        max="1"
        step="0.02"
        value={pose.lipRounding}
        class={rangeClass}
        oninput={(e) => onChange({ lipRounding: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Wide smile</span>
        <span>Neutral</span>
        <span>Tight O</span>
      </span>
    </label>

    <label class={controlClass}>
      <span class={labelRow}>
        <span>Tongue tip · front / curl back</span>
        <span class={valueHint}>{pct(pose.tongueTipX)}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.02"
        value={pose.tongueTipX}
        class={rangeClass}
        oninput={(e) => onChange({ tongueTipX: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Behind teeth</span>
        <span>Gum ridge</span>
        <span>Curled back</span>
      </span>
    </label>

    <label class={controlClass}>
      <span class={labelRow}>
        <span>Tongue tip · height</span>
        <span class={valueHint}>{pct(pose.tongueTipY)}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.02"
        value={pose.tongueTipY}
        class={rangeClass}
        oninput={(e) => onChange({ tongueTipY: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Resting low</span>
        <span>Touching roof</span>
      </span>
    </label>

    <label class={controlClass}>
      <span class={labelRow}>
        <span>Tongue body · front / back</span>
        <span class={valueHint}>{pct(pose.tongueBodyX)}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.02"
        value={pose.tongueBodyX}
        class={rangeClass}
        oninput={(e) => onChange({ tongueBodyX: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Front (hard palate)</span>
        <span>Back (soft palate)</span>
      </span>
    </label>

    <label class={controlClass}>
      <span class={labelRow}>
        <span>Tongue body · height</span>
        <span class={valueHint}>{pct(pose.tongueBodyY)}</span>
      </span>
      <input
        type="range"
        min="0"
        max="1"
        step="0.02"
        value={pose.tongueBodyY}
        class={rangeClass}
        oninput={(e) => onChange({ tongueBodyY: Number(e.currentTarget.value) })}
      />
      <span class={endsRow}>
        <span>Low / flat</span>
        <span>High arch</span>
      </span>
    </label>
  </div>

  <div class={divider}></div>

  <div class={gridClass}>
    <div class={controlClass}>
      <span class={labelRow}><span>Lip contact</span></span>
      <div class={chipRow}>
        {#each lipClosures as opt (opt.value)}
          <button
            type="button"
            class={`${chip} ${pose.lipClosure === opt.value ? chipActive : chipIdle}`}
            aria-pressed={pose.lipClosure === opt.value}
            onclick={() => onChange({ lipClosure: opt.value })}
          >
            {opt.label}
          </button>
        {/each}
      </div>
    </div>

    <div class={controlClass}>
      <span class={labelRow}><span>Nose valve & Voice</span></span>
      <div class={chipRow}>
        <button
          type="button"
          class={`${chip} ${pose.velumOpen ? chipActiveTeal : chipIdle}`}
          aria-pressed={pose.velumOpen}
          onclick={() => onChange({ velumOpen: !pose.velumOpen })}
        >
          Soft palate: {pose.velumOpen ? 'Open (nasal)' : 'Closed'}
        </button>
        <button
          type="button"
          class={`${chip} ${pose.voiced ? chipActive : chipIdle}`}
          aria-pressed={pose.voiced}
          onclick={() => onChange({ voiced: !pose.voiced })}
        >
          Vocal cords: {pose.voiced ? 'Vibrating' : 'Quiet'}
        </button>
      </div>
    </div>
  </div>

  <div class={controlClass}>
    <span class={labelRow}><span>Airflow pattern</span></span>
    <div class={chipRow}>
      {#each airflowModes as mode (mode.value)}
        <button
          type="button"
          class={`${chip} ${pose.airflow === mode.value ? chipActiveTeal : chipIdle}`}
          aria-pressed={pose.airflow === mode.value}
          onclick={() => onChange({ airflow: mode.value })}
        >
          {mode.label}
        </button>
      {/each}
    </div>
  </div>

  <div class={footerRow}>
    <p class={footerHint}>
      Drag any slider to explore how tongue, jaw, lips, and air shape the sound.
    </p>
    {#if isCustomized}
      <Button size="sm" fit onclick={onReset}>
        {#snippet icon()}
          <RotateCcw />
        {/snippet}
        Reset to preset
      </Button>
    {/if}
  </div>
</div>

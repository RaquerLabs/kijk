<script lang="ts">
  import { css } from 'styled-system/css';
  import { computeFrontView, type ArticulationPose } from '$lib/speak';

  let {
    pose,
    showAirflow = true
  }: {
    pose: ArticulationPose;
    showAirflow?: boolean;
  } = $props();

  const geo = $derived(computeFrontView(pose));

  const lipShapeLabel = $derived.by(() => {
    if (pose.lipClosure === 'bilabial') return 'Lips closed';
    if (pose.lipClosure === 'labiodental') return 'Teeth on lower lip';
    if (pose.lipRounding >= 0.65) return 'Tight rounded O';
    if (pose.lipRounding >= 0.22) return 'Slightly rounded';
    if (pose.lipRounding <= -0.5) return 'Wide smile';
    if (pose.lipRounding <= -0.2) return 'Slightly spread';
    return 'Relaxed / neutral';
  });

  const jawLabel = $derived.by(() => {
    if (pose.jawOpen >= 0.7) return 'Jaw wide open';
    if (pose.jawOpen >= 0.35) return 'Jaw mid-open';
    if (pose.jawOpen >= 0.14) return 'Jaw narrow';
    return 'Jaw closed';
  });

  const wrapClass = css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '10px',
    w: '100%'
  });

  const svgClass = css({
    w: '100%',
    maxW: '240px',
    h: 'auto',
    display: 'block',
    rounded: '8px',
    bg: '#FBF7EE',
    border: '1px solid',
    borderColor: 'line-2'
  });

  const metaClass = css({
    display: 'flex',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: '6px'
  });

  const tagClass = css({
    px: '9px',
    py: '3px',
    rounded: '999px',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'ink-2'
  });
</script>

<div class={wrapClass}>
  <svg
    viewBox="0 0 220 200"
    class={svgClass}
    role="img"
    aria-label="Front view of mouth showing lip shape, rounding, teeth, and jaw openness"
  >
    <defs>
      <clipPath id="kijk-front-mouth-clip">
        {#if geo.innerOpeningPath}
          <path d={geo.innerOpeningPath} />
        {:else}
          <rect x="0" y="0" width="0" height="0" />
        {/if}
      </clipPath>
    </defs>

    <!-- Soft warm face background -->
    <rect x="0" y="0" width="220" height="200" fill="#FBF7EE" />
    <ellipse cx="110" cy="108" rx="86" ry="86" fill="#EFE8D8" stroke="#DDD3BE" stroke-width="1.5" />

    <!-- Subtle nose hint above mouth -->
    <path
      d="M 96 42 Q 110 50, 124 42"
      fill="none"
      stroke="#837C6F"
      stroke-width="2"
      stroke-linecap="round"
    />
    <path
      d="M 103 45 Q 100 40, 104 37 M 117 45 Q 120 40, 116 37"
      fill="none"
      stroke="#B2AA9B"
      stroke-width="1.5"
      stroke-linecap="round"
    />

    <!-- Subtle chin hint below mouth -->
    <path
      d="M 92 174 Q 110 182, 128 174"
      fill="none"
      stroke="#C6BEAE"
      stroke-width="1.6"
      stroke-linecap="round"
    />

    <!-- Outer Lips -->
    <path
      d={geo.outerLipPath}
      fill="#DC826E"
      stroke="#20242B"
      stroke-width="2.2"
      stroke-linejoin="round"
    />

    <!-- Closed seam (bilabial: m) -->
    {#if geo.lipSeamPath}
      <path
        d={geo.lipSeamPath}
        fill="none"
        stroke="#20242B"
        stroke-width="2.2"
        stroke-linecap="round"
      />
    {/if}

    <!-- Open mouth interior -->
    {#if geo.innerOpeningPath}
      <path d={geo.innerOpeningPath} fill="#462622" />

      <g clip-path="url(#kijk-front-mouth-clip)">
        {#if geo.tonguePath}
          <path d={geo.tonguePath} fill="#EB8267" stroke="#9F3A1E" stroke-width="1.8" />
        {/if}

        {#if geo.lowerTeethPath}
          <path d={geo.lowerTeethPath} fill="#FFFDF8" stroke="#20242B" stroke-width="1.5" />
        {/if}

        {#if geo.upperTeethPath && geo.lipClosure !== 'labiodental'}
          <path d={geo.upperTeethPath} fill="#FFFDF8" stroke="#20242B" stroke-width="1.5" />
        {/if}
      </g>

      <!-- Inner lip rim -->
      <path
        d={geo.innerOpeningPath}
        fill="none"
        stroke="#20242B"
        stroke-width="2"
        stroke-linejoin="round"
      />

      <!-- For labiodental (f), draw upper teeth resting OVER the lower lip -->
      {#if geo.lipClosure === 'labiodental' && geo.upperTeethPath}
        <path
          d={geo.upperTeethPath}
          fill="#FFFDF8"
          stroke="#20242B"
          stroke-width="1.8"
          stroke-linejoin="round"
        />
      {/if}
    {/if}

    <!-- Lateral side airflow cues (l) -->
    {#if showAirflow && geo.lateralArrowPaths.length > 0}
      {#each geo.lateralArrowPaths as arrow, i (i)}
        <path
          d={arrow}
          fill="none"
          stroke="#2E6B66"
          stroke-width="2.4"
          stroke-linecap="round"
          stroke-dasharray="4 3"
          class="front-air"
        />
      {/each}
    {/if}

    <!-- Aspirated puff lines (ch, q, c) -->
    {#if showAirflow && geo.burstPaths.length > 0}
      {#each geo.burstPaths as burst, i (i)}
        <path
          d={burst}
          fill="none"
          stroke="#E4572E"
          stroke-width="2.2"
          stroke-linecap="round"
          stroke-dasharray="5 4"
          class="front-air"
        />
      {/each}
    {/if}
  </svg>

  <div class={metaClass}>
    <span class={tagClass}>{lipShapeLabel}</span>
    <span class={tagClass}>{jawLabel}</span>
  </div>
</div>

<style>
  .front-air {
    animation: frontDash 0.65s linear infinite;
  }

  @keyframes frontDash {
    from {
      stroke-dashoffset: 18;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .front-air {
      animation: none;
    }
  }
</style>

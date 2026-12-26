<script lang="ts">
  import { css } from 'styled-system/css';
  import { computeSideView, type ArticulationPose } from '$lib/speak';

  let {
    pose,
    velumProgress,
    showLabels = true,
    showAirflow = true,
    threeD = false
  }: {
    pose: ArticulationPose;
    velumProgress?: number;
    showLabels?: boolean;
    showAirflow?: boolean;
    threeD?: boolean;
  } = $props();

  const geo = $derived(computeSideView(pose, velumProgress));
  const isNasalActive = $derived(geo.velumOpen || pose.airflow === 'nasal');

  const wrapClass = css({
    position: 'relative',
    w: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  });

  const svgClass = css({
    w: '100%',
    h: 'auto',
    display: 'block',
    rounded: '8px',
    bg: '#FBF7EE',
    border: '1px solid',
    borderColor: 'line-2',
    overflow: 'hidden',
    transition: 'transform 220ms ease, box-shadow 220ms ease'
  });

  const svg3dClass = css({
    transform: 'perspective(920px) rotateY(-11deg) rotateX(5deg)',
    boxShadow: '0 18px 34px rgba(32, 36, 43, 0.18)'
  });
  const legendRow = css({
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '8px',
    fontSize: '12px',
    color: 'ink-2'
  });

  const pillGroup = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '6px'
  });

  const pill = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    px: '9px',
    py: '4px',
    rounded: '999px',
    border: '1px solid',
    fontSize: '11.5px',
    fontWeight: 600
  });

  const pillIdle = css({
    borderColor: 'line',
    bg: 'paper',
    color: 'ink-2'
  });

  const pillActiveAccent = css({
    bg: 'accent-soft',
    borderColor: 'rgba(228, 87, 46, 0.35)',
    color: 'accent-deep'
  });

  const pillActiveTeal = css({
    bg: 'teal-soft',
    borderColor: 'rgba(46, 107, 102, 0.35)',
    color: 'teal'
  });

  const dotBase = css({
    w: '7px',
    h: '7px',
    rounded: '999px',
    flex: 'none'
  });

  const airflowLabel: Record<ArticulationPose['airflow'], string> = {
    smooth: 'Smooth oral air',
    turbulent: 'Narrow friction air',
    stop: 'Blocked · no puff',
    aspirated: 'Blocked + strong puff',
    nasal: 'Air through nose',
    lateral: 'Air around tongue sides'
  };
</script>

<div class={wrapClass}>
  <svg
    viewBox="0 0 436 340"
    class={threeD ? `${svgClass} ${svg3dClass}` : svgClass}
    role="img"
    aria-label="Side cross-section diagram showing tongue, jaw, soft palate, airflow, and vocal cords"
  >
    <defs>
      <marker
        id="kijk-air-arrow"
        viewBox="0 0 10 10"
        refX="7"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#2E6B66" />
      </marker>
      <marker
        id="kijk-puff-arrow"
        viewBox="0 0 10 10"
        refX="7"
        refY="5"
        markerWidth="5.5"
        markerHeight="5.5"
        orient="auto-start-reverse"
      >
        <path d="M 1 1.5 L 8.5 5 L 1 8.5 z" fill="#E4572E" />
      </marker>
      <radialGradient id="kijk-voice-glow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#E4572E" stop-opacity="0.34" />
        <stop offset="100%" stop-color="#E4572E" stop-opacity="0" />
      </radialGradient>
    </defs>

    <!-- Subtle background interior airway -->
    <rect x="0" y="0" width="436" height="340" fill="#FBF7EE" />

    <!-- Nasal cavity chamber -->
    <path
      d={geo.nasalCavityPath}
      fill={isNasalActive ? 'rgba(46, 107, 102, 0.17)' : 'rgba(46, 107, 102, 0.06)'}
      stroke="none"
    />

    <!-- Pharynx / throat tint -->
    <path
      d="M 254 150 L 310 144 L 310 330 L 252 330 Z"
      fill="rgba(46, 107, 102, 0.05)"
      stroke="none"
    />

    <!-- Upper head, nose, palate, posterior pharyngeal wall -->
    <path
      d={geo.headUpperPath}
      fill="#E7DFCE"
      stroke="#20242B"
      stroke-width="2.2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />

    <!-- Soft palate (velum) & uvula flap -->
    <path
      d={geo.velumPath}
      fill={isNasalActive ? '#DFD4BE' : '#E7DFCE'}
      stroke="#20242B"
      stroke-width="2.2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />

    <!-- Lower jaw & chin -->
    <path
      d={geo.lowerJawPath}
      fill="#E7DFCE"
      stroke="#20242B"
      stroke-width="2.2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />

    <!-- Epiglottis & front throat wall -->
    <path
      d="M 254 248 Q 268 232, 266 220 Q 258 220, 252 246 L 254 330"
      fill="#DDD3BE"
      stroke="#20242B"
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
    />

    <!-- Parametric Tongue -->
    <path
      d={geo.tonguePath}
      fill="#D9664A"
      stroke="#7F2A12"
      stroke-width="2.8"
      stroke-linejoin="round"
      stroke-linecap="round"
      opacity="0.96"
    />
    <!-- Tongue surface highlight -->
    <path
      d={geo.tonguePath}
      fill="none"
      stroke="rgba(255, 248, 240, 0.55)"
      stroke-width="1.6"
      stroke-linejoin="round"
      stroke-linecap="round"
    />
    <!-- Subtle tongue highlight curve -->
    <circle cx={geo.tongueTip.x} cy={geo.tongueTip.y + 4} r="2.6" fill="rgba(255,252,246,0.75)" />
    <!-- Upper & Lower Teeth -->
    <path
      d={geo.upperToothPath}
      fill="#FFFDF8"
      stroke="#20242B"
      stroke-width="2"
      stroke-linejoin="round"
    />
    <path
      d={geo.lowerToothPath}
      fill="#FFFDF8"
      stroke="#20242B"
      stroke-width="2"
      stroke-linejoin="round"
    />

    <!-- Vocal folds / Glottis at larynx -->
    <g class="vocal-folds">
      {#if geo.voiced}
        <circle cx="280" cy="296" r="24" fill="url(#kijk-voice-glow)" class="voice-pulse" />
      {/if}
      <!-- Larynx notch lines -->
      <path
        d="M 256 286 Q 280 293, 304 286"
        fill="none"
        stroke={geo.voiced ? '#E4572E' : '#4D4B45'}
        stroke-width={geo.voiced ? '2.6' : '2'}
        stroke-linecap="round"
      />
      <path
        d="M 256 304 Q 280 297, 304 304"
        fill="none"
        stroke={geo.voiced ? '#E4572E' : '#4D4B45'}
        stroke-width={geo.voiced ? '2.6' : '2'}
        stroke-linecap="round"
      />
      {#if geo.voiced}
        <!-- Vibration wave lines -->
        <path
          d="M 264 295 Q 270 290, 276 295 T 288 295 T 298 295"
          fill="none"
          stroke="#E4572E"
          stroke-width="2"
          stroke-linecap="round"
          class="voice-wave"
        />
      {/if}
    </g>

    <!-- Contact point glow when tongue/lips press against a landmark -->
    {#if geo.contactPoint}
      <circle
        cx={geo.contactPoint.x}
        cy={geo.contactPoint.y}
        r="7.5"
        fill="rgba(228, 87, 46, 0.22)"
        stroke="#E4572E"
        stroke-width="1.6"
        class="contact-ring"
      />
      <circle cx={geo.contactPoint.x} cy={geo.contactPoint.y} r="2.8" fill="#E4572E" />
    {/if}

    <!-- Animated Airflow Overlays -->
    {#if showAirflow}
      <g class="airflow-layer">
        {#if geo.nasalAirPath}
          <path
            d={geo.nasalAirPath}
            fill="none"
            stroke="#2E6B66"
            stroke-width="2.8"
            stroke-linecap="round"
            stroke-dasharray="7 6"
            marker-end="url(#kijk-air-arrow)"
            class="air-flow"
          />
        {/if}

        {#if geo.oralAirPath}
          <path
            d={geo.oralAirPath}
            fill="none"
            stroke="#2E6B66"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-dasharray="7 6"
            marker-end={geo.turbulencePath || geo.stopPoint ? undefined : 'url(#kijk-air-arrow)'}
            class="air-flow"
          />
        {/if}

        {#if geo.turbulencePath}
          <path
            d={geo.turbulencePath}
            fill="none"
            stroke="#2E6B66"
            stroke-width="2.8"
            stroke-linecap="round"
            marker-end="url(#kijk-air-arrow)"
            class="air-turbulence"
          />
        {/if}

        {#if geo.stopPoint}
          <!-- Small perpendicular block bar showing brief air stop -->
          <line
            x1={geo.stopPoint.x - 5}
            y1={geo.stopPoint.y - 6}
            x2={geo.stopPoint.x + 5}
            y2={geo.stopPoint.y + 6}
            stroke="#C94721"
            stroke-width="2.8"
            stroke-linecap="round"
          />
        {/if}

        {#if geo.burstPaths.length > 0}
          {#each geo.burstPaths as burst, i (i)}
            <path
              d={burst}
              fill="none"
              stroke="#E4572E"
              stroke-width="2.4"
              stroke-linecap="round"
              stroke-dasharray="6 5"
              marker-end="url(#kijk-puff-arrow)"
              class="air-puff"
            />
          {/each}
        {/if}

        {#if geo.lateralNotePoint}
          <text
            x={geo.lateralNotePoint.x - 2}
            y={geo.lateralNotePoint.y + 13}
            fill="#2E6B66"
            font-size="9.5"
            font-weight="700"
            text-anchor="middle"
          >
            sides
          </text>
        {/if}
      </g>
    {/if}

    <!-- Optional Plain-English Anatomical Labels -->
    {#if showLabels}
      <g class="anatomy-labels" fill="#5A554A" font-size="10.5" font-weight="600">
        <!-- Nasal cavity -->
        <text x="190" y="79" text-anchor="middle" fill={isNasalActive ? '#2E6B66' : '#6A6357'}>
          Nasal cavity
        </text>

        <!-- Hard palate / Roof -->
        <text x="200" y="106" text-anchor="middle">Roof of mouth</text>

        <!-- Gum ridge -->
        <line
          x1="142"
          y1="146"
          x2="46"
          y2="132"
          stroke="#9A9385"
          stroke-width="1"
          stroke-dasharray="2 2"
        />
        <text x="12" y="135">Gum ridge</text>

        <!-- Teeth -->
        <line
          x1="114"
          y1="166"
          x2="46"
          y2="176"
          stroke="#9A9385"
          stroke-width="1"
          stroke-dasharray="2 2"
        />
        <text x="12" y="179">Teeth</text>

        <!-- Soft palate (velum valve) -->
        <line
          x1="280"
          y1="136"
          x2="350"
          y2="122"
          stroke="#9A9385"
          stroke-width="1"
          stroke-dasharray="2 2"
        />
        <text x="354" y="120">Soft palate</text>
        <text x="354" y="132" font-size="9.5" fill={isNasalActive ? '#2E6B66' : '#837C6F'}>
          {isNasalActive ? '(open)' : '(closed)'}
        </text>

        <!-- Tongue -->
        <text
          x="192"
          y={Math.min(234, Math.max(204, (geo.tongueBody.y + 236) / 2))}
          text-anchor="middle"
          fill="#6F2613"
          font-size="11"
        >
          Tongue
        </text>

        <!-- Vocal cords -->
        <line
          x1="302"
          y1="296"
          x2="350"
          y2="296"
          stroke="#9A9385"
          stroke-width="1"
          stroke-dasharray="2 2"
        />
        <text x="354" y="294">Vocal cords</text>
        <text x="354" y="306" font-size="9.5" fill={geo.voiced ? '#C94721' : '#837C6F'}>
          {geo.voiced ? '(vibrating)' : '(quiet)'}
        </text>
      </g>
    {/if}
  </svg>

  <!-- Live status pills -->
  <div class={legendRow}>
    <div class={pillGroup}>
      <span class={`${pill} ${geo.voiced ? pillActiveAccent : pillIdle}`}>
        <span class={dotBase} style:background={geo.voiced ? '#E4572E' : '#9A9385'}></span>
        {geo.voiced ? 'Voice ON (throat vibrates)' : 'Voice OFF (breath only)'}
      </span>
      <span class={`${pill} ${isNasalActive ? pillActiveTeal : pillIdle}`}>
        <span class={dotBase} style:background={isNasalActive ? '#2E6B66' : '#9A9385'}></span>
        {isNasalActive ? 'Nose OPEN' : 'Nose CLOSED'}
      </span>
      <span class={`${pill} ${pose.airflow === 'aspirated' ? pillActiveAccent : pillActiveTeal}`}>
        <span
          class={dotBase}
          style:background={pose.airflow === 'aspirated' ? '#E4572E' : '#2E6B66'}
        ></span>
        {airflowLabel[pose.airflow]}
      </span>
    </div>
  </div>
</div>

<style>
  .air-flow {
    animation: flowDash 0.85s linear infinite;
  }

  .air-puff {
    animation: flowDash 0.55s linear infinite;
  }

  .air-turbulence {
    animation: jitter 0.45s ease-in-out infinite alternate;
  }

  .voice-pulse {
    animation: voicePulse 1.1s ease-in-out infinite;
    transform-origin: 280px 296px;
  }

  .voice-wave {
    animation: jitter 0.25s ease-in-out infinite alternate;
  }

  .contact-ring {
    animation: voicePulse 1.4s ease-in-out infinite;
  }

  @keyframes flowDash {
    from {
      stroke-dashoffset: 26;
    }
    to {
      stroke-dashoffset: 0;
    }
  }

  @keyframes voicePulse {
    0%,
    100% {
      opacity: 0.6;
    }
    50% {
      opacity: 1;
    }
  }

  @keyframes jitter {
    from {
      transform: translateY(-0.8px);
    }
    to {
      transform: translateY(0.8px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .air-flow,
    .air-puff,
    .air-turbulence,
    .voice-pulse,
    .voice-wave,
    .contact-ring {
      animation: none;
    }
  }
</style>

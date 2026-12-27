<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as THREE from 'three';
  import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
  import { css } from 'styled-system/css';
  import {
    CAMERA_PRESETS,
    Mouth3DRig,
    type ArticulationPose,
    type CameraPresetId,
    type PoseBlendChannels
  } from '$lib/speak';

  let {
    pose,
    blend,
    velumProgress,
    pitchLevel = null,
    showLabels = true,
    showAirflow = true
  }: {
    pose: ArticulationPose;
    blend?: PoseBlendChannels;
    velumProgress?: number;
    pitchLevel?: number | null;
    showLabels?: boolean;
    showAirflow?: boolean;
  } = $props();

  interface ProjectedLabel {
    id: string;
    text: string;
    subtext?: string;
    accent?: 'teal' | 'coral' | 'muted';
    x: number;
    y: number;
    visible: boolean;
  }

  let canvas: HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer | undefined;
  let scene: THREE.Scene | undefined;
  let camera: THREE.PerspectiveCamera | undefined;
  let controls: OrbitControls | undefined;
  let rig: Mouth3DRig | undefined;
  let raf = 0;

  let activePreset = $state<CameraPresetId>('threeQuarter');
  let cutaway = $state(true);
  let projectedLabels = $state<ProjectedLabel[]>([]);
  let cameraGoal: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

  const isNasalActive = $derived(pose.velumOpen || pose.airflow === 'nasal');

  const lipShapeLabel = $derived.by(() => {
    if (pose.lipClosure === 'bilabial') return 'Lips closed';
    if (pose.lipClosure === 'labiodental') return 'Teeth on lower lip';
    if (pose.lipRounding >= 0.65) return 'Tight rounded O';
    if (pose.lipRounding >= 0.22) return 'Slightly rounded';
    if (pose.lipRounding <= -0.5) return 'Wide smile';
    if (pose.lipRounding <= -0.2) return 'Slightly spread';
    return 'Relaxed lips';
  });

  const jawLabel = $derived.by(() => {
    if (pose.jawOpen >= 0.7) return 'Jaw wide open';
    if (pose.jawOpen >= 0.35) return 'Jaw mid-open';
    if (pose.jawOpen >= 0.14) return 'Jaw narrow';
    return 'Jaw closed';
  });

  const airflowLabel: Record<ArticulationPose['airflow'], string> = {
    smooth: 'Smooth oral air',
    turbulent: 'Narrow friction air',
    stop: 'Blocked · no puff',
    aspirated: 'Blocked + strong puff',
    nasal: 'Air through nose',
    lateral: 'Air around tongue sides'
  };

  const wrapClass = css({
    position: 'relative',
    w: '100%',
    display: 'flex',
    flexDirection: 'column',
    gap: '10px'
  });

  const stageClass = css({
    position: 'relative',
    w: '100%',
    aspectRatio: '16 / 10',
    minH: '340px',
    maxH: '440px',
    rounded: '8px',
    overflow: 'hidden',
    bg: '#FBF7EE',
    border: '1px solid',
    borderColor: 'line-2',
    cursor: 'grab',
    '&:active': {
      cursor: 'grabbing'
    }
  });

  const canvasClass = css({
    display: 'block',
    w: '100%',
    h: '100%'
  });

  const overlayBar = css({
    position: 'absolute',
    top: '8px',
    left: '8px',
    right: '8px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: '6px',
    pointerEvents: 'none',
    zIndex: 2
  });

  const chipGroup = css({
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flexWrap: 'wrap',
    pointerEvents: 'auto'
  });

  const viewChip = css({
    px: '8px',
    py: '3.5px',
    rounded: '999px',
    border: '1px solid',
    borderColor: 'rgba(32, 36, 43, 0.14)',
    bg: 'rgba(251, 247, 238, 0.86)',
    backdropFilter: 'blur(6px)',
    fontSize: '11px',
    fontWeight: 600,
    color: 'ink-2',
    cursor: 'pointer',
    transition: 'background 140ms ease, border-color 140ms ease, color 140ms ease',
    '&:hover': {
      bg: '#FBF7EE',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      color: 'accent-deep'
    }
  });

  const viewChipActive = css({
    bg: 'rgba(228, 87, 46, 0.14)',
    borderColor: 'rgba(228, 87, 46, 0.48)',
    color: 'accent-deep'
  });

  const dragHint = css({
    position: 'absolute',
    bottom: '8px',
    right: '10px',
    fontSize: '10.5px',
    fontWeight: 600,
    color: 'rgba(90, 85, 74, 0.78)',
    bg: 'rgba(251, 247, 238, 0.78)',
    px: '7px',
    py: '2px',
    rounded: '999px',
    pointerEvents: 'none',
    zIndex: 2
  });

  const labelLayer = css({
    position: 'absolute',
    inset: 0,
    pointerEvents: 'none',
    overflow: 'hidden',
    zIndex: 1
  });

  const floatLabel = css({
    position: 'absolute',
    transform: 'translate(-50%, -50%)',
    px: '6px',
    py: '2px',
    rounded: '5px',
    bg: 'rgba(251, 247, 238, 0.88)',
    border: '1px solid rgba(32, 36, 43, 0.12)',
    fontSize: '10px',
    fontWeight: 700,
    lineHeight: 1.2,
    whiteSpace: 'nowrap',
    color: '#4F4A40',
    boxShadow: '0 2px 6px rgba(32, 36, 43, 0.08)'
  });

  const floatLabelTeal = css({
    color: '#2E6B66',
    borderColor: 'rgba(46, 107, 102, 0.32)'
  });

  const floatLabelCoral = css({
    color: '#B53B19',
    borderColor: 'rgba(228, 87, 46, 0.34)'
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

  function selectCameraPreset(id: CameraPresetId) {
    activePreset = id;
    const preset = CAMERA_PRESETS[id];
    cameraGoal = {
      pos: new THREE.Vector3(preset.position.x, preset.position.y, preset.position.z),
      target: new THREE.Vector3(preset.target.x, preset.target.y, preset.target.z)
    };
    // Automatically show full lips/teeth when switching to Front view, and Cutaway for Side/3-4
    if (id === 'front') {
      cutaway = false;
      rig?.setCutaway(false);
    } else if (!cutaway) {
      cutaway = true;
      rig?.setCutaway(true);
    }
  }

  function toggleCutaway() {
    cutaway = !cutaway;
    rig?.setCutaway(cutaway);
  }

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#FBF7EE');

    camera = new THREE.PerspectiveCamera(36, 436 / 340, 0.1, 60);
    const initial = CAMERA_PRESETS.threeQuarter;
    camera.position.set(initial.position.x, initial.position.y, initial.position.z);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.enablePan = false;
    controls.minDistance = 3.2;
    controls.maxDistance = 8.6;
    controls.maxPolarAngle = Math.PI * 0.82;
    controls.minPolarAngle = Math.PI * 0.18;
    controls.target.set(initial.target.x, initial.target.y, initial.target.z);
    controls.addEventListener('start', () => {
      cameraGoal = null;
    });
    controls.update();

    // Warm studio lighting for organic anatomical shading
    const hemi = new THREE.HemisphereLight(0xfffdf7, 0xd4bea8, 0.92);
    scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfffaf0, 1.35);
    key.position.set(-4.2, 5.4, 5.2);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 18;
    key.shadow.camera.left = -3.5;
    key.shadow.camera.right = 3.5;
    key.shadow.camera.top = 3.5;
    key.shadow.camera.bottom = -3.5;
    key.shadow.bias = -0.0005;
    scene.add(key);

    const rim = new THREE.DirectionalLight(0xffe4d6, 0.58);
    rim.position.set(3.6, 2.2, 3.8);
    scene.add(rim);

    const underFill = new THREE.DirectionalLight(0xdfe8e6, 0.35);
    underFill.position.set(-2.5, -3.5, 2.5);
    scene.add(underFill);

    // Gentle interior mouth fill light so tongue, palate dome & velum stay crisp and legible
    const oralLight = new THREE.PointLight(0xfff4eb, 0.85, 5.5, 1.6);
    oralLight.position.set(-0.6, 0.25, 1.35);
    scene.add(oralLight);

    rig = new Mouth3DRig();
    rig.setCutaway(cutaway);
    scene.add(rig.root);

    resize();
  }

  function resize() {
    if (!renderer || !camera || !canvas) return;
    const w = canvas.clientWidth || 436;
    const h = canvas.clientHeight || 340;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function updateProjectedLabels() {
    if (!showLabels || !camera || !rig || !canvas) {
      if (projectedLabels.length > 0) projectedLabels = [];
      return;
    }
    const w = canvas.clientWidth || 436;
    const h = canvas.clientHeight || 340;
    const anchors = rig.getLabelAnchors(pose);
    const next: ProjectedLabel[] = [];
    const proj = new THREE.Vector3();

    for (const a of anchors) {
      // Skip nasal & vocal cord labels when cutaway is off (hidden inside skull/front view)
      if (
        !cutaway &&
        (a.id === 'nasal' || a.id === 'velum' || a.id === 'vocal' || a.id === 'palate')
      ) {
        continue;
      }
      proj.copy(a.worldPos).project(camera);
      const sx = (proj.x * 0.5 + 0.5) * w;
      const sy = (-proj.y * 0.5 + 0.5) * h;
      const inBounds =
        proj.z >= -1 && proj.z <= 1 && sx > 28 && sx < w - 28 && sy > 36 && sy < h - 22;
      next.push({
        id: a.id,
        text: a.text,
        subtext: a.subtext,
        accent: a.accent,
        x: sx,
        y: sy,
        visible: inBounds
      });
    }
    projectedLabels = next;
  }

  onMount(() => {
    buildScene();
    rig?.update(pose, blend ?? velumProgress, showAirflow);

    const reducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const startTime = performance.now();

    const animate = () => {
      raf = requestAnimationFrame(animate);
      const elapsed = (performance.now() - startTime) / 1000;

      if (cameraGoal && camera && controls) {
        camera.position.lerp(cameraGoal.pos, 0.12);
        controls.target.lerp(cameraGoal.target, 0.12);
        if (
          camera.position.distanceTo(cameraGoal.pos) < 0.015 &&
          controls.target.distanceTo(cameraGoal.target) < 0.015
        ) {
          camera.position.copy(cameraGoal.pos);
          controls.target.copy(cameraGoal.target);
          cameraGoal = null;
        }
      }

      controls?.update();
      rig?.tick(elapsed, reducedMotion, pitchLevel);

      if (renderer && scene && camera) {
        renderer.render(scene, camera);
        updateProjectedLabels();
      }
    };

    animate();

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  });

  onDestroy(() => {
    cancelAnimationFrame(raf);
    controls?.dispose();
    rig?.dispose();
    renderer?.dispose();
  });

  $effect(() => {
    rig?.update(pose, blend ?? velumProgress, showAirflow);
  });
</script>

<div class={wrapClass}>
  <div class={stageClass}>
    <div class={overlayBar}>
      <div class={chipGroup} role="group" aria-label="3D camera angles">
        {#each Object.entries(CAMERA_PRESETS) as [id, preset] (id)}
          <button
            type="button"
            class={`${viewChip} ${activePreset === id ? viewChipActive : ''}`}
            onclick={() => selectCameraPreset(id as CameraPresetId)}
          >
            {preset.label}
          </button>
        {/each}
      </div>

      <div class={chipGroup}>
        <button
          type="button"
          class={`${viewChip} ${cutaway ? viewChipActive : ''}`}
          aria-pressed={cutaway}
          onclick={toggleCutaway}
        >
          Cutaway
        </button>
      </div>
    </div>

    <canvas
      bind:this={canvas}
      class={canvasClass}
      aria-label="Interactive 3D mouth and tongue diagram — drag to rotate"
    ></canvas>

    {#if showLabels && projectedLabels.length > 0}
      <div class={labelLayer} aria-hidden="true">
        {#each projectedLabels as lbl (lbl.id)}
          {#if lbl.visible}
            <span
              class={`${floatLabel} ${
                lbl.accent === 'teal'
                  ? floatLabelTeal
                  : lbl.accent === 'coral'
                    ? floatLabelCoral
                    : ''
              }`}
              style:left={`${lbl.x}px`}
              style:top={`${lbl.y}px`}
            >
              {lbl.text}{lbl.subtext ? ` (${lbl.subtext})` : ''}
            </span>
          {/if}
        {/each}
      </div>
    {/if}

    <span class={dragHint}>Drag to rotate · Scroll to zoom</span>
  </div>

  <!-- Live articulation status pills -->
  <div class={legendRow}>
    <div class={pillGroup}>
      <span class={`${pill} ${pose.voiced ? pillActiveAccent : pillIdle}`}>
        <span class={dotBase} style:background={pose.voiced ? '#E4572E' : '#9A9385'}></span>
        {pose.voiced ? 'Voice ON (throat vibrates)' : 'Voice OFF (breath only)'}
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
      <span class={`${pill} ${pillIdle}`}>{lipShapeLabel}</span>
      <span class={`${pill} ${pillIdle}`}>{jawLabel}</span>
    </div>
  </div>
</div>

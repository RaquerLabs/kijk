<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import * as THREE from 'three';
  import { css } from 'styled-system/css';
  import type { ArticulationPose } from '$lib/speak';

  let { pose }: { pose: ArticulationPose } = $props();

  let canvas: HTMLCanvasElement;
  let renderer: THREE.WebGLRenderer;
  let scene: THREE.Scene;
  let camera: THREE.PerspectiveCamera;
  let tongue: THREE.Group;
  let jaw: THREE.Group;
  let raf = 0;

  const wrapClass = css({
    position: 'relative',
    w: '100%',
    rounded: '8px',
    overflow: 'hidden',
    bg: '#FBF7EE',
    border: '1px solid',
    borderColor: 'line-2'
  });

  const canvasClass = css({
    display: 'block',
    w: '100%',
    h: '340px'
  });

  function buildScene() {
    scene = new THREE.Scene();
    scene.background = new THREE.Color('#FBF7EE');

    camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
    camera.position.set(0, 0, 6.2);
    camera.lookAt(0, 0, 0);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    const ambient = new THREE.AmbientLight(0xffffff, 0.6);
    scene.add(ambient);
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(3, 4, 5);
    scene.add(dir);
    const fill = new THREE.DirectionalLight(0xffd9cc, 0.35);
    fill.position.set(-4, -2, 2);
    scene.add(fill);

    // Palate / roof (curved plane approximated by a cylinder slice)
    const palateGeo = new THREE.CylinderGeometry(2.6, 2.6, 0.18, 32, 1, true, Math.PI, Math.PI);
    const palateMat = new THREE.MeshStandardMaterial({ color: 0xe7dfce, side: THREE.DoubleSide, roughness: 0.7 });
    const palate = new THREE.Mesh(palateGeo, palateMat);
    palate.rotation.z = Math.PI / 2;
    palate.position.set(0, 1.1, 0);
    scene.add(palate);

    // Back wall (pharynx)
    const backGeo = new THREE.PlaneGeometry(2.4, 2.6);
    const backMat = new THREE.MeshStandardMaterial({ color: 0xded3be, side: THREE.DoubleSide, transparent: true, opacity: 0.35 });
    const back = new THREE.Mesh(backGeo, backMat);
    back.position.set(0, 0, -1.6);
    scene.add(back);

    // Jaw group
    jaw = new THREE.Group();
    const jawGeo = new THREE.BoxGeometry(3.4, 0.45, 1.6);
    const jawMat = new THREE.MeshStandardMaterial({ color: 0xe7dfce, roughness: 0.8 });
    const jawMesh = new THREE.Mesh(jawGeo, jawMat);
    jawMesh.position.set(0, -1.5, 0);
    jaw.add(jawMesh);
    // lower teeth row
    const teethGeo = new THREE.BoxGeometry(2.6, 0.18, 1.2);
    const teethMat = new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.4 });
    const teeth = new THREE.Mesh(teethGeo, teethMat);
    teeth.position.set(0, -1.22, 0);
    jaw.add(teeth);
    scene.add(jaw);

    // Tongue group
    tongue = new THREE.Group();
    const tongueBodyGeo = new THREE.CapsuleGeometry(0.55, 1.6, 8, 16);
    const tongueMat = new THREE.MeshStandardMaterial({ color: 0xd9664a, roughness: 0.6 });
    const tongueBody = new THREE.Mesh(tongueBodyGeo, tongueMat);
    tongueBody.rotation.z = Math.PI / 2;
    tongueBody.position.set(0, 0, 0);
    tongue.add(tongueBody);
    // tip
    const tipGeo = new THREE.SphereGeometry(0.32, 16, 16);
    const tipMat = new THREE.MeshStandardMaterial({ color: 0xeb8267, roughness: 0.5 });
    const tip = new THREE.Mesh(tipGeo, tipMat);
    tip.position.set(1.25, 0, 0);
    tongue.add(tip);
    tongue.position.set(0, -0.2, 0);
    scene.add(tongue);

    // Upper teeth
    const upperTeeth = new THREE.Mesh(teethGeo, teethMat);
    upperTeeth.position.set(0, 1.05, 0);
    scene.add(upperTeeth);

    resize();
  }

  function resize() {
    if (!renderer || !camera) return;
    const w = canvas.clientWidth || 400;
    const h = canvas.clientHeight || 340;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  function updatePose(p: ArticulationPose) {
    if (!tongue || !jaw) return;
    // jaw
    jaw.rotation.x = -p.jawOpen * 0.35;
    jaw.position.y = -p.jawOpen * 0.15;

    // tongue position
    const tx = (p.tongueTipX - 0.5) * 2.6; // -1.3..1.3
    const ty = -0.6 + p.tongueTipY * 1.6; // up
    const bx = (p.tongueBodyX - 0.5) * 1.2;
    const by = -0.4 + p.tongueBodyY * 1.4;
    tongue.position.set(bx, by, 0);
    tongue.rotation.z = (p.tongueTipX - 0.5) * 0.6;
    // scale tongue height by bodyY
    tongue.scale.y = 0.85 + p.tongueBodyY * 0.4;
  }

  function animate() {
    raf = requestAnimationFrame(animate);
    if (tongue) {
      tongue.rotation.y += 0.003;
    }
    renderer.render(scene, camera);
  }

  onMount(() => {
    buildScene();
    updatePose(pose);
    animate();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    return () => ro.disconnect();
  });

  onDestroy(() => {
    cancelAnimationFrame(raf);
    renderer?.dispose();
  });

  $effect(() => {
    updatePose(pose);
  });
</script>

<div class={wrapClass}>
  <canvas bind:this={canvas} class={canvasClass} aria-label="3D mouth and tongue diagram"></canvas>
</div>

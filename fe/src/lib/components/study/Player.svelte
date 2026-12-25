<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import { ArrowUpRight } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import type { PlayerState } from '$lib/study/types';
  import { createYouTubePlayer, type YouTubePlayerController } from '$lib/study/youtube-player';

  let {
    videoId,
    initialTime = 0,
    onReady,
    onStateChange
  }: {
    videoId: string;
    initialTime?: number;
    onReady?: () => void;
    onStateChange?: (state: PlayerState) => void;
  } = $props();

  let hostEl = $state<HTMLDivElement>();
  let player: YouTubePlayerController | undefined;
  let destroyed = false;
  let errorMessage = $state('');

  onMount(async () => {
    if (!hostEl) return;

    try {
      const created = await createYouTubePlayer({
        element: hostEl,
        videoId,
        initialTime,
        onStateChange: (state) => onStateChange?.(state),
        onError: (message) => {
          errorMessage = message;
        }
      });

      if (destroyed) {
        created.destroy();
        return;
      }
      player = created;
      onReady?.();
    } catch (error) {
      if (destroyed) return;
      errorMessage = error instanceof Error ? error.message : 'Could not load the YouTube player.';
    }
  });

  onDestroy(() => {
    destroyed = true;
    player?.destroy();
    player = undefined;
  });

  export function play() {
    player?.play();
  }

  export function pause() {
    player?.pause();
  }

  export function seekTo(seconds: number) {
    player?.seekTo(seconds);
  }

  export function setRate(rate: number) {
    player?.setRate(rate);
  }

  export function currentTime(): number | null {
    return player ? player.currentTime() : null;
  }

  const ytLink = css({
    position: 'absolute',
    top: '14px',
    right: '15px',
    zIndex: 4,
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11.5px',
    fontWeight: 700,
    color: 'white',
    textDecoration: 'none',
    bg: 'rgba(14, 15, 20, 0.56)',
    border: '1px solid',
    borderColor: 'rgba(255, 255, 255, 0.18)',
    p: '6px 9px',
    rounded: '8px',
    backdropFilter: 'blur(8px)',
    transition: 'background 0.15s, transform 0.15s',
    _hover: {
      bg: 'rgba(14, 15, 20, 0.78)',
      transform: 'translateY(-1px)'
    },
    '& svg': {
      w: '12px',
      h: '12px'
    },
    _mobile: {
      top: '10px',
      right: '11px'
    },
    _narrow: {
      fontSize: '8.5px',
      p: '5px 7px',
      gap: '4px',
      letterSpacing: '0.05em',
      '& svg': {
        w: '10px',
        h: '10px'
      }
    }
  });

  const errorOverlay = css({
    position: 'absolute',
    inset: 0,
    zIndex: 3,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '12px',
    p: '20px',
    textAlign: 'center',
    color: 'white',
    bg: 'rgba(18, 19, 24, 0.92)'
  });

  const errorMessageStyle = css({
    m: 0,
    fontSize: '14px',
    fontWeight: 600,
    lineHeight: 1.45,
    maxW: '360px'
  });

  const errorLink = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    color: 'white',
    bg: 'accent',
    textDecoration: 'none',
    fontSize: '13px',
    fontWeight: 700,
    p: '9px 14px',
    rounded: '8px',
    _hover: {
      bg: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const playerSection = css({
    display: 'flex',
    justifyContent: 'center',
    w: '100%'
  });

  const playerFrame = css({
    position: 'relative',
    w: 'min(100%, calc(32vh * 16 / 9))',
    aspectRatio: '16 / 9',
    rounded: '8px',
    overflow: 'hidden',
    bg: '#14151a',
    boxShadow: 'player',
    _mobile: {
      rounded: '8px',
      w: '100%'
    }
  });

  const playerHost = css({
    position: 'absolute',
    inset: 0,
    w: '100%',
    h: '100%'
  });
</script>

<section class={playerSection}>
  <div class={playerFrame}>
    <div bind:this={hostEl} class={playerHost}></div>

    {#if errorMessage}
      <div class={errorOverlay}>
        <p class={errorMessageStyle}>{errorMessage}</p>
        <a
          class={errorLink}
          href={`https://www.youtube.com/watch?v=${videoId}`}
          target="_blank"
          rel="noopener"
        >
          Open on YouTube
          <ArrowUpRight strokeWidth={2.2} />
        </a>
      </div>
    {:else}
      <a
        class={ytLink}
        href={`https://www.youtube.com/watch?v=${videoId}`}
        target="_blank"
        rel="noopener"
      >
        Watch on YouTube
        <ArrowUpRight strokeWidth={2.2} />
      </a>
    {/if}
  </div>
</section>

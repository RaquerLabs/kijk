<script lang="ts">
  import { onMount } from 'svelte';
  import { ChevronRight, History, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { fetchCachedVideos, fmtVideoLength, type CachedVideo } from '$lib/lesson';

  let {
    onClose,
    onSelect
  }: {
    onClose: () => void;
    onSelect: (video: CachedVideo) => void;
  } = $props();

  let videos = $state<CachedVideo[]>([]);
  let loading = $state(true);
  let error = $state('');

  async function loadVideos() {
    loading = true;
    error = '';
    try {
      videos = await fetchCachedVideos();
    } catch (cause) {
      error = cause instanceof Error ? cause.message : 'Could not load the cached videos.';
    } finally {
      loading = false;
    }
  }

  onMount(loadVideos);

  function handleKeydown(event: KeyboardEvent) {
    if (event.key === 'Escape') onClose();
  }

  function formatLastAccessed(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    const minutes = Math.floor((Date.now() - date.getTime()) / 60000);
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  const backdrop = css({
    position: 'fixed',
    inset: 0,
    zIndex: 200,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    p: '20px',
    bg: 'rgba(32, 36, 43, 0.42)',
    backdropFilter: 'blur(4px)',
    _mobile: {
      p: '12px'
    }
  });

  const dialog = css({
    w: 'min(580px, 100%)',
    maxH: 'min(76vh, 640px)',
    display: 'flex',
    flexDirection: 'column',
    bg: 'card',
    border: '1px solid',
    borderColor: 'line',
    rounded: '26px',
    boxShadow: 'lg',
    overflow: 'hidden',
    _mobile: {
      rounded: '22px'
    }
  });

  const header = css({
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: '16px',
    p: '20px 22px 16px',
    borderBottom: '1px solid',
    borderColor: 'line-2',
    _mobile: {
      p: '17px 18px 14px'
    }
  });

  const closeButton = css({
    flex: 'none',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '30px',
    h: '30px',
    rounded: 'full',
    border: '1px solid',
    borderColor: 'line',
    bg: 'paper',
    color: 'muted',
    transition: 'background 0.15s, color 0.15s, border-color 0.15s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.35)',
      color: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const body = css({
    p: '12px',
    overflowY: 'auto',
    scrollbarWidth: 'thin',
    _mobile: {
      p: '8px'
    }
  });

  const list = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '6px'
  });

  const item = css({
    display: 'flex',
    alignItems: 'center',
    gap: '13px',
    w: '100%',
    textAlign: 'left',
    p: '9px',
    border: '1px solid',
    borderColor: 'transparent',
    rounded: '16px',
    bg: 'transparent',
    transition: 'background 0.15s, border-color 0.15s, transform 0.15s',
    _hover: {
      bg: 'paper',
      borderColor: 'line',
      transform: 'translateY(-1px)'
    },
    _mobile: {
      gap: '10px',
      p: '7px'
    }
  });

  const thumb = css({
    position: 'relative',
    flex: 'none',
    w: '124px',
    aspectRatio: '16 / 9',
    rounded: '11px',
    overflow: 'hidden',
    bg: 'paper-deep',
    _mobile: {
      w: '96px'
    }
  });

  const thumbImg = css({
    w: '100%',
    h: '100%',
    objectFit: 'cover',
    display: 'block'
  });

  const duration = css({
    position: 'absolute',
    right: '5px',
    bottom: '5px',
    bg: 'rgba(20, 20, 24, 0.78)',
    color: 'white',
    fontSize: '10.5px',
    fontWeight: 600,
    p: '2px 5px',
    rounded: '5px'
  });

  const itemBody = css({
    flex: '1',
    minW: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  });

  const itemTitle = css({
    fontFamily: 'serif',
    fontSize: '18px',
    fontWeight: 500,
    lineHeight: 1.2,
    color: 'ink',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
    _mobile: {
      fontSize: '16px'
    }
  });

  const itemMeta = css({
    fontSize: '12px',
    color: 'muted',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap'
  });

  const itemLast = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'accent-deep',
    '& svg': {
      w: '11px',
      h: '11px'
    }
  });

  const chevron = css({
    flex: 'none',
    color: 'muted',
    '& svg': {
      w: '16px',
      h: '16px'
    }
  });

  const stateMessage = css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: '8px',
    p: '34px 20px',
    textAlign: 'center',
    fontSize: '14px',
    color: 'muted',
    lineHeight: 1.5
  });

  const retryButton = css({
    border: '1px solid',
    borderColor: 'line',
    bg: 'paper',
    rounded: 'full',
    p: '7px 13px',
    fontSize: '12.5px',
    fontWeight: 600,
    color: 'ink',
    _hover: {
      bg: 'card'
    }
  });
</script>

<svelte:window onkeydown={handleKeydown} />

<div
  class={backdrop}
  role="presentation"
  onclick={(event) => {
    if (event.target === event.currentTarget) onClose();
  }}
>
  <div class={dialog} role="dialog" aria-modal="true" aria-labelledby="cached-videos-title">
    <header class={header}>
      <div>
        <h2
          id="cached-videos-title"
          class={css({
            m: '0 0 3px',
            fontFamily: 'serif',
            fontSize: '25px',
            fontWeight: 500,
            letterSpacing: '-0.02em',
            lineHeight: 1.1
          })}
        >
          Cached videos
        </h2>
        <p class={css({ m: 0, fontSize: '13px', color: 'muted' })}>
          Your recently opened lessons, ready instantly.
        </p>
      </div>
      <button type="button" class={closeButton} aria-label="Close cached videos" onclick={onClose}>
        <X strokeWidth={2.4} />
      </button>
    </header>

    <div class={body}>
      {#if loading}
        <p class={stateMessage} role="status">Loading cached videos…</p>
      {:else if error}
        <div class={stateMessage} role="alert">
          <span>{error}</span>
          <button type="button" class={retryButton} onclick={loadVideos}>Try again</button>
        </div>
      {:else if videos.length === 0}
        <div class={stateMessage}>
          <History strokeWidth={1.7} />
          <span>No cached videos yet. Paste a YouTube link to prepare your first lesson.</span>
        </div>
      {:else}
        <div class={list}>
          {#each videos as video (`${video.videoId}-${video.languageCode}`)}
            <button type="button" class={item} onclick={() => onSelect(video)}>
              <span class={thumb}>
                <img
                  class={thumbImg}
                  src={`https://i.ytimg.com/vi/${video.videoId}/mqdefault.jpg`}
                  alt=""
                  loading="lazy"
                />
                <span class={duration}>{fmtVideoLength(video.duration)}</span>
              </span>
              <span class={itemBody}>
                <span class={itemTitle}>{video.title}</span>
                <span class={itemMeta}>
                  {video.channel} · {video.language} · {video.captionSource}
                </span>
                <span class={itemLast}>
                  <History strokeWidth={2.2} />
                  Opened {formatLastAccessed(video.lastAccessedAt)}
                </span>
              </span>
              <span class={chevron}>
                <ChevronRight strokeWidth={2} />
              </span>
            </button>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</div>

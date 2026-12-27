<script lang="ts">
  import { ChevronRight, History } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Modal } from '$lib/components';
  import { languageLabel, type LanguageCode } from '$lib/languages';
  import { fetchCachedVideos, fmtVideoLength, type CachedVideo } from '$lib/lesson';

  const MS_PER_MINUTE = 60_000;
  const MINUTES_PER_HOUR = 60;
  const HOURS_PER_DAY = 24;

  let {
    language,
    onClose,
    onSelect
  }: {
    language: LanguageCode;
    onClose: () => void;
    onSelect: (video: CachedVideo) => void;
  } = $props();

  const activeLanguageLabel = $derived(languageLabel(language));

  let videos = $state<CachedVideo[]>([]);
  let loading = $state(true);
  let error = $state('');

  async function loadVideos(lang: LanguageCode, signal?: AbortSignal) {
    loading = true;
    error = '';
    try {
      const fetched = await fetchCachedVideos(lang, signal);
      videos = fetched.filter((video) => video.languageCode === lang);
    } catch (cause) {
      if (cause instanceof DOMException && cause.name === 'AbortError') return;
      error = cause instanceof Error ? cause.message : 'Could not load the cached videos.';
    } finally {
      if (!signal?.aborted) {
        loading = false;
      }
    }
  }

  $effect(() => {
    const controller = new AbortController();
    void loadVideos(language, controller.signal);
    return () => controller.abort();
  });

  function formatLastAccessed(iso: string) {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';

    const minutes = Math.floor((Date.now() - date.getTime()) / MS_PER_MINUTE);
    if (minutes < 1) return 'just now';
    if (minutes < MINUTES_PER_HOUR) return `${minutes}m ago`;

    const hours = Math.floor(minutes / MINUTES_PER_HOUR);
    if (hours < HOURS_PER_DAY) return `${hours}h ago`;

    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  const list = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '6px',
    m: '-4px -10px',
    _mobile: {
      m: '-6px -10px'
    }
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
    rounded: '8px',
    bg: 'transparent',
    cursor: 'pointer',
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
    rounded: '8px',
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
    rounded: '8px'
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
    rounded: '8px',
    p: '7px 13px',
    fontSize: '12.5px',
    fontWeight: 600,
    color: 'ink',
    cursor: 'pointer',
    _hover: {
      bg: 'card'
    }
  });
</script>

<Modal
  title="Cached videos"
  subtitle={`Your recently opened ${activeLanguageLabel} lessons, ready instantly.`}
  {onClose}
>
  {#if loading}
    <p class={stateMessage} role="status">Loading cached videos…</p>
  {:else if error}
    <div class={stateMessage} role="alert">
      <span>{error}</span>
      <button type="button" class={retryButton} onclick={() => loadVideos(language)}>
        Try again
      </button>
    </div>
  {:else if videos.length === 0}
    <div class={stateMessage}>
      <History strokeWidth={1.7} />
      <span>
        No cached {activeLanguageLabel} videos yet. Paste a YouTube link to prepare your first lesson.
      </span>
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
</Modal>

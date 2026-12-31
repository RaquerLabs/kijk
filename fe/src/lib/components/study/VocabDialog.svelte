<script lang="ts">
  import { Bookmark, Play, Search, Volume2, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { Button, Modal } from '$lib/components';
  import { createEmptyReview } from '$lib/study/spaced-repetition';
  import {
    fmtVideoLength,
    type LessonVocabulary,
    type LessonVocabWord,
    type SavedWord
  } from '$lib/lesson';

  type VocabFilter = 'all' | 'repeated' | 'unsaved' | 'saved';

  let {
    vocab,
    languageCode,
    savedKeys,
    onClose,
    onSpeak,
    onJumpToTime,
    onToggleSave
  }: {
    vocab: LessonVocabulary;
    languageCode: string;
    savedKeys: Set<string>;
    onClose: () => void;
    onSpeak: (text: string) => void;
    onJumpToTime: (seconds: number) => void;
    onToggleSave: (item: SavedWord) => void;
  } = $props();

  let query = $state('');
  let filter = $state<VocabFilter>('all');

  const isChinese = $derived(languageCode === 'zh');
  const maxCount = $derived(vocab.words[0]?.count ?? 1);
  const savedInLessonCount = $derived(
    vocab.words.reduce((total, word) => total + (savedKeys.has(word.key) ? 1 : 0), 0)
  );
  const unsavedInLessonCount = $derived(vocab.uniqueCount - savedInLessonCount);
  const coverageRounded = $derived(Math.round(vocab.topBucketCoverage));

  const subtitle = $derived(
    vocab.uniqueCount === 0
      ? 'No words detected in this transcript.'
      : `${vocab.uniqueCount} unique words · ${vocab.totalOccurrences} total · sorted by frequency`
  );

  const filteredWords = $derived.by(() => {
    const term = query.trim().toLowerCase();

    return vocab.words.filter((item) => {
      if (filter === 'repeated' && item.count < 2) return false;
      if (filter === 'saved' && !savedKeys.has(item.key)) return false;
      if (filter === 'unsaved' && savedKeys.has(item.key)) return false;
      if (!term) return true;

      const haystack = `${item.word} ${item.reading} ${item.gloss} ${item.forms.join(' ')}`;
      return haystack.toLowerCase().includes(term);
    });
  });

  function formatShare(share: number): string {
    if (share >= 10) return `${Math.round(share)}%`;
    return `${share.toFixed(1)}%`;
  }

  function handleSave(item: LessonVocabWord) {
    const label = isChinese && item.reading ? `${item.word} (${item.reading})` : item.word;
    onToggleSave({
      key: item.key,
      word: label,
      gloss: item.gloss,
      languageCode,
      review: createEmptyReview()
    });
  }

  function handleJump(seconds: number) {
    onClose();
    onJumpToTime(seconds);
  }

  const filterOptions = $derived<{ id: VocabFilter; label: string; count: number }[]>([
    { id: 'all', label: 'All', count: vocab.uniqueCount },
    { id: 'repeated', label: '2+ times', count: vocab.repeatedCount },
    { id: 'unsaved', label: 'Unsaved', count: unsavedInLessonCount },
    { id: 'saved', label: 'Saved', count: savedInLessonCount }
  ]);

  const wrapperClass = css({ display: 'contents' });

  const summaryCardClass = css({
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line-2',
    rounded: '8px',
    p: '11px 13px',
    mb: '12px'
  });

  const summaryHeaderClass = css({
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '10px',
    flexWrap: 'wrap',
    mb: '7px'
  });

  const summaryHeadlineClass = css({
    fontSize: '13px',
    fontWeight: 600,
    color: 'ink',
    '& strong': {
      color: 'accent-deep',
      fontWeight: 700
    }
  });

  const summaryMetaClass = css({
    fontFamily: 'mono',
    fontSize: '11px',
    fontWeight: 600,
    color: 'muted'
  });

  const coverageTrackClass = css({
    h: '5px',
    w: '100%',
    rounded: '8px',
    bg: 'line-2',
    overflow: 'hidden'
  });

  const coverageFillClass = css({
    h: '100%',
    rounded: '8px',
    bg: 'accent',
    transition: 'width 0.25s ease'
  });

  const toolbarClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '8px',
    mb: '12px'
  });

  const searchBoxClass = css({
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  });

  const searchIconClass = css({
    position: 'absolute',
    left: '10px',
    color: 'muted',
    pointerEvents: 'none',
    w: '14px',
    h: '14px'
  });

  const searchInputClass = css({
    w: '100%',
    h: '34px',
    pl: '32px',
    pr: '30px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card-lift',
    fontSize: '13px',
    color: 'ink',
    outline: 'none',
    transition: 'border-color 0.15s',
    '&::placeholder': {
      color: 'placeholder'
    },
    _focus: {
      borderColor: 'rgba(228, 87, 46, 0.55)'
    }
  });

  const clearSearchClass = css({
    position: 'absolute',
    right: '6px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '22px',
    h: '22px',
    border: 0,
    rounded: '6px',
    bg: 'transparent',
    color: 'muted',
    cursor: 'pointer',
    _hover: {
      bg: 'accent-soft',
      color: 'accent-deep'
    },
    '& svg': {
      w: '12px',
      h: '12px'
    }
  });

  const filterBarClass = css({
    display: 'flex',
    alignItems: 'center',
    gap: '6px',
    flexWrap: 'wrap'
  });

  const filterChipClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px',
    h: '28px',
    px: '9px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card-lift',
    fontSize: '12px',
    fontWeight: 600,
    color: 'ink-2',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
    _hover: {
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    },
    '&[aria-pressed="true"]': {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.45)',
      color: 'accent-deep'
    }
  });

  const filterCountClass = css({
    fontFamily: 'mono',
    fontSize: '10.5px',
    opacity: 0.78
  });

  const listClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '4px'
  });

  const rowClass = css({
    display: 'grid',
    gridTemplateColumns: '64px minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: '12px',
    p: '9px 8px',
    rounded: '8px',
    borderBottom: '1px solid',
    borderColor: 'line-2',
    transition: 'background 0.15s',
    _hover: {
      bg: 'paper'
    },
    _mobile: {
      gridTemplateColumns: '54px minmax(0, 1fr) auto',
      gap: '8px',
      p: '8px 4px'
    }
  });

  const freqColClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '3px'
  });

  const freqTopClass = css({
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: '4px'
  });

  const countTextClass = css({
    fontFamily: 'mono',
    fontSize: '13px',
    fontWeight: 700,
    color: 'ink',
    fontVariantNumeric: 'tabular-nums'
  });

  const shareTextClass = css({
    fontFamily: 'mono',
    fontSize: '10px',
    color: 'muted',
    fontVariantNumeric: 'tabular-nums'
  });

  const barTrackClass = css({
    h: '4px',
    w: '100%',
    rounded: '8px',
    bg: 'line-2',
    overflow: 'hidden'
  });

  const barFillClass = css({
    h: '100%',
    rounded: '8px',
    bg: 'accent',
    minW: '4px'
  });

  const wordColClass = css({
    minW: 0,
    display: 'flex',
    flexDirection: 'column',
    gap: '2px'
  });

  const wordHeaderClass = css({
    display: 'flex',
    alignItems: 'baseline',
    gap: '7px',
    flexWrap: 'wrap'
  });

  const wordTitleClass = css({
    fontFamily: 'serif',
    fontSize: '19px',
    fontWeight: 500,
    lineHeight: 1.15,
    color: 'ink'
  });

  const readingClass = css({
    fontSize: '12px',
    color: 'muted'
  });

  const posChipClass = css({
    fontSize: '9.5px',
    fontWeight: 700,
    letterSpacing: '0.05em',
    textTransform: 'uppercase',
    color: 'teal',
    bg: 'teal-soft',
    px: '5px',
    py: '2px',
    rounded: '6px'
  });

  const glossClass = css({
    fontSize: '13px',
    lineHeight: 1.35,
    color: 'ink-2'
  });

  const formsClass = css({
    fontSize: '11.5px',
    color: 'muted',
    lineHeight: 1.3
  });

  const actionsClass = css({
    display: 'flex',
    alignItems: 'center',
    gap: '4px',
    flex: 'none'
  });

  const jumpBtnClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '4px',
    h: '28px',
    px: '7px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'ink-2',
    fontFamily: 'mono',
    fontSize: '11px',
    fontWeight: 600,
    fontVariantNumeric: 'tabular-nums',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep'
    },
    '& svg': {
      w: '11px',
      h: '11px',
      flex: 'none'
    },
    _mobile: {
      px: '6px',
      '& span': {
        display: 'none'
      }
    }
  });

  const bookmarkBtnClass = css({
    '&[aria-pressed="true"]': {
      color: 'accent-deep',
      bg: 'accent-soft'
    },
    '&[aria-pressed="true"] svg': {
      fill: 'currentColor'
    }
  });

  const emptyClass = css({
    m: 0,
    p: '24px 8px',
    textAlign: 'center',
    fontSize: '13.5px',
    color: 'muted'
  });
</script>

<div data-vocab-modal class={wrapperClass}>
  <Modal title="Vocabulary" {subtitle} wide {onClose}>
    {#if vocab.uniqueCount > 0}
      <div class={summaryCardClass}>
        <div class={summaryHeaderClass}>
          <span class={summaryHeadlineClass}>
            Top <strong>{vocab.topBucketSize}</strong> words cover
            <strong>{coverageRounded}%</strong> of this video
          </span>
          <span class={summaryMetaClass}>
            {savedInLessonCount}/{vocab.uniqueCount} saved
          </span>
        </div>
        <div class={coverageTrackClass} aria-hidden="true">
          <div class={coverageFillClass} style={`width:${Math.min(100, coverageRounded)}%`}></div>
        </div>
      </div>

      <div class={toolbarClass}>
        <div class={searchBoxClass}>
          <Search class={searchIconClass} strokeWidth={2} aria-hidden="true" />
          <input
            type="search"
            class={searchInputClass}
            bind:value={query}
            placeholder="Filter by word, reading, or meaning…"
            aria-label="Filter vocabulary"
          />
          {#if query}
            <button
              type="button"
              class={clearSearchClass}
              aria-label="Clear search"
              onclick={() => (query = '')}
            >
              <X strokeWidth={2.3} />
            </button>
          {/if}
        </div>

        <div class={filterBarClass} role="group" aria-label="Filter words">
          {#each filterOptions as option (option.id)}
            <button
              type="button"
              class={filterChipClass}
              aria-pressed={filter === option.id}
              onclick={() => (filter = option.id)}
            >
              <span>{option.label}</span>
              <span class={filterCountClass}>{option.count}</span>
            </button>
          {/each}
        </div>
      </div>
    {/if}

    {#if filteredWords.length === 0}
      <p class={emptyClass}>No words match this filter.</p>
    {:else}
      <div class={listClass}>
        {#each filteredWords as item (item.key)}
          {@const saved = savedKeys.has(item.key)}
          {@const barPercent = Math.max(8, Math.round((item.count / maxCount) * 100))}
          {@const firstTimestamp = fmtVideoLength(item.firstTime)}
          <div class={rowClass}>
            <div
              class={freqColClass}
              title={`${item.count} occurrences (${formatShare(item.share)} of video · ${Math.round(item.cumulativeShare)}% cumulative coverage)`}
            >
              <div class={freqTopClass}>
                <span class={countTextClass}>{item.count}×</span>
                <span class={shareTextClass}>{formatShare(item.share)}</span>
              </div>
              <div class={barTrackClass} aria-hidden="true">
                <div class={barFillClass} style={`width:${barPercent}%`}></div>
              </div>
            </div>

            <div class={wordColClass}>
              <div class={wordHeaderClass}>
                <b class={wordTitleClass}>{item.word}</b>
                {#if item.reading}
                  <span class={readingClass}>{item.reading}</span>
                {/if}
                {#if item.pos}
                  <span class={posChipClass}>{item.pos}</span>
                {/if}
              </div>
              <span class={glossClass}>{item.gloss}</span>
              {#if item.forms.length > 0}
                <span class={formsClass}>Forms: {item.forms.join(', ')}</span>
              {/if}
            </div>

            <div class={actionsClass}>
              <button
                type="button"
                class={jumpBtnClass}
                title={`Jump to first occurrence at ${firstTimestamp}`}
                aria-label={`Jump to ${item.word} at ${firstTimestamp}`}
                onclick={() => handleJump(item.firstTime)}
              >
                <Play strokeWidth={2.2} />
                <span>{firstTimestamp}</span>
              </button>

              <Button
                variant="ghost"
                size="iconMd"
                centered
                fit
                title={`Hear ${item.word}`}
                aria-label={`Hear ${item.word}`}
                onclick={() => onSpeak(item.speakText)}
              >
                <Volume2 strokeWidth={1.9} />
              </Button>

              <Button
                variant="ghost"
                size="iconMd"
                centered
                fit
                class={bookmarkBtnClass}
                active={saved}
                title={saved ? `Remove ${item.word} from saved` : `Save ${item.word}`}
                aria-label={saved ? `Remove ${item.word} from saved` : `Save ${item.word}`}
                onclick={() => handleSave(item)}
              >
                <Bookmark strokeWidth={1.9} />
              </Button>
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </Modal>
</div>

<script lang="ts">
  import { Download, Layers, Search, X } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader, Button, Card } from '$lib/components';
  import { WordCardDialog } from '$lib/components/study';
  import { preferredLanguage } from '$lib/language.svelte';
  import { languageLabel } from '$lib/languages';
  import { openFlashcards } from '$lib/navigation';
  import {
    dictForWord,
    fetchDictionaryEntries,
    normalizeWord,
    saveDictionaryGloss,
    type DictionaryEntry,
    type SavedWord,
    type Token
  } from '$lib/lesson';
  import {
    formatSavedWordsCsv,
    savedWordsFilename,
    savedWordsStore
  } from '$lib/study/saved-words.svelte';
  import { speakLessonWord } from '$lib/study/speech';

  let query = $state('');
  let selectedWord = $state<SavedWord | null>(null);
  let selectedEntry = $state<DictionaryEntry | null>(null);

  const KNOWN_SCORE = 5;
  const UNKNOWN_HUE = 4;
  const KNOWN_HUE = 138;

  // Map the review score onto a red-to-green hue so weak words stand out at a glance.
  function wordScoreStyle(score: number): string {
    const progress = Math.min(1, Math.max(0, score / KNOWN_SCORE));
    const hue = Math.round(UNKNOWN_HUE + (KNOWN_HUE - UNKNOWN_HUE) * progress);

    return [
      `background: hsl(${hue} 70% 94%)`,
      `border-color: hsl(${hue} 45% 74%)`,
      `color: hsl(${hue} 55% 30%)`
    ].join('; ');
  }

  const languageCode = $derived(preferredLanguage.current);
  const languageWords = $derived(savedWordsStore.wordsFor(languageCode));
  const loaded = $derived(savedWordsStore.loaded);
  const term = $derived(query.trim().toLowerCase());
  const visibleWords = $derived(
    term ? languageWords.filter((item) => item.word.toLowerCase().includes(term)) : languageWords
  );
  const wordCount = $derived(languageWords.length);
  const selectedSaved = $derived(
    selectedWord ? savedWordsStore.has(selectedWord.languageCode, selectedWord.key) : false
  );
  const selectedToken = $derived.by<Token | null>(() => {
    if (!selectedWord) return null;
    return {
      w: selectedWord.key,
      display: selectedWord.word,
      s: 0,
      e: 0,
      idx: 0,
      line: 0,
      li: 0,
      lemma: selectedWord.key
    };
  });

  // Show the saved gloss immediately, then enrich it with the dictionary entry.
  $effect(() => {
    const word = selectedWord;
    if (!word) {
      selectedEntry = null;
      return;
    }

    const fallback: DictionaryEntry = { g: word.gloss, pos: '', ipa: '' };
    selectedEntry = fallback;

    const controller = new AbortController();
    const lookupLanguage = word.languageCode;
    fetchDictionaryEntries(lookupLanguage, [word.key, word.word], controller.signal).then(
      (entries) => {
        if (controller.signal.aborted) return;
        const fetched = dictForWord(word.word, lookupLanguage, entries);
        const isKnown = fetched.g !== '—';
        selectedEntry = {
          ...fetched,
          g: isKnown ? fetched.g : word.gloss
        };
      }
    );

    return () => controller.abort();
  });

  function toggleSelectedWord() {
    if (!selectedWord) return;

    if (selectedSaved) {
      savedWordsStore.remove(selectedWord.languageCode, selectedWord.key);
      return;
    }
    savedWordsStore.toggle(selectedWord);
  }

  function speakSelectedWord() {
    if (!selectedWord) return;
    speakLessonWord(selectedWord.key, selectedWord.languageCode);
  }

  function editSelectedGloss(gloss: string) {
    if (!selectedWord || !selectedEntry) return;

    selectedEntry = { ...selectedEntry, g: gloss };
    savedWordsStore.updateGloss(selectedWord.languageCode, selectedWord.key, gloss);
    void saveDictionaryGloss(
      selectedWord.languageCode,
      normalizeWord(selectedWord.word, selectedWord.languageCode),
      gloss
    );
  }

  function downloadWords() {
    if (languageWords.length === 0) return;

    const blob = new Blob([formatSavedWordsCsv(languageWords)], {
      type: 'text/csv;charset=utf-8'
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = savedWordsFilename(languageCode);
    link.click();
    URL.revokeObjectURL(url);
  }

  const subtitle = $derived.by(() => {
    if (!loaded) return 'Loading your words…';
    if (wordCount === 0) return `Words you save in ${languageLabel(languageCode)} appear here.`;
    const count = `${wordCount} saved ${wordCount === 1 ? 'word' : 'words'}`;
    return `${count} in ${languageLabel(languageCode)}`;
  });

  const pageClass = css({
    position: 'relative',
    zIndex: 1,
    minH: '100vh',
    display: 'flex',
    flexDirection: 'column',
    animationName: 'screenIn',
    animationDuration: '280ms',
    animationTimingFunction: 'ease',
    animationFillMode: 'both',
    _motionReduce: {
      animationName: 'none'
    }
  });

  const mainClass = css({
    flex: '1',
    w: 'min(820px, 100%)',
    mx: 'auto',
    p: '8px 24px 40px',
    display: 'flex',
    flexDirection: 'column',
    gap: '16px',
    _mobile: {
      p: '4px 14px 28px',
      gap: '12px'
    }
  });

  const headerClass = css({
    display: 'flex',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: '14px',
    px: '4px'
  });

  const headerTextClass = css({
    display: 'flex',
    flexDirection: 'column',
    gap: '5px',
    minW: 0
  });

  const headerActionsClass = css({
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px'
  });

  const titleClass = css({
    m: 0,
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: 'clamp(30px, 5vw, 42px)',
    lineHeight: 1.05,
    letterSpacing: '-0.03em',
    color: 'ink'
  });

  const subtitleClass = css({
    m: 0,
    fontSize: '13.5px',
    color: 'muted'
  });

  const searchBoxClass = css({
    position: 'relative',
    display: 'flex',
    alignItems: 'center'
  });

  const searchIconClass = css({
    position: 'absolute',
    left: '12px',
    color: 'muted',
    pointerEvents: 'none',
    w: '15px',
    h: '15px'
  });

  const searchInputClass = css({
    w: '100%',
    h: '42px',
    pl: '36px',
    pr: '36px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    fontFamily: 'inherit',
    fontSize: '14px',
    color: 'ink',
    _placeholder: {
      color: 'muted'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '-1px'
    }
  });

  const clearSearchClass = css({
    position: 'absolute',
    right: '8px',
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '26px',
    h: '26px',
    border: '0',
    rounded: '8px',
    bg: 'transparent',
    color: 'muted',
    cursor: 'pointer',
    _hover: {
      bg: 'accent-soft',
      color: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const listClass = css({
    display: 'flex',
    flexWrap: 'wrap',
    gap: '8px',
    p: '14px 12px',
    _mobile: {
      p: '10px 9px'
    }
  });

  const legendClass = css({
    display: 'flex',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    px: '4px',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'muted'
  });

  const legendBarClass = css({
    w: '92px',
    h: '8px',
    rounded: '8px',
    background: 'linear-gradient(90deg, hsl(0 70% 82%), hsl(70 65% 78%), hsl(140 50% 74%))'
  });

  const wordButtonClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    px: '13px',
    py: '8px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'paper',
    fontFamily: 'serif',
    fontSize: '19px',
    fontWeight: 500,
    lineHeight: 1.1,
    color: 'ink',
    cursor: 'pointer',
    transition: 'background 0.14s, border-color 0.14s, color 0.14s, transform 0.14s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.4)',
      color: 'accent-deep',
      transform: 'translateY(-1px)'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '2px'
    }
  });

  const emptyClass = css({
    m: 0,
    p: '28px 8px',
    textAlign: 'center',
    fontSize: '13.5px',
    color: 'muted',
    lineHeight: 1.5
  });
</script>

<svelte:head>
  <title>Kijk — Saved words</title>
</svelte:head>

<section class={pageClass}>
  <BrandHeader showNav />

  <main class={mainClass}>
    <header class={headerClass}>
      <div class={headerTextClass}>
        <h1 class={titleClass}>Saved words</h1>
        <p class={subtitleClass}>{subtitle}</p>
      </div>
      <div class={headerActionsClass}>
        <Button
          fit
          disabled={!loaded || wordCount === 0}
          title="Review saved words with spaced repetition"
          aria-label="Open flashcards"
          onclick={openFlashcards}
        >
          {#snippet icon()}
            <Layers strokeWidth={2} />
          {/snippet}
          Flashcards
        </Button>
        <Button
          fit
          disabled={!loaded || wordCount === 0}
          title="Download the full list as CSV"
          aria-label="Download saved words"
          onclick={downloadWords}
        >
          {#snippet icon()}
            <Download strokeWidth={2} />
          {/snippet}
          Download
        </Button>
      </div>
    </header>

    <div class={searchBoxClass}>
      <Search class={searchIconClass} strokeWidth={2} aria-hidden="true" />
      <input
        type="search"
        class={searchInputClass}
        bind:value={query}
        placeholder={`Search ${languageLabel(languageCode)} words…`}
        aria-label="Search saved words"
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

    <div class={legendClass}>
      <span>Don't know yet</span>
      <span class={legendBarClass} aria-hidden="true"></span>
      <span>Know well</span>
    </div>

    <Card ariaLabel="Saved words">
      <div class={listClass}>
        {#if !loaded}
          <p class={emptyClass}>Loading your words…</p>
        {:else if wordCount === 0}
          <p class={emptyClass}>
            No saved {languageLabel(languageCode)} words yet. Open a lesson and save a word to build your
            list.
          </p>
        {:else if visibleWords.length === 0}
          <p class={emptyClass}>No saved words contain “{query.trim()}”.</p>
        {:else}
          {#each visibleWords as item (item.key)}
            <button
              type="button"
              class={wordButtonClass}
              style={wordScoreStyle(item.review.score)}
              title={`${item.gloss} · score ${item.review.score}`}
              aria-label={`Show ${item.word}, score ${item.review.score}`}
              onclick={() => (selectedWord = item)}
            >
              {item.word}
            </button>
          {/each}
        {/if}
      </div>
    </Card>
  </main>

  {#if selectedWord && selectedEntry && selectedToken}
    <WordCardDialog
      token={selectedToken}
      entry={selectedEntry}
      saved={selectedSaved}
      onClose={() => (selectedWord = null)}
      onToggleSave={toggleSelectedWord}
      onSpeak={speakSelectedWord}
      onEditGloss={editSelectedGloss}
    />
  {/if}
</section>

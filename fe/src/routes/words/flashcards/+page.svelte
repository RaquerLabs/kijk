<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { resolve } from '$app/paths';
  import { ArrowLeft, Pencil, Volume2 } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader, Card } from '$lib/components';
  import { preferredLanguage } from '$lib/language.svelte';
  import { languageLabel } from '$lib/languages';
  import { normalizeWord, saveDictionaryGloss, type SavedWord } from '$lib/lesson';
  import { isAnswerCorrect } from '$lib/study/answer-check';
  import {
    loadFlashcardSession,
    saveFlashcardSession,
    type FlashcardSession
  } from '$lib/study/flashcard-session';
  import { savedWordsStore } from '$lib/study/saved-words.svelte';
  import { speakLessonWord } from '$lib/study/speech';
  import {
    buildSessionDeck,
    sortByPriority,
    type ReviewResult
  } from '$lib/study/spaced-repetition';

  let queue = $state<string[]>([]);
  let index = $state(0);
  let answer = $state('');
  let answerFocused = $state(false);
  let answerInput = $state<HTMLInputElement>();
  let result = $state<ReviewResult | null>(null);
  let scoreBefore = $state(0);
  let editingGloss = $state(false);
  let glossDraft = $state('');
  let glossInput = $state<HTMLInputElement>();
  let loadingSession = $state(false);
  let initializedLanguage = '';

  const languageCode = $derived(preferredLanguage.current);
  const languageWords = $derived(savedWordsStore.wordsFor(languageCode));
  const loaded = $derived(savedWordsStore.loaded);
  const remainingCount = $derived(queue.length - index);
  const currentWord = $derived.by(() => {
    const key = queue[index];
    if (!key) return null;
    return languageWords.find((item) => item.key === key) ?? null;
  });

  $effect(() => {
    if (currentWord?.key) editingGloss = false;
  });

  $effect(() => {
    if (!loaded) return;
    const language = languageCode;
    if (initializedLanguage === language) return;
    initializedLanguage = language;

    const controller = new AbortController();
    untrack(() => void resumeOrStart(language, controller.signal));
    return () => controller.abort();
  });

  async function resumeOrStart(language: string, signal: AbortSignal) {
    loadingSession = true;

    const words = savedWordsStore.wordsFor(language);
    if (words.length === 0) {
      queue = [];
      index = 0;
      loadingSession = false;
      return;
    }

    const savedSession = await loadFlashcardSession(language, signal);
    if (signal.aborted) return;

    const restored = restoreSession(savedSession, words);
    loadingSession = false;

    if (restored) {
      queue = restored.queue;
      index = restored.index;
      return;
    }

    startRound(words);
  }

  function restoreSession(session: FlashcardSession | null, words: SavedWord[]) {
    if (!session) return null;

    const knownKeys: Record<string, true> = {};
    for (const word of words) knownKeys[word.key] = true;

    const restoredQueue: string[] = [];
    let restoredIndex = 0;

    session.queue.forEach((key, position) => {
      if (!knownKeys[key]) return;
      if (position < session.index) restoredIndex += 1;
      restoredQueue.push(key);
    });

    if (restoredQueue.length === 0 || restoredIndex >= restoredQueue.length) return null;
    return { queue: restoredQueue, index: restoredIndex };
  }

  function startRound(words: SavedWord[]) {
    const dueWords = buildSessionDeck(words, Date.now());
    const deck = dueWords.length > 0 ? dueWords : sortByPriority(words);

    queue = deck.map((item) => item.key);
    index = 0;
    answer = '';
    result = null;
    persistSession();
  }

  function persistSession() {
    void saveFlashcardSession(languageCode, { queue, index });
  }

  function submitAnswer() {
    const word = currentWord;
    if (!word || result) return;

    const isCorrect = isAnswerCorrect(answer, word.gloss);
    scoreBefore = word.review.score;
    savedWordsStore.recordReview(word.languageCode, word.key, isCorrect ? 'correct' : 'wrong');
    result = isCorrect ? 'correct' : 'wrong';
  }

  async function nextCard() {
    const word = currentWord;
    if (!word || !result) return;

    if (result === 'wrong') {
      // Put missed words at the end of this round so they come back until answered right.
      queue = [...queue, word.key];
    }

    index += 1;
    answer = '';
    result = null;

    if (index >= queue.length) {
      // Never finish: start another round, weak words first.
      startRound(languageWords);
    } else {
      persistSession();
    }

    await tick();
    answerInput?.focus();
  }

  async function startEditingGloss() {
    if (!currentWord) return;

    glossDraft = currentWord.gloss === '—' ? '' : currentWord.gloss;
    editingGloss = true;
    await tick();
    glossInput?.select();
  }

  function cancelEditingGloss() {
    editingGloss = false;
  }

  function saveGloss(event: SubmitEvent) {
    event.preventDefault();

    const word = currentWord;
    const gloss = glossDraft.trim();
    if (!word || !gloss) return;

    savedWordsStore.updateGloss(word.languageCode, word.key, gloss);
    void saveDictionaryGloss(word.languageCode, normalizeWord(word.word, word.languageCode), gloss);
    editingGloss = false;
  }

  function handleWindowKeydown(event: KeyboardEvent) {
    const isShowingResult = result !== null;
    if (editingGloss || !isShowingResult || event.repeat) return;

    if (event.key === ' ') {
      event.preventDefault();
      speakCurrentWord();
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      void nextCard();
    }
  }

  function handleCheckSubmit(event: SubmitEvent) {
    event.preventDefault();
    submitAnswer();
  }

  function speakCurrentWord() {
    if (!currentWord) return;
    speakLessonWord(currentWord.key, currentWord.languageCode);
  }

  const subtitle = $derived.by(() => {
    if (!loaded || loadingSession) return 'Loading your words…';
    const language = languageLabel(languageCode);
    if (languageWords.length === 0) return `No saved ${language} words yet.`;

    return currentWord ? `${language} · ${remainingCount} left` : language;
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
    w: 'min(680px, 100%)',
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

  const cardAreaClass = css({
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '16px',
    minH: '360px',
    p: '40px 24px',
    textAlign: 'center',
    _mobile: {
      minH: '320px',
      p: '30px 18px'
    }
  });

  const kickerClass = css({
    fontSize: '11px',
    fontWeight: 700,
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    color: 'muted'
  });

  const wordRowClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '10px'
  });

  const wordClass = css({
    m: 0,
    fontFamily: 'serif',
    fontWeight: 500,
    fontSize: 'clamp(38px, 7vw, 56px)',
    lineHeight: 1.05,
    letterSpacing: '-0.03em',
    color: 'ink',
    overflowWrap: 'anywhere'
  });

  const speakButtonClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    w: '36px',
    h: '36px',
    flex: 'none',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    color: 'ink-2',
    cursor: 'pointer',
    transition: 'background 0.15s, border-color 0.15s, color 0.15s',
    _hover: {
      borderColor: 'accent',
      color: 'accent-deep',
      bg: 'accent-soft'
    },
    '& svg': {
      w: '16px',
      h: '16px'
    }
  });

  const glossClass = css({
    m: 0,
    fontSize: '20px',
    fontWeight: 700,
    lineHeight: 1.3,
    color: 'ink',
    maxW: '480px'
  });

  const hintClass = css({
    m: 0,
    fontSize: '13.5px',
    color: 'muted',
    lineHeight: 1.5
  });

  const resultClass = css({
    m: 0,
    fontSize: '15px',
    fontWeight: 700,
    '&[data-correct="true"]': {
      color: 'teal'
    },
    '&[data-correct="false"]': {
      color: 'accent-deep'
    }
  });

  const scoreTextClass = css({
    m: 0,
    fontSize: '13px',
    fontWeight: 600,
    color: 'ink-2'
  });

  const answerFormClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    w: '100%',
    maxW: '440px',
    _mobile: {
      flexDirection: 'column'
    }
  });

  const answerInputClass = css({
    flex: '1',
    minW: 0,
    w: '100%',
    h: '44px',
    px: '13px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    fontFamily: 'inherit',
    fontSize: '15px',
    color: 'ink',
    textAlign: 'center',
    _placeholder: {
      color: 'muted'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '-1px'
    }
  });

  const primaryButtonClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: '8px',
    border: '1px solid',
    borderColor: 'ink',
    rounded: '8px',
    bg: 'ink',
    color: 'white',
    fontWeight: 700,
    fontSize: '14px',
    px: '22px',
    py: '12px',
    cursor: 'pointer',
    textDecoration: 'none',
    transition: 'background 0.15s, transform 0.15s, color 0.15s, border-color 0.15s',
    _hover: {
      bg: '#000',
      transform: 'translateY(-1px)'
    },
    '& svg': {
      w: '15px',
      h: '15px'
    }
  });

  const linkButtonClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '7px',
    px: '14px',
    py: '11px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    fontSize: '13px',
    fontWeight: 600,
    color: 'ink-2',
    textDecoration: 'none',
    transition: 'background 0.14s, color 0.14s, border-color 0.14s',
    _hover: {
      bg: 'accent-soft',
      borderColor: 'rgba(228, 87, 46, 0.35)',
      color: 'accent-deep'
    },
    '& svg': {
      w: '14px',
      h: '14px'
    }
  });

  const glossFormClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '8px',
    w: '100%',
    maxW: '440px',
    _mobile: {
      flexDirection: 'column'
    }
  });

  const glossInputClass = css({
    flex: '1',
    minW: 0,
    w: '100%',
    h: '44px',
    px: '13px',
    rounded: '8px',
    border: '1px solid',
    borderColor: 'line',
    bg: 'card',
    fontFamily: 'inherit',
    fontSize: '15px',
    color: 'ink',
    textAlign: 'center',
    _placeholder: {
      color: 'muted'
    },
    _focusVisible: {
      outline: '2px solid',
      outlineColor: 'accent',
      outlineOffset: '-1px'
    }
  });

  const glossSaveButtonClass = css({
    h: '40px',
    px: '14px',
    border: '1px solid',
    borderColor: 'ink',
    rounded: '8px',
    bg: 'ink',
    color: 'white',
    fontSize: '13px',
    fontWeight: 700,
    cursor: 'pointer',
    _hover: {
      bg: '#000'
    }
  });

  const glossCancelButtonClass = css({
    h: '40px',
    px: '10px',
    border: '0',
    rounded: '8px',
    bg: 'transparent',
    color: 'muted',
    fontSize: '13px',
    fontWeight: 600,
    cursor: 'pointer',
    _hover: {
      color: 'accent-deep',
      bg: 'accent-soft'
    }
  });

  const editGlossButtonClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '6px',
    border: '0',
    bg: 'transparent',
    color: 'muted',
    fontSize: '12.5px',
    fontWeight: 600,
    cursor: 'pointer',
    _hover: {
      color: 'accent-deep'
    },
    '& svg': {
      w: '13px',
      h: '13px'
    }
  });

  const progressClass = css({
    fontFamily: 'mono',
    fontSize: '11.5px',
    fontWeight: 600,
    color: 'muted'
  });

  const stateMessageClass = css({
    m: 0,
    maxW: '420px',
    fontSize: '14px',
    color: 'muted',
    lineHeight: 1.55
  });

  const hotkeyHintClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '12px',
    m: 0,
    fontSize: '12px',
    color: 'muted'
  });

  const hotkeyItemClass = css({
    display: 'inline-flex',
    alignItems: 'center',
    gap: '5px'
  });

  const kbdClass = css({
    fontFamily: 'mono',
    fontSize: '10.5px',
    fontWeight: 700,
    color: 'ink',
    bg: 'paper',
    border: '1px solid',
    borderColor: 'line',
    rounded: '8px',
    p: '2px 6px',
    lineHeight: 1.2
  });
</script>

<svelte:head>
  <title>Kijk — Flashcards</title>
</svelte:head>

<svelte:window onkeydown={handleWindowKeydown} />

<section class={pageClass}>
  <BrandHeader showNav />

  <main class={mainClass}>
    <header class={headerClass}>
      <div class={headerTextClass}>
        <h1 class={titleClass}>Flashcards</h1>
        <p class={subtitleClass}>{subtitle}</p>
      </div>
      <a href={resolve('/words')} class={linkButtonClass}>
        <ArrowLeft strokeWidth={2} />
        Back to words
      </a>
    </header>

    <Card ariaLabel="Flashcard">
      <div class={cardAreaClass}>
        {#if !loaded || loadingSession}
          <p class={stateMessageClass}>Loading your words…</p>
        {:else if languageWords.length === 0}
          <span class={kickerClass}>{languageLabel(languageCode)}</span>
          <p class={stateMessageClass}>
            No saved words in this language yet. Save a word from a lesson, then come back to review
            it.
          </p>
        {:else if currentWord}
          <span class={kickerClass}>{languageLabel(languageCode)}</span>

          <div class={wordRowClass}>
            <h2 class={wordClass}>{currentWord.word}</h2>
            <button
              type="button"
              class={speakButtonClass}
              aria-label="Hear the word"
              title="Hear the word"
              onclick={speakCurrentWord}
            >
              <Volume2 strokeWidth={1.8} />
            </button>
          </div>

          {#if editingGloss}
            <form class={glossFormClass} onsubmit={saveGloss}>
              <input
                type="text"
                class={glossInputClass}
                bind:this={glossInput}
                bind:value={glossDraft}
                aria-label="Translation"
                placeholder="Translation…"
                maxlength="500"
              />
              <button type="submit" class={glossSaveButtonClass}>Save</button>
              <button type="button" class={glossCancelButtonClass} onclick={cancelEditingGloss}>
                Cancel
              </button>
            </form>
          {:else}
            {#if result}
              <p class={resultClass} data-correct={result === 'correct'}>
                {result === 'correct' ? 'Correct' : 'Not quite'}
              </p>
              <p class={glossClass}>{currentWord.gloss}</p>
              <p class={scoreTextClass}>
                Score {currentWord.review.score}
                {#if currentWord.review.score !== scoreBefore}
                  (was {scoreBefore})
                {/if}
              </p>
              <button type="button" class={primaryButtonClass} onclick={nextCard}>Next</button>
              <p class={hotkeyHintClass}>
                <span class={hotkeyItemClass}>
                  <kbd class={kbdClass}>Space</kbd>
                  hear the word
                </span>
                <span class={hotkeyItemClass}>
                  <kbd class={kbdClass}>Enter</kbd>
                  next card
                </span>
              </p>
            {:else}
              <p class={hintClass}>Type the meaning of this word, then check your answer.</p>
              <form class={answerFormClass} onsubmit={handleCheckSubmit}>
                <input
                  type="text"
                  class={answerInputClass}
                  bind:this={answerInput}
                  bind:value={answer}
                  placeholder={answerFocused ? '' : 'Type the meaning…'}
                  onfocus={() => (answerFocused = true)}
                  onblur={() => (answerFocused = false)}
                  aria-label="Your answer"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                />
                <button type="submit" class={primaryButtonClass}>Check answer</button>
              </form>
            {/if}

            <button
              type="button"
              class={editGlossButtonClass}
              aria-label="Edit translation"
              onclick={startEditingGloss}
            >
              <Pencil strokeWidth={2} />
              Edit translation
            </button>
          {/if}

          <p class={progressClass}>
            {index + 1} / {queue.length} · score {currentWord.review.score}
            {#if currentWord.review.wrongCount > 0}
              · missed {currentWord.review.wrongCount}× before
            {/if}
          </p>
        {:else}
          <p class={stateMessageClass}>Preparing cards…</p>
        {/if}
      </div>
    </Card>
  </main>
</section>

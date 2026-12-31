<script lang="ts">
  import { untrack } from 'svelte';
  import { resolve } from '$app/paths';
  import { RotateCcw, Volume2 } from '@lucide/svelte';
  import { css } from 'styled-system/css';
  import { BrandHeader, Card } from '$lib/components';
  import { preferredLanguage } from '$lib/language.svelte';
  import { languageLabel } from '$lib/languages';
  import type { SavedWord } from '$lib/lesson';
  import { isAnswerCorrect } from '$lib/study/answer-check';
  import { savedWordsStore } from '$lib/study/saved-words.svelte';
  import { speakLessonWord } from '$lib/study/speech';
  import {
    buildSessionDeck,
    sortByPriority,
    type ReviewResult
  } from '$lib/study/spaced-repetition';

  type Phase = 'idle' | 'running' | 'done';

  let phase = $state<Phase>('idle');
  let queue = $state<string[]>([]);
  let index = $state(0);
  let correctCount = $state(0);
  let wrongCount = $state(0);
  let answer = $state('');
  let result = $state<ReviewResult | null>(null);
  let scoreBefore = $state(0);
  let initializedLanguage = '';

  const languageCode = $derived(preferredLanguage.current);
  const languageWords = $derived(savedWordsStore.wordsFor(languageCode));
  const loaded = $derived(savedWordsStore.loaded);
  const remainingCount = $derived(queue.length - index);
  const currentWord = $derived.by(() => {
    if (phase !== 'running') return null;
    const key = queue[index];
    if (!key) return null;
    return languageWords.find((item) => item.key === key) ?? null;
  });

  $effect(() => {
    if (!loaded) return;
    const language = languageCode;
    if (initializedLanguage === language) return;
    initializedLanguage = language;
    untrack(() => startSession(buildSessionDeck(languageWords, Date.now())));
  });

  function startSession(deck: SavedWord[]) {
    queue = deck.map((item) => item.key);
    index = 0;
    answer = '';
    result = null;
    scoreBefore = 0;
    correctCount = 0;
    wrongCount = 0;
    phase = deck.length > 0 ? 'running' : 'idle';
  }

  function reviewAll() {
    startSession(sortByPriority(languageWords));
  }

  function submitAnswer() {
    const word = currentWord;
    if (!word || result) return;

    const isCorrect = isAnswerCorrect(answer, word.gloss);
    scoreBefore = word.review.score;
    savedWordsStore.recordReview(word.languageCode, word.key, isCorrect ? 'correct' : 'wrong');
    result = isCorrect ? 'correct' : 'wrong';
  }

  function nextCard() {
    const word = currentWord;
    if (!word || !result) return;

    if (result === 'wrong') {
      // Put missed words at the end of this session so they come back until answered right.
      queue = [...queue, word.key];
      wrongCount += 1;
    } else {
      correctCount += 1;
    }

    index += 1;
    answer = '';
    result = null;
    if (index >= queue.length) phase = 'done';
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
    if (!loaded) return 'Loading your words…';
    const language = languageLabel(languageCode);

    if (phase === 'running') return `${language} · ${remainingCount} left`;
    if (phase === 'done') return `${language} session complete`;
    if (languageWords.length === 0) return `No saved ${language} words yet.`;

    const dueCount = buildSessionDeck(languageWords, Date.now()).length;
    return dueCount === 0
      ? `No ${language} words are due right now.`
      : `${dueCount} due in ${language}`;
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

  const actionsRowClass = css({
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: '10px'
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

  const summaryRowClass = css({
    display: 'flex',
    gap: '18px',
    flexWrap: 'wrap',
    justifyContent: 'center',
    fontSize: '13.5px',
    color: 'ink-2'
  });
</script>

<svelte:head>
  <title>Kijk — Flashcards</title>
</svelte:head>

<section class={pageClass}>
  <BrandHeader showNav />

  <main class={mainClass}>
    <header class={headerClass}>
      <div class={headerTextClass}>
        <h1 class={titleClass}>Flashcards</h1>
        <p class={subtitleClass}>{subtitle}</p>
      </div>
    </header>

    <Card ariaLabel="Flashcard">
      <div class={cardAreaClass}>
        {#if !loaded}
          <p class={stateMessageClass}>Loading your words…</p>
        {:else if phase === 'running' && currentWord}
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
          {:else}
            <p class={hintClass}>Type the meaning of this word, then check your answer.</p>
            <form class={answerFormClass} onsubmit={handleCheckSubmit}>
              <input
                type="text"
                class={answerInputClass}
                bind:value={answer}
                placeholder="Type the meaning…"
                aria-label="Your answer"
                autocomplete="off"
                autocapitalize="off"
                spellcheck="false"
              />
              <button type="submit" class={primaryButtonClass}>Check answer</button>
            </form>
          {/if}

          <p class={progressClass}>
            {index + 1} / {queue.length} · score {currentWord.review.score}
            {#if currentWord.review.wrongCount > 0}
              · missed {currentWord.review.wrongCount}× before
            {/if}
          </p>
        {:else if phase === 'done'}
          <span class={kickerClass}>Session complete</span>
          <h2 class={wordClass}>Well done</h2>
          <div class={summaryRowClass}>
            <span>{correctCount} correct</span>
            <span>{wrongCount} missed</span>
          </div>
          <p class={hintClass}>
            Correct answers add a point and wait longer before the next review. Missed words lose a
            point and come back first.
          </p>
          <div class={actionsRowClass}>
            <button type="button" class={primaryButtonClass} onclick={reviewAll}>
              <RotateCcw strokeWidth={2} />
              Review again
            </button>
            <a href={resolve('/words')} class={linkButtonClass}>Back to words</a>
          </div>
        {:else if languageWords.length === 0}
          <span class={kickerClass}>{languageLabel(languageCode)}</span>
          <p class={stateMessageClass}>
            No saved words in this language yet. Save a word from a lesson, then come back to review
            it.
          </p>
          <a href={resolve('/words')} class={linkButtonClass}>Back to words</a>
        {:else}
          <span class={kickerClass}>All caught up</span>
          <p class={stateMessageClass}>
            No words are due right now. Come back later, or review every word anyway to strengthen
            the weak ones.
          </p>
          <div class={actionsRowClass}>
            <button type="button" class={primaryButtonClass} onclick={reviewAll}>
              <RotateCcw strokeWidth={2} />
              Review all words
            </button>
            <a href={resolve('/words')} class={linkButtonClass}>Back to words</a>
          </div>
        {/if}
      </div>
    </Card>
  </main>
</section>

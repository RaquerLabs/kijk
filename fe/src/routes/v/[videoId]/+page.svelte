<script lang="ts">
  import { onDestroy, untrack } from 'svelte';
  import { page } from '$app/state';
  import { css } from 'styled-system/css';
  import { preferredLanguage } from '$lib/language.svelte';
  import { isLanguageCode, languageLabel } from '$lib/languages';
  import { openHome } from '$lib/navigation';
  import { createStudySession } from '$lib/study/study-session.svelte';
  import {
    HelpDialog,
    LoadingScreen,
    Player,
    StopsPanel,
    Toast,
    TranscriptCard,
    VideoPanel,
    VocabDialog,
    WordCardPopover,
    WordsDialog
  } from '$lib/components/study';

  let transcriptCard = $state<TranscriptCard>();
  let cardPopover = $state<WordCardPopover>();
  let player = $state<Player>();
  let helpOpen = $state(false);
  let vocabOpen = $state(false);

  // The session owns behaviour; this view bridge exposes the DOM operations it needs.
  const session = createStudySession({
    scrollTranscriptToLine: (line, smooth) => transcriptCard?.scrollToLine(line, smooth),
    wordCardHeight: () => (cardPopover ? cardPopover.height() : null),
    wordCardContains: (target) => cardPopover?.contains(target) ?? false,
    playerPlay: () => player?.play(),
    playerPause: () => player?.pause(),
    playerSeekTo: (seconds) => player?.seekTo(seconds),
    playerSetRate: (rate) => player?.setRate(rate),
    playerCurrentTime: () => player?.currentTime() ?? null
  });

  const routeVideoId = $derived(page.params.videoId ?? '');
  const requestedLanguageCode = $derived(page.url.searchParams.get('lang'));
  const hasExplicitLang = $derived(isLanguageCode(requestedLanguageCode));
  const routeLanguageCode = $derived(
    isLanguageCode(requestedLanguageCode) ? requestedLanguageCode : preferredLanguage.current
  );
  const lesson = $derived(session.lesson);
  const selectedToken = $derived(session.selectedToken);
  const selectedLine = $derived(session.selectedLine);
  const selectedEntry = $derived(session.selectedEntry);

  function openHelp() {
    helpOpen = true;
    vocabOpen = false;
    if (session.wordsModalOpen) session.toggleWordsModal();
  }

  function openVocab() {
    vocabOpen = true;
    helpOpen = false;
    if (session.wordsModalOpen) session.toggleWordsModal();
  }

  function toggleWords() {
    helpOpen = false;
    vocabOpen = false;
    session.toggleWordsModal();
  }

  let loadedRouteKey = '';

  $effect(() => {
    const videoId = routeVideoId;
    if (!videoId) return;
    if (!hasExplicitLang && !preferredLanguage.loaded) return;
    const languageCode = routeLanguageCode;

    const routeKey = `${videoId}:${languageCode}`;
    if (routeKey === loadedRouteKey) return;
    loadedRouteKey = routeKey;

    untrack(() => {
      helpOpen = false;
      vocabOpen = false;
      preferredLanguage.set(languageCode);
      session.startLoading(videoId, languageCode);
    });
  });

  onDestroy(session.destroy);

  const studyScreenClass = css({
    position: 'relative',
    zIndex: 1,
    h: '100dvh',
    overflowY: 'auto',
    overscrollBehavior: 'contain',
    animationName: 'screenIn',
    animationDuration: '280ms',
    animationTimingFunction: 'ease',
    animationFillMode: 'both',
    _motionReduce: {
      animationName: 'none'
    }
  });

  const studyLayoutClass = css({
    w: 'min(840px, 100%)',
    h: '100%',
    mx: 'auto',
    p: '12px 16px 20px',
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    _mobile: {
      p: '10px 10px 24px',
      gap: '10px'
    }
  });
</script>

<svelte:head>
  <title>{lesson ? `Kijk — ${lesson.title}` : 'Kijk'}</title>
</svelte:head>

<svelte:window
  onkeydown={session.handleKeydown}
  onclick={session.handleWindowClick}
  onresize={session.handleWindowResize}
  onscroll={session.handleWindowScroll}
  onpagehide={session.handlePageHide}
/>

<svelte:document onvisibilitychange={session.handleVisibilityChange} />

{#if session.loading}
  {#key session.loadGeneration}
    <LoadingScreen
      videoId={routeVideoId}
      lesson={session.lesson}
      languageLabel={languageLabel(routeLanguageCode)}
      error={session.loadError}
      onDone={session.requestEnterStudy}
      onRetry={session.retryLoading}
      onBack={openHome}
    />
  {/key}
{:else if lesson}
  <section class={studyScreenClass}>
    <main class={studyLayoutClass}>
      <VideoPanel
        title={lesson.title}
        languageCode={lesson.languageCode}
        captionSource={lesson.captionSource}
        rate={session.rate}
        savedWordsCount={session.savedWords.length}
        {helpOpen}
        {vocabOpen}
        wordsOpen={session.wordsModalOpen}
        onBack={openHome}
        onHelp={openHelp}
        onVocab={openVocab}
        onWords={toggleWords}
        onSetRate={session.setRate}
      >
        <Player
          bind:this={player}
          videoId={lesson.videoId}
          initialTime={session.initialTime}
          onReady={session.handlePlayerReady}
          onStateChange={session.handlePlayerState}
        />
      </VideoPanel>

      <TranscriptCard
        bind:this={transcriptCard}
        {lesson}
        activeIdx={session.activeIdx}
        currentLine={session.currentLine}
        selectedIdx={session.selectedIdx}
        savedKeys={session.savedKeys}
        stops={session.stops}
        showJump={session.showJump}
        onSelectWord={session.selectWord}
        onJump={session.jumpToCurrent}
        onManualScroll={session.handleTranscriptScroll}
      />

      <StopsPanel
        stops={session.stops}
        firingIndex={session.firingIndex}
        freshIndex={session.freshIndex}
        onTrigger={session.triggerStop}
        onClear={session.clearStop}
      />
    </main>
  </section>

  {#if selectedToken && selectedLine && selectedEntry}
    <WordCardPopover
      bind:this={cardPopover}
      token={selectedToken}
      line={selectedLine}
      entry={selectedEntry}
      saved={session.savedKeys.has(selectedToken.lemma)}
      pos={session.cardPos}
      onClose={session.closeCard}
      onToggleSave={session.toggleSave}
      onSpeak={session.speakWord}
      onReplayClip={session.replayClip}
      onEditGloss={session.editGloss}
    />
  {/if}

  {#if helpOpen}
    <HelpDialog onClose={() => (helpOpen = false)} />
  {/if}

  {#if vocabOpen && session.vocab}
    <VocabDialog
      vocab={session.vocab}
      languageCode={lesson.languageCode}
      savedKeys={session.savedKeys}
      onClose={() => (vocabOpen = false)}
      onSpeak={session.speakText}
      onJumpToTime={session.jumpToTime}
      onToggleSave={session.toggleSaveWord}
    />
  {/if}

  {#if session.wordsModalOpen}
    <WordsDialog
      savedWords={session.savedWords}
      onClose={session.toggleWordsModal}
      onRemoveSaved={session.removeSaved}
    />
  {/if}

  <Toast message={session.toastMsg} />
{/if}

<script lang="ts">
  import { onDestroy } from 'svelte';
  import { page } from '$app/state';
  import { css } from 'styled-system/css';
  import { DURATION, LESSON } from '$lib/lesson/sample';
  import { openHome } from '$lib/navigation';
  import { createStudySession } from '$lib/study/study-session.svelte';
  import {
    LoadingScreen,
    Player,
    StopsRail,
    Toast,
    TopBar,
    TranscriptCard,
    WordCardPopover
  } from '$lib/components/study';

  let transcriptCard = $state<TranscriptCard>();
  let cardPopover = $state<WordCardPopover>();

  // The session owns behaviour; this view bridge exposes the DOM operations it needs.
  const session = createStudySession({
    scrollTranscriptToLine: (line, smooth) => transcriptCard?.scrollToLine(line, smooth),
    wordCardHeight: () => (cardPopover ? cardPopover.height() : null),
    wordCardContains: (target) => cardPopover?.contains(target) ?? false
  });

  const videoId = $derived(page.params.videoId ?? '');
  const showLoadingNote = $derived(videoId !== LESSON.videoId);
  const meta = `${LESSON.language} · ${LESSON.captionSource}`;
  const selectedToken = $derived(session.selectedToken);
  const selectedLine = $derived(session.selectedLine);
  const selectedEntry = $derived(session.selectedEntry);

  onDestroy(session.destroy);
</script>

<svelte:head>
  <title>Kijk — {LESSON.title}</title>
</svelte:head>

<svelte:window
  onkeydown={session.handleKeydown}
  onclick={session.handleWindowClick}
  onresize={session.handleWindowResize}
  onscroll={session.handleWindowScroll}
/>

{#if session.loading}
  <LoadingScreen showNote={showLoadingNote} onDone={session.enterStudy} />
{:else}
  <section
    class={css({
      position: 'relative',
      zIndex: 1,
      minH: '100vh',
      display: 'flex',
      flexDirection: 'column',
      pb: '32px',
      animationName: 'screenIn',
      animationDuration: '280ms',
      animationTimingFunction: 'ease',
      animationFillMode: 'both',
      _motionReduce: {
        animationName: 'none'
      }
    })}
  >
    <TopBar
      title={LESSON.title}
      {meta}
      savedWords={session.savedWords}
      panelOpen={session.wordsPanelOpen}
      onNewVideo={openHome}
      onTogglePanel={session.toggleWordsPanel}
      onRemoveSaved={session.removeSaved}
    />

    <div
      class={css({
        w: 'min(1136px, 100%)',
        mx: 'auto',
        p: '16px 20px 0',
        display: 'flex',
        alignItems: 'flex-start',
        gap: '14px',
        _mobile: {
          p: '12px 12px 0',
          gap: '10px'
        },
        _narrow: {
          p: '9px 8px 0',
          gap: '7px'
        }
      })}
    >
      <main class={css({ flex: 1, minW: 0 })}>
        <Player
          playing={session.playing}
          time={session.currentTime}
          duration={DURATION}
          onToggle={session.togglePlayback}
          onSeek={session.handleSeek}
        />

        <TranscriptCard
          bind:this={transcriptCard}
          rate={session.rate}
          activeIdx={session.activeIdx}
          currentLine={session.currentLine}
          selectedIdx={session.selectedIdx}
          savedKeys={session.savedKeys}
          showJump={session.showJump}
          onSelectWord={session.selectWord}
          onSetRate={session.setRate}
          onJump={session.jumpToCurrent}
          onManualScroll={session.handleTranscriptScroll}
        />
      </main>

      <StopsRail
        stops={session.stops}
        firingIndex={session.firingIndex}
        freshIndex={session.freshIndex}
        canAddStop={session.canAddStop}
        onAdd={session.addStopAtCurrent}
        onReplay={session.replayStop}
        onRemove={session.removeStop}
      />
    </div>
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
    />
  {/if}

  <Toast message={session.toastMsg} />
{/if}

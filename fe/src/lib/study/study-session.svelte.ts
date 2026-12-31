import { SvelteSet } from 'svelte/reactivity';
import {
  applyLessonDictionary,
  buildLessonVocabulary,
  dictForWord,
  fetchCachedLesson,
  fetchDictionaryEntries,
  fetchLesson,
  fmtTimeMs,
  lemmaKey,
  MAX_STOPS,
  normalizeWord,
  saveDictionaryGloss,
  timeToToken,
  type DictionaryEntry,
  type Lesson,
  type SavedWord
} from '$lib/lesson';
import { MOBILE_BREAKPOINT, TIME_SAVE_INTERVAL_MS, TIME_SAVE_MIN_DELTA_S } from './constants';
import { createArrowSeekCoalescer } from './arrow-seek';
import { digitSlotFromEvent, isTypingTarget, spaceBelongsToFocusedControl } from './keyboard';
import { speakLessonWord } from './speech';
import { savedWordsStore } from './saved-words.svelte';
import { createEmptyReview } from './spaced-repetition';
import { createEmptyStops, createEmptyStudyState, loadStudyState, saveStudyState } from './storage';
import type {
  PlayerState,
  StopSlot,
  StoredStudyState,
  StudySession,
  StudyView,
  WordCardPosition
} from './types';
import { computeWordCardPosition } from './word-card-position';

export type { StudySession } from './types';

export function createStudySession(view: StudyView): StudySession {
  let loading = $state(false);
  let loadError = $state<string | null>(null);
  let loadGeneration = $state(0);
  let lesson = $state<Lesson | null>(null);
  let lessonDictionary = $state<Record<string, DictionaryEntry>>({});

  let initialTime = $state(0);
  let currentTime = $state(0);
  let playerReady = false;
  let pendingSeekTime: number | null = null;
  let pendingResumeTime: number | null = null;
  let resumeLockTarget: number | null = null;
  let resumeLockUntil = 0;
  let lastSavedTime = 0;
  let lastTimeSaveAt = 0;
  let playerState: PlayerState = 'unstarted';
  let rate = $state(1);
  let activeIdx = $state(-1);
  let currentLine = $state(-1);
  let selectedIdx = $state(-1);
  let wordsModalOpen = $state(false);
  let autoScroll = true;
  let showJump = $state(false);
  let stops = $state<StopSlot[]>(createEmptyStops());
  let toastMsg = $state('');
  let freshIndex = $state(-1);
  let firingIndex = $state(-1);
  let cardPos = $state<WordCardPosition | null>(null);

  let selectedEl: HTMLElement | null = null;
  let suppressScrollOnce = false;
  let suppressCardCloseOnPlay = false;
  let enterRequested = false;
  let pendingStudyState: StoredStudyState = createEmptyStudyState();
  let activeVideoId = '';
  let activeLanguageCode = '';
  let rafId: number | undefined;
  let initialScrollRafId: number | undefined;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let snippetTimer: ReturnType<typeof setTimeout> | undefined;
  let freshTimer: ReturnType<typeof setTimeout> | undefined;
  let firingTimer: ReturnType<typeof setTimeout> | undefined;

  const selectedToken = $derived(
    lesson && selectedIdx >= 0 ? lesson.tokens[selectedIdx] : undefined
  );
  const selectedLine = $derived(
    lesson && selectedToken ? lesson.lines[selectedToken.line] : undefined
  );
  const selectedEntry = $derived(
    selectedToken && lesson
      ? dictForWord(selectedToken.w, lesson.languageCode, lessonDictionary)
      : undefined
  );
  const vocab = $derived(lesson ? buildLessonVocabulary(lesson, lessonDictionary) : null);
  const vocabKeys = $derived(new SvelteSet(vocab?.words.map((word) => word.key) ?? []));
  const lessonLanguageCode = $derived(lesson?.languageCode ?? '');
  const savedWords = $derived(
    savedWordsStore.words.filter(
      (item) => item.languageCode === lessonLanguageCode && vocabKeys.has(item.key)
    )
  );
  const savedKeys = $derived(new SvelteSet(savedWords.map((item) => item.key)));

  const arrowSeeker = createArrowSeekCoalescer((targetSeconds) => {
    if (playerState !== 'playing') view.playerPause();
    seekTo(targetSeconds);
  });

  function startLoading(videoId: string, languageCode: string, showLoading = false) {
    persistState(liveCurrentTime());
    arrowSeeker.reset();
    clearTimeout(snippetTimer);
    playerReady = false;
    pendingSeekTime = null;
    pendingResumeTime = null;
    resumeLockTarget = null;
    resumeLockUntil = 0;
    playerState = 'unstarted';

    const generation = ++loadGeneration;
    activeVideoId = videoId;
    activeLanguageCode = languageCode;
    loading = showLoading;
    loadError = null;
    lesson = null;
    enterRequested = false;

    if (showLoading) {
      void loadUncachedLesson(videoId, languageCode, generation);
      return;
    }
    void checkCacheAndLoad(videoId, languageCode, generation);
  }

  async function fetchHydratedLesson(
    nextLesson: Lesson,
    generation: number
  ): Promise<{
    entries: Record<string, DictionaryEntry>;
    storedState: StoredStudyState;
  } | null> {
    const [entries, storedState] = await Promise.all([
      fetchLessonDictionary(nextLesson),
      loadStudyState(nextLesson.videoId, nextLesson.languageCode, nextLesson.duration)
    ]);
    if (generation !== loadGeneration) return null;

    applyLessonDictionary(nextLesson, entries);
    return { entries, storedState };
  }

  function handleLoadFailure(error: unknown, generation: number) {
    if (generation !== loadGeneration) return;
    loading = true;
    loadError = error instanceof Error ? error.message : 'Could not load this lesson.';
  }

  async function checkCacheAndLoad(videoId: string, languageCode: string, generation: number) {
    try {
      const cachedLesson = await fetchCachedLesson(videoId, languageCode);
      if (generation !== loadGeneration) return;

      if (cachedLesson) {
        const hydrated = await fetchHydratedLesson(cachedLesson, generation);
        if (hydrated) beginStudy(cachedLesson, hydrated.entries, hydrated.storedState);
        return;
      }

      loading = true;
      void loadUncachedLesson(videoId, languageCode, generation);
    } catch (error) {
      handleLoadFailure(error, generation);
    }
  }

  async function loadUncachedLesson(videoId: string, languageCode: string, generation: number) {
    try {
      const result = await fetchLesson(videoId, languageCode);
      if (generation !== loadGeneration) return;

      const hydrated = await fetchHydratedLesson(result, generation);
      if (!hydrated) return;

      lesson = result;
      lessonDictionary = hydrated.entries;
      pendingStudyState = hydrated.storedState;
      loading = true;
      if (enterRequested) beginStudy(result, hydrated.entries, hydrated.storedState);
    } catch (error) {
      handleLoadFailure(error, generation);
    }
  }

  function retryLoading() {
    if (!activeVideoId) return;
    startLoading(activeVideoId, activeLanguageCode, true);
  }

  function requestEnterStudy() {
    if (loadError) return;
    if (!lesson) {
      enterRequested = true;
      return;
    }
    beginStudy();
  }

  function readPlayerTime(): number | null {
    const reported = view.playerCurrentTime();
    if (reported === null || !Number.isFinite(reported)) return null;

    if (resumeLockTarget !== null) {
      const reachedResumeTarget = Math.abs(reported - resumeLockTarget) <= 1.5;
      const lockExpired = performance.now() > resumeLockUntil;
      if (reachedResumeTarget || lockExpired) {
        resumeLockTarget = null;
        resumeLockUntil = 0;
      } else {
        // Ignore transient pre-seek 0s readings while YouTube finishes seeking to the saved timestamp.
        return null;
      }
    }

    return reported;
  }

  function liveCurrentTime() {
    const canTrustPlayerTime =
      playerReady && (playerState === 'playing' || playerState === 'paused');
    if (!canTrustPlayerTime) return currentTime;
    return readPlayerTime() ?? currentTime;
  }

  function persistState(timeOverride?: number) {
    if (!lesson || !activeVideoId || !activeLanguageCode) return;

    const time = timeOverride ?? currentTime;
    void saveStudyState(
      activeVideoId,
      activeLanguageCode,
      {
        stops,
        currentTime: time
      },
      lesson.duration
    );
    lastSavedTime = time;
    lastTimeSaveAt = performance.now();
  }

  function maybePersistTime() {
    const now = performance.now();
    if (now - lastTimeSaveAt < TIME_SAVE_INTERVAL_MS) return;
    if (Math.abs(currentTime - lastSavedTime) < TIME_SAVE_MIN_DELTA_S) return;
    persistState(currentTime);
  }

  async function fetchLessonDictionary(
    currentLesson: Lesson
  ): Promise<Record<string, DictionaryEntry>> {
    const uniqueWords: string[] = [];
    const seen: Record<string, true> = Object.create(null);
    for (const token of currentLesson.tokens) {
      const normalized = normalizeWord(token.w, currentLesson.languageCode);
      if (!normalized || seen[normalized]) continue;
      seen[normalized] = true;
      uniqueWords.push(normalized);
    }

    return fetchDictionaryEntries(currentLesson.languageCode, uniqueWords);
  }

  function beginStudy(
    readyLesson: Lesson | null = lesson,
    readyDictionary: Record<string, DictionaryEntry> = lessonDictionary,
    stored: StoredStudyState = pendingStudyState
  ) {
    enterRequested = false;
    closeCard();
    wordsModalOpen = false;
    stops = stored.stops;
    playerReady = false;
    pendingSeekTime = null;
    pendingResumeTime = stored.currentTime > 0 ? stored.currentTime : null;
    resumeLockTarget = null;
    resumeLockUntil = 0;
    playerState = 'unstarted';
    arrowSeeker.reset();
    if (initialScrollRafId !== undefined) cancelAnimationFrame(initialScrollRafId);
    initialScrollRafId = undefined;
    rate = 1;
    initialTime = stored.currentTime;
    currentTime = stored.currentTime;
    lastSavedTime = stored.currentTime;
    lastTimeSaveAt = performance.now();
    activeIdx = -1;
    currentLine = -1;
    selectedIdx = -1;
    selectedEl = null;
    cardPos = null;
    autoScroll = true;
    suppressScrollOnce = false;
    suppressCardCloseOnPlay = false;
    showJump = false;
    toastMsg = '';
    loadError = null;
    // Set lesson/dictionary together with initialTime so Player mounts with the restored timestamp.
    lesson = readyLesson;
    lessonDictionary = readyDictionary;
    loading = false;

    updateAt(stored.currentTime);
    if (stored.currentTime > 0 && currentLine >= 0) {
      const restoredLine = currentLine;
      // Wait one frame for TranscriptCard to mount after loading flips to false.
      initialScrollRafId = requestAnimationFrame(() => {
        initialScrollRafId = undefined;
        scrollToLine(restoredLine, false);
      });
    }
    if (rafId === undefined) rafId = requestAnimationFrame(tick);
  }

  function updateAt(time: number) {
    if (!Number.isFinite(time) || !lesson) return;

    currentTime = Math.max(0, time);
    const idx = timeToToken(lesson.tokens, currentTime);
    if (idx < 0) return;

    const token = lesson.tokens[idx];
    const ms = currentTime * 1000;
    const isWithinWord = ms >= token.s * 1000 && ms < token.e * 1000;
    activeIdx = isWithinWord ? idx : -1;

    const changedLine = token.line !== currentLine;
    if (!changedLine) return;

    currentLine = token.line;
    const shouldFollow = autoScroll && !suppressScrollOnce;
    if (shouldFollow) scrollToLine(token.line, true);
    suppressScrollOnce = false;
  }

  function scrollToLine(line: number, smooth: boolean) {
    if (line < 0) return;
    view.scrollTranscriptToLine(line, smooth);
    showJump = false;
  }

  function tick() {
    const isActivePlayback = playerState === 'playing' || playerState === 'paused';
    const shouldPollPlayer = !loading && lesson !== null && playerReady && isActivePlayback;
    if (shouldPollPlayer) {
      const reported = readPlayerTime();
      if (reported !== null) {
        updateAt(reported);
        maybePersistTime();
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function clampToDuration(time: number): number {
    const duration = lesson?.duration ?? 0;
    if (duration <= 0) return Math.max(0, time);
    return Math.max(0, Math.min(duration, time));
  }

  function seekTo(time: number) {
    const target = clampToDuration(time);
    const isUnstartedOrCued = playerState === 'unstarted' || playerState === 'cued';

    pendingResumeTime = isUnstartedOrCued && target > 0 ? target : null;
    resumeLockTarget = null;
    resumeLockUntil = 0;
    currentTime = target;
    updateAt(target);
    if (playerReady) {
      pendingSeekTime = null;
      view.playerSeekTo(target);
    } else {
      pendingSeekTime = target;
    }
    persistState(target);
  }

  function pausePlayback() {
    view.playerPause();
  }

  function seekBySeconds(deltaSeconds: number) {
    closeCard();
    arrowSeeker.stepBy(deltaSeconds, liveCurrentTime());
  }

  function handlePlayerReady() {
    playerReady = true;
    if (rate !== 1) view.playerSetRate(rate);
    if (pendingSeekTime !== null) {
      const target = pendingSeekTime;
      pendingSeekTime = null;
      pendingResumeTime = null;
      view.playerSeekTo(target);
      return;
    }

    if (pendingResumeTime !== null) {
      view.playerSeekTo(pendingResumeTime);
    }
  }

  function handlePlayerState(state: PlayerState) {
    playerState = state;

    if (state === 'playing') {
      if (pendingResumeTime !== null) {
        const resumeTarget = pendingResumeTime;
        pendingResumeTime = null;
        const reported = view.playerCurrentTime();
        const driftedFromResume = reported === null || Math.abs(reported - resumeTarget) > 1.5;
        if (driftedFromResume) {
          resumeLockTarget = resumeTarget;
          resumeLockUntil = performance.now() + 1500;
          view.playerSeekTo(resumeTarget);
        }
      }

      if (suppressCardCloseOnPlay) {
        suppressCardCloseOnPlay = false;
      } else {
        closeCard();
      }
      return;
    }

    if (state === 'paused') {
      if (playerReady) {
        const reported = readPlayerTime();
        if (reported !== null) updateAt(reported);
      }
      persistState(currentTime);
      return;
    }

    if (state === 'ended') {
      pendingResumeTime = null;
      resumeLockTarget = null;
      resumeLockUntil = 0;
      closeCard();
      persistState(0);
      toast('End of video');
    }
  }

  function handlePageHide() {
    persistState(liveCurrentTime());
  }

  function handleVisibilityChange() {
    if (document.visibilityState === 'hidden') {
      persistState(liveCurrentTime());
    }
  }

  function setRate(next: number) {
    rate = next;
    view.playerSetRate(next);
  }

  function saveStopAt(slot: number, time: number) {
    if (slot < 0 || slot >= MAX_STOPS) return;

    const clamped = clampToDuration(time);
    const rounded = Math.round(clamped * 1000) / 1000;
    stops[slot] = rounded;
    persistState();

    freshIndex = slot;
    clearTimeout(freshTimer);
    freshTimer = setTimeout(() => {
      freshIndex = -1;
    }, 400);
    toast(`Stop ${slot} saved at ${fmtTimeMs(rounded)}`);
  }

  function positionCard() {
    if (selectedIdx < 0 || !selectedEl) return;

    const cardHeight = view.wordCardHeight();
    if (cardHeight === null) return;

    cardPos = computeWordCardPosition(selectedEl.getBoundingClientRect(), cardHeight, {
      width: window.innerWidth,
      height: window.innerHeight
    });
  }

  function closeCard() {
    if (selectedIdx < 0) return;
    selectedIdx = -1;
    selectedEl = null;
    cardPos = null;
  }

  function toast(message: string) {
    toastMsg = message;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastMsg = '';
    }, 1900);
  }

  function selectWord(index: number, element: HTMLElement) {
    const token = lesson?.tokens[index];
    if (!token) return;

    selectedIdx = index;
    selectedEl = element;
    wordsModalOpen = false;

    // Seeking to the word must not jump the transcript away from it.
    suppressScrollOnce = true;
    seekTo(token.s + 0.012);
    view.playerPause();
    suppressScrollOnce = false;

    cardPos = null;
    requestAnimationFrame(positionCard);
  }

  function handleTranscriptScroll() {
    if (currentLine < 0) return;
    autoScroll = false;
    showJump = true;
  }

  function jumpToCurrent() {
    autoScroll = true;
    showJump = false;
    scrollToLine(currentLine, true);
  }

  function triggerStop(slot: number) {
    if (slot < 0 || slot >= MAX_STOPS) return;

    const time = stops[slot];
    if (time === null || time === undefined) {
      saveStopAt(slot, liveCurrentTime());
      return;
    }

    closeCard();
    wordsModalOpen = false;
    autoScroll = true;
    showJump = false;
    seekTo(time);
    view.playerPlay();

    firingIndex = slot;
    clearTimeout(firingTimer);
    firingTimer = setTimeout(() => {
      firingIndex = -1;
    }, 700);
  }

  function clearStop(slot: number) {
    if (slot < 0 || slot >= MAX_STOPS) return;
    const time = stops[slot];
    if (time === null || time === undefined) return;

    stops[slot] = null;
    if (freshIndex === slot) freshIndex = -1;
    if (firingIndex === slot) firingIndex = -1;
    persistState();
    toast(`Stop ${slot} cleared`);
  }

  function toggleWordsModal() {
    wordsModalOpen = !wordsModalOpen;
  }

  function handleWindowResize() {
    if (selectedIdx >= 0) positionCard();
  }

  function handleWindowScroll() {
    const hasOpenCardOnDesktop = selectedIdx >= 0 && window.innerWidth > MOBILE_BREAKPOINT;
    if (hasOpenCardOnDesktop) positionCard();
  }

  function handleWindowClick(event: MouseEvent) {
    const target = event.target as HTMLElement | null;
    if (!target) return;

    const clickedWordsUi = target.closest('[data-words-modal], [data-words-btn]');
    if (!clickedWordsUi) wordsModalOpen = false;

    const clickedCard = view.wordCardContains(target);
    const clickedWord = target.closest('[data-word]');
    if (!clickedCard && !clickedWord) closeCard();
  }

  function handleKeydown(event: KeyboardEvent) {
    if (loading || !lesson) return;

    const isSpaceKey = event.code === 'Space' || event.key === ' ';
    const hasCommandModifier = event.ctrlKey || event.metaKey || event.altKey;
    const isPlayPauseShortcut = isSpaceKey && !hasCommandModifier && !event.shiftKey;
    if (isPlayPauseShortcut) {
      if (event.repeat || spaceBelongsToFocusedControl(event.target)) return;
      event.preventDefault();
      togglePlayback();
      return;
    }

    // Held arrow keys repeat keydown events, so each repeat seeks another second.
    const isArrowKey = event.key === 'ArrowLeft' || event.key === 'ArrowRight';
    const isPlainArrowKey = isArrowKey && !hasCommandModifier && !event.shiftKey;
    if (isPlainArrowKey) {
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      const deltaSeconds = event.key === 'ArrowRight' ? 1 : -1;
      seekBySeconds(deltaSeconds);
      return;
    }

    const slot = digitSlotFromEvent(event);
    const isStopShortcut = slot !== null && !event.repeat && !hasCommandModifier;
    if (isStopShortcut) {
      if (isTypingTarget(event.target)) return;
      event.preventDefault();
      if (event.shiftKey) {
        clearStop(slot);
      } else {
        triggerStop(slot);
      }
      return;
    }

    if (event.repeat || event.key !== 'Escape') return;

    if (wordsModalOpen) {
      wordsModalOpen = false;
    } else {
      closeCard();
    }
  }

  function togglePlayback() {
    if (playerState === 'playing') {
      view.playerPause();
    } else {
      view.playerPlay();
    }
  }

  function speakText(text: string) {
    if (!text) return;
    const started = speakLessonWord(text, lesson?.languageCode);
    if (!started) toast('Audio is not available in this preview.');
  }

  function speakWord() {
    if (!selectedToken) return;
    speakText(selectedToken.w);
  }

  function jumpToTime(seconds: number) {
    closeCard();
    wordsModalOpen = false;
    autoScroll = true;
    showJump = false;
    seekTo(seconds);
    view.playerPlay();
  }

  function replayClip() {
    const token = selectedToken;
    if (!token) return;

    try {
      const effectiveRate = Math.max(0.5, rate);
      const rawDuration = Math.max(850, Math.min(1700, (token.e - token.s) * 1000 + 380));
      const waitMs = rawDuration / effectiveRate;

      suppressScrollOnce = true;
      seekTo(token.s);
      suppressCardCloseOnPlay = true;
      view.playerPlay();
      suppressScrollOnce = false;

      clearTimeout(snippetTimer);
      snippetTimer = setTimeout(() => {
        suppressCardCloseOnPlay = false;
        pausePlayback();
      }, waitMs);
    } catch {
      speakWord();
    }
  }

  function toggleSaveWord(item: SavedWord) {
    const added = savedWordsStore.toggle(item);
    toast(added ? `Saved “${item.word}” to your words` : `Removed “${item.word}”`);
  }

  function toggleSave() {
    const token = selectedToken;
    if (!token || !lesson) return;

    const entry = dictForWord(token.w, lesson.languageCode, lessonDictionary);
    const key = lemmaKey(token.w, lesson.languageCode, lessonDictionary);
    token.lemma = key;

    const displayWord = token.display ?? token.w;
    toggleSaveWord({
      key,
      word: displayWord,
      gloss: entry.g,
      languageCode: lesson.languageCode,
      review: createEmptyReview()
    });
  }

  function removeSaved(key: string) {
    if (!lesson) return;
    savedWordsStore.remove(lesson.languageCode, key);
  }

  function editGloss(gloss: string) {
    const token = selectedToken;
    if (!token || !lesson) return;

    const trimmed = gloss.trim();
    if (!trimmed) return;

    const language = lesson.languageCode;
    const word = normalizeWord(token.w, language);
    const existing = dictForWord(token.w, language, lessonDictionary);
    lessonDictionary = {
      ...lessonDictionary,
      [word]: { ...existing, g: trimmed }
    };

    const key = lemmaKey(token.w, language, lessonDictionary);
    savedWordsStore.updateGloss(language, key, trimmed);
    void saveDictionaryGloss(language, word, trimmed);
    toast(`Translation for “${token.w}” updated`);
  }

  function destroy() {
    persistState(liveCurrentTime());
    loadGeneration++;
    activeVideoId = '';
    activeLanguageCode = '';
    playerReady = false;
    pendingSeekTime = null;
    pendingResumeTime = null;
    resumeLockTarget = null;
    resumeLockUntil = 0;
    if (rafId !== undefined) cancelAnimationFrame(rafId);
    rafId = undefined;
    if (initialScrollRafId !== undefined) cancelAnimationFrame(initialScrollRafId);
    initialScrollRafId = undefined;
    arrowSeeker.reset();
    clearTimeout(toastTimer);
    clearTimeout(snippetTimer);
    clearTimeout(freshTimer);
    clearTimeout(firingTimer);
  }

  return {
    get loading() {
      return loading;
    },
    get loadError() {
      return loadError;
    },
    get loadGeneration() {
      return loadGeneration;
    },
    get lesson() {
      return lesson;
    },
    get duration() {
      return lesson?.duration ?? 0;
    },
    get initialTime() {
      return initialTime;
    },
    get currentTime() {
      return currentTime;
    },
    get rate() {
      return rate;
    },
    get activeIdx() {
      return activeIdx;
    },
    get currentLine() {
      return currentLine;
    },
    get selectedIdx() {
      return selectedIdx;
    },
    get wordsModalOpen() {
      return wordsModalOpen;
    },
    get showJump() {
      return showJump;
    },
    get stops() {
      return stops;
    },
    get savedWords() {
      return savedWords;
    },
    get toastMsg() {
      return toastMsg;
    },
    get freshIndex() {
      return freshIndex;
    },
    get firingIndex() {
      return firingIndex;
    },
    get cardPos() {
      return cardPos;
    },
    get selectedToken() {
      return selectedToken;
    },
    get selectedLine() {
      return selectedLine;
    },
    get selectedEntry() {
      return selectedEntry;
    },
    get savedKeys() {
      return savedKeys;
    },
    get vocab() {
      return vocab;
    },
    startLoading,
    retryLoading,
    requestEnterStudy,
    handlePlayerReady,
    handlePlayerState,
    handlePageHide,
    handleVisibilityChange,
    destroy,
    setRate,
    selectWord,
    closeCard,
    handleTranscriptScroll,
    jumpToCurrent,
    triggerStop,
    clearStop,
    toggleWordsModal,
    handleWindowResize,
    handleWindowScroll,
    handleWindowClick,
    handleKeydown,
    speakWord,
    speakText,
    replayClip,
    jumpToTime,
    toggleSave,
    toggleSaveWord,
    removeSaved,
    editGloss
  };
}

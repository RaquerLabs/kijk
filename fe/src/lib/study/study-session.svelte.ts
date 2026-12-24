import { SvelteSet } from 'svelte/reactivity';
import {
  dictForWord,
  fetchCachedLesson,
  fetchLesson,
  fmtTimeMs,
  MAX_STOPS,
  timeToToken,
  type DictionaryEntry,
  type Lesson,
  type LessonLine,
  type SavedWord,
  type Token
} from '$lib/lesson';
import { loadStudyState, saveStudyState } from './storage';
import type { PlayerState, StudyView, WordCardPosition } from './types';

const MOBILE_BREAKPOINT = 720;
const CARD_WIDTH = 372;
const CARD_GAP = 13;
const VIEWPORT_MARGIN = 10;
const ARROW_MIN_LEFT = 18;
const ARROW_MAX_LEFT = CARD_WIDTH - 26;
const ARROW_SEEK_CHAIN_MS = 500;
const ARROW_SEEK_INTERVAL_MS = 160;
const TIME_SAVE_INTERVAL_MS = 1000;
const TIME_SAVE_MIN_DELTA_S = 0.25;

export interface StudySession {
  readonly loading: boolean;
  readonly loadError: string | null;
  readonly loadGeneration: number;
  readonly lesson: Lesson | null;
  readonly duration: number;
  readonly initialTime: number;
  readonly currentTime: number;
  readonly rate: number;
  readonly activeIdx: number;
  readonly currentLine: number;
  readonly selectedIdx: number;
  readonly wordsModalOpen: boolean;
  readonly showJump: boolean;
  readonly stops: number[];
  readonly savedWords: SavedWord[];
  readonly toastMsg: string;
  readonly freshIndex: number;
  readonly firingIndex: number;
  readonly cardPos: WordCardPosition | null;
  readonly selectedToken: Token | undefined;
  readonly selectedLine: LessonLine | undefined;
  readonly selectedEntry: DictionaryEntry | undefined;
  readonly savedKeys: Set<string>;
  readonly canAddStop: boolean;

  startLoading(videoId: string, languageCode: string, showLoading?: boolean): void;
  retryLoading(): void;
  requestEnterStudy(): void;
  handlePlayerReady(): void;
  handlePlayerState(state: PlayerState): void;
  handlePageHide(): void;
  handleVisibilityChange(): void;
  destroy(): void;
  setRate(next: number): void;
  selectWord(index: number, element: HTMLElement): void;
  closeCard(): void;
  handleTranscriptScroll(): void;
  jumpToCurrent(): void;
  addStopAtCurrent(): void;
  replayStop(index: number): void;
  removeStop(index: number): void;
  toggleWordsModal(): void;
  handleWindowResize(): void;
  handleWindowScroll(): void;
  handleWindowClick(event: MouseEvent): void;
  handleKeydown(event: KeyboardEvent): void;
  speakWord(): void;
  replayClip(): void;
  toggleSave(): void;
  removeSaved(key: string): void;
}

export function createStudySession(view: StudyView): StudySession {
  let loading = $state(false);
  let loadError = $state<string | null>(null);
  let loadGeneration = $state(0);
  let lesson = $state<Lesson | null>(null);

  let initialTime = $state(0);
  let currentTime = $state(0);
  let playerReady = false;
  let pendingSeekTime: number | null = null;
  let lastSavedTime = 0;
  let lastTimeSaveAt = 0;
  let playerState: PlayerState = 'unstarted';
  let arrowSeekTarget: number | null = null;
  let arrowSeekAt = 0;
  let arrowSeekLastSentAt = 0;
  let arrowSeekTimer: ReturnType<typeof setTimeout> | undefined;
  let rate = $state(1);
  let activeIdx = $state(-1);
  let currentLine = $state(-1);
  let selectedIdx = $state(-1);
  let wordsModalOpen = $state(false);
  let autoScroll = true;
  let showJump = $state(false);
  let stops = $state<number[]>([]);
  const savedWords = $state<SavedWord[]>([]);
  let toastMsg = $state('');
  let freshIndex = $state(-1);
  let firingIndex = $state(-1);
  let cardPos = $state<WordCardPosition | null>(null);

  let selectedEl: HTMLElement | null = null;
  let suppressScrollOnce = false;
  let suppressCardCloseOnPlay = false;
  let enterRequested = false;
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
  const selectedEntry = $derived(selectedToken ? dictForWord(selectedToken.w) : undefined);
  const savedKeys = $derived(new SvelteSet(savedWords.map((item) => item.key)));

  function startLoading(videoId: string, languageCode: string, showLoading = false) {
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

  async function checkCacheAndLoad(videoId: string, languageCode: string, generation: number) {
    try {
      const cachedLesson = await fetchCachedLesson(videoId, languageCode);
      if (generation !== loadGeneration) return;

      if (cachedLesson) {
        lesson = cachedLesson;
        beginStudy();
        return;
      }

      loading = true;
      void loadUncachedLesson(videoId, languageCode, generation);
    } catch (error) {
      if (generation !== loadGeneration) return;
      loading = true;
      loadError = error instanceof Error ? error.message : 'Could not load this lesson.';
    }
  }

  async function loadUncachedLesson(videoId: string, languageCode: string, generation: number) {
    try {
      const result = await fetchLesson(videoId, languageCode);
      if (generation !== loadGeneration) return;

      lesson = result;
      loading = true;
      if (enterRequested) beginStudy();
    } catch (error) {
      if (generation !== loadGeneration) return;
      loading = true;
      loadError = error instanceof Error ? error.message : 'Could not load this lesson.';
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

  function liveCurrentTime() {
    const canTrustPlayerTime =
      playerReady && (playerState === 'playing' || playerState === 'paused');
    return canTrustPlayerTime ? view.playerCurrentTime() : currentTime;
  }

  function persistState(timeOverride?: number) {
    if (!lesson || !activeVideoId || !activeLanguageCode) return;

    const time = timeOverride ?? currentTime;
    saveStudyState(
      activeVideoId,
      activeLanguageCode,
      {
        savedWords,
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

  function beginStudy() {
    const stored = loadStudyState(activeVideoId, activeLanguageCode, lesson?.duration ?? 0);

    enterRequested = false;
    closeCard();
    wordsModalOpen = false;
    stops = stored.stops;
    savedWords.splice(0, savedWords.length, ...stored.savedWords);
    playerReady = false;
    pendingSeekTime = null;
    playerState = 'unstarted';
    arrowSeekTarget = null;
    arrowSeekLastSentAt = 0;
    clearTimeout(arrowSeekTimer);
    arrowSeekTimer = undefined;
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
    if (
      !loading &&
      lesson &&
      playerReady &&
      (playerState === 'playing' || playerState === 'paused')
    ) {
      updateAt(view.playerCurrentTime());
      maybePersistTime();
    }
    rafId = requestAnimationFrame(tick);
  }

  function seekTo(time: number) {
    const maxDuration = lesson?.duration ?? 0;
    const target = maxDuration > 0 ? Math.max(0, Math.min(maxDuration, time)) : Math.max(0, time);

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
    const playerTime = liveCurrentTime();
    const now = performance.now();
    const hasRecentArrowSeek = arrowSeekTarget !== null && now - arrowSeekAt < ARROW_SEEK_CHAIN_MS;
    const chainedTarget = hasRecentArrowSeek ? arrowSeekTarget : null;
    const baseTime = chainedTarget ?? playerTime;
    arrowSeekTarget = Math.max(0, baseTime + deltaSeconds);
    arrowSeekAt = now;
    closeCard();

    if (arrowSeekTimer !== undefined) return;

    const elapsedSinceSend = now - arrowSeekLastSentAt;
    if (elapsedSinceSend >= ARROW_SEEK_INTERVAL_MS) {
      sendArrowSeek();
      return;
    }

    // Coalesce held-key repeats: YouTube drops seek/cue calls sent closer than its load latency.
    arrowSeekTimer = setTimeout(() => {
      arrowSeekTimer = undefined;
      sendArrowSeek();
    }, ARROW_SEEK_INTERVAL_MS - elapsedSinceSend);
  }

  function sendArrowSeek() {
    if (arrowSeekTarget === null) return;
    arrowSeekLastSentAt = performance.now();
    if (playerState !== 'playing') view.playerPause();
    seekTo(arrowSeekTarget);
  }

  function handlePlayerReady() {
    playerReady = true;
    if (rate !== 1) view.playerSetRate(rate);
    if (pendingSeekTime !== null) {
      const target = pendingSeekTime;
      pendingSeekTime = null;
      view.playerSeekTo(target);
    }
  }

  function handlePlayerState(state: PlayerState) {
    playerState = state;

    if (state === 'playing') {
      if (suppressCardCloseOnPlay) {
        suppressCardCloseOnPlay = false;
      } else {
        closeCard();
      }
      return;
    }

    if (state === 'paused') {
      if (playerReady) updateAt(view.playerCurrentTime());
      persistState(currentTime);
      return;
    }

    if (state === 'ended') {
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

  function addStopAt(time: number) {
    if (stops.length >= MAX_STOPS) {
      toast('Maximum of 10 stop points');
      return;
    }

    const maxDuration = lesson?.duration ?? 0;
    const clamped = maxDuration > 0 ? Math.max(0, Math.min(maxDuration, time)) : Math.max(0, time);
    const rounded = Math.round(clamped * 1000) / 1000;
    stops.push(rounded);
    persistState();

    const index = stops.length - 1;
    freshIndex = index;
    clearTimeout(freshTimer);
    freshTimer = setTimeout(() => {
      freshIndex = -1;
    }, 400);
    toast(`Stop ${index} added at ${fmtTimeMs(rounded)}`);
  }

  function positionCard() {
    if (selectedIdx < 0 || !selectedEl) return;

    const isMobile = window.innerWidth <= MOBILE_BREAKPOINT;
    if (isMobile) {
      cardPos = null;
      return;
    }

    const cardHeight = view.wordCardHeight();
    if (cardHeight === null) return;

    const wordRect = selectedEl.getBoundingClientRect();
    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    const fitsBelow = wordRect.bottom + CARD_GAP + cardHeight <= viewportHeight - VIEWPORT_MARGIN;
    const fitsAbove = wordRect.top - CARD_GAP - cardHeight >= VIEWPORT_MARGIN;
    const placeBelow = fitsBelow || !fitsAbove;

    const rawTop = placeBelow ? wordRect.bottom + CARD_GAP : wordRect.top - CARD_GAP - cardHeight;
    const top = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawTop, viewportHeight - cardHeight - VIEWPORT_MARGIN)
    );

    const wordCenterX = wordRect.left + wordRect.width / 2;
    const rawLeft = wordCenterX - CARD_WIDTH / 2;
    const left = Math.max(
      VIEWPORT_MARGIN,
      Math.min(rawLeft, viewportWidth - CARD_WIDTH - VIEWPORT_MARGIN)
    );
    const arrowLeft = Math.max(ARROW_MIN_LEFT, Math.min(ARROW_MAX_LEFT, wordCenterX - left - 7));

    cardPos = { left, top, arrowLeft, above: !placeBelow };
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

  function addStopAtCurrent() {
    addStopAt(liveCurrentTime());
  }

  function removeStop(index: number) {
    const time = stops[index];
    if (time === undefined) return;

    stops.splice(index, 1);
    freshIndex = -1;
    firingIndex = -1;
    persistState();
    toast(`Stop removed · ${fmtTimeMs(time)}`);
  }

  function replayStop(index: number) {
    const time = stops[index];
    if (time === undefined) return;

    closeCard();
    wordsModalOpen = false;
    autoScroll = true;
    showJump = false;
    seekTo(time);
    view.playerPlay();

    firingIndex = index;
    clearTimeout(firingTimer);
    firingTimer = setTimeout(() => {
      firingIndex = -1;
    }, 700);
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
    const isAddStopShortcut = event.ctrlKey && !event.altKey && !event.metaKey && isSpaceKey;
    if (isAddStopShortcut) {
      if (event.repeat) return;
      event.preventDefault();
      addStopAtCurrent();
      return;
    }

    const hasCommandModifier = event.ctrlKey || event.metaKey || event.altKey;
    const isPlayPauseShortcut = isSpaceKey && !hasCommandModifier;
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

    const isPlainDigit =
      !event.repeat &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey &&
      /^[0-9]$/.test(event.key);
    if (isPlainDigit) {
      const index = Number(event.key);
      if (index < stops.length) {
        event.preventDefault();
        replayStop(index);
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

  function isTypingTarget(target: EventTarget | null) {
    if (!(target instanceof Element)) return false;
    return target.closest('input, textarea, select, [contenteditable="true"]') !== null;
  }

  function spaceBelongsToFocusedControl(target: EventTarget | null) {
    if (isTypingTarget(target)) return true;
    if (!(target instanceof Element)) return false;

    // Word buttons keep focus after a click; space must resume playback, not reopen the word.
    if (target.closest('[data-word]')) return false;

    return target.closest('button, a, summary, [role="button"]') !== null;
  }

  function togglePlayback() {
    if (playerState === 'playing') {
      view.playerPause();
    } else {
      view.playerPlay();
    }
  }

  function speakWord() {
    const token = selectedToken;
    if (!token) return;

    if (!('speechSynthesis' in window)) {
      toast('Audio is not available in this preview.');
      return;
    }

    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(token.w);
      utterance.lang = 'nl-NL';
      utterance.rate = 0.85;

      const voices = window.speechSynthesis.getVoices ? window.speechSynthesis.getVoices() : [];
      const dutchVoice = voices.find((voice) => voice.lang?.toLowerCase().startsWith('nl'));
      if (dutchVoice) utterance.voice = dutchVoice;

      window.speechSynthesis.speak(utterance);
    } catch {
      toast('Audio is not available in this preview.');
    }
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

  function toggleSave() {
    const token = selectedToken;
    if (!token) return;

    const entry = dictForWord(token.w);
    const key = token.lemma;
    const existingIndex = savedWords.findIndex((item) => item.key === key);

    if (existingIndex >= 0) {
      savedWords.splice(existingIndex, 1);
      persistState();
      toast(`Removed “${token.w}”`);
      return;
    }

    savedWords.push({ key, word: token.w, gloss: entry.g });
    persistState();
    toast(`Saved “${token.w}” to your words`);
  }

  function removeSaved(key: string) {
    const existingIndex = savedWords.findIndex((item) => item.key === key);
    if (existingIndex >= 0) {
      savedWords.splice(existingIndex, 1);
      persistState();
    }
  }

  function destroy() {
    persistState(liveCurrentTime());
    loadGeneration++;
    activeVideoId = '';
    activeLanguageCode = '';
    playerReady = false;
    pendingSeekTime = null;
    if (rafId !== undefined) cancelAnimationFrame(rafId);
    rafId = undefined;
    if (initialScrollRafId !== undefined) cancelAnimationFrame(initialScrollRafId);
    initialScrollRafId = undefined;
    clearTimeout(arrowSeekTimer);
    arrowSeekTimer = undefined;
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
    get canAddStop() {
      return stops.length < MAX_STOPS;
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
    addStopAtCurrent,
    replayStop,
    removeStop,
    toggleWordsModal,
    handleWindowResize,
    handleWindowScroll,
    handleWindowClick,
    handleKeydown,
    speakWord,
    replayClip,
    toggleSave,
    removeSaved
  };
}

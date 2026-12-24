import { SvelteSet } from 'svelte/reactivity';
import {
  DURATION,
  LESSON,
  MAX_STOPS,
  TOKENS,
  dictForWord,
  fmtTimeMs,
  timeToToken,
  type DictionaryEntry,
  type LessonLine,
  type SavedWord,
  type Token
} from '$lib/lesson/sample';
import type { StudyView, WordCardPosition } from './types';

const MOBILE_BREAKPOINT = 720;
const CARD_WIDTH = 372;
const CARD_GAP = 13;
const VIEWPORT_MARGIN = 10;
const ARROW_MIN_LEFT = 18;
const ARROW_MAX_LEFT = CARD_WIDTH - 26;

export interface StudySession {
  readonly loading: boolean;
  readonly playing: boolean;
  readonly currentTime: number;
  readonly rate: number;
  readonly activeIdx: number;
  readonly currentLine: number;
  readonly selectedIdx: number;
  readonly wordsPanelOpen: boolean;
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

  enterStudy(): void;
  destroy(): void;
  togglePlayback(): void;
  handleSeek(time: number): void;
  setRate(next: number): void;
  selectWord(index: number, element: HTMLElement): void;
  closeCard(): void;
  handleTranscriptScroll(): void;
  jumpToCurrent(): void;
  addStopAtCurrent(): void;
  replayStop(index: number): void;
  removeStop(index: number): void;
  toggleWordsPanel(): void;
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
  let loading = $state(true);
  let playing = $state(false);
  let currentTime = $state(0);
  let rate = $state(1);
  let activeIdx = $state(-1);
  let currentLine = $state(-1);
  let selectedIdx = $state(-1);
  let wordsPanelOpen = $state(false);
  let autoScroll = true;
  let showJump = $state(false);
  let stops = $state<number[]>([]);
  const savedWords = $state<SavedWord[]>([]);
  let toastMsg = $state('');
  let freshIndex = $state(-1);
  let firingIndex = $state(-1);
  let cardPos = $state<WordCardPosition | null>(null);

  let selectedEl: HTMLElement | null = null;
  let playStartPerf = 0;
  let playStartTime = 0;
  let suppressScrollOnce = false;
  let rafId: number | undefined;
  let toastTimer: ReturnType<typeof setTimeout> | undefined;
  let snippetTimer: ReturnType<typeof setTimeout> | undefined;
  let freshTimer: ReturnType<typeof setTimeout> | undefined;
  let firingTimer: ReturnType<typeof setTimeout> | undefined;

  const selectedToken = $derived(selectedIdx >= 0 ? TOKENS[selectedIdx] : undefined);
  const selectedLine = $derived(selectedToken ? LESSON.lines[selectedToken.line] : undefined);
  const selectedEntry = $derived(selectedToken ? dictForWord(selectedToken.w) : undefined);
  const savedKeys = $derived(new SvelteSet(savedWords.map((item) => item.key)));

  function updateAt(time: number) {
    if (!Number.isFinite(time)) return;

    currentTime = Math.max(0, time);
    const idx = timeToToken(currentTime);
    if (idx < 0) return;

    const token = TOKENS[idx];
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

  function simTime() {
    if (!playing) return currentTime;
    const elapsedSeconds = (performance.now() - playStartPerf) / 1000;
    const time = playStartTime + elapsedSeconds * rate;
    return Math.max(0, Math.min(DURATION, time));
  }

  function startPlayback(keepCard = false, fromTime = false) {
    if (playing) return;

    const isAtEnd = currentTime >= DURATION - 0.03;
    if (isAtEnd && !fromTime) currentTime = 0;

    playing = true;
    playStartPerf = performance.now();
    playStartTime = currentTime;
    if (!keepCard) closeCard();
  }

  function pausePlayback() {
    if (!playing) return;
    currentTime = simTime();
    playing = false;
    updateAt(currentTime);
  }

  function seekTo(time: number) {
    const target = Math.max(0, Math.min(DURATION, time));
    currentTime = target;
    if (playing) {
      playStartPerf = performance.now();
      playStartTime = target;
    }
    updateAt(target);
  }

  function tick() {
    if (playing) {
      const time = simTime();
      updateAt(time);
      if (time >= DURATION) {
        playing = false;
        closeCard();
        toast('End of sample · open on YouTube for the full clip');
      }
    }
    rafId = requestAnimationFrame(tick);
  }

  function addStopAt(time: number) {
    if (stops.length >= MAX_STOPS) {
      toast('Maximum of 10 stop points');
      return;
    }

    const clamped = Math.max(0, Math.min(DURATION, time));
    const rounded = Math.round(clamped * 1000) / 1000;
    stops.push(rounded);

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
    const token = TOKENS[index];
    if (!token) return;

    selectedIdx = index;
    selectedEl = element;
    wordsPanelOpen = false;

    // Seeking to the word must not jump the transcript away from it.
    suppressScrollOnce = true;
    pausePlayback();
    seekTo(token.s + 0.012);
    suppressScrollOnce = false;

    cardPos = null;
    requestAnimationFrame(positionCard);
  }

  function togglePlayback() {
    if (playing) pausePlayback();
    else startPlayback(false);
  }

  function handleSeek(time: number) {
    closeCard();
    if (playing) pausePlayback();
    seekTo(time);
  }

  function setRate(next: number) {
    const current = simTime();
    rate = next;
    if (playing) {
      currentTime = current;
      playStartPerf = performance.now();
      playStartTime = current;
    }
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
    addStopAt(simTime());
  }

  function removeStop(index: number) {
    const time = stops[index];
    if (time === undefined) return;

    stops.splice(index, 1);
    freshIndex = -1;
    firingIndex = -1;
    toast(`Stop removed · ${fmtTimeMs(time)}`);
  }

  function replayStop(index: number) {
    const time = stops[index];
    if (time === undefined) return;

    closeCard();
    wordsPanelOpen = false;
    autoScroll = true;
    showJump = false;
    seekTo(time);
    startPlayback(false, true);

    firingIndex = index;
    clearTimeout(firingTimer);
    firingTimer = setTimeout(() => {
      firingIndex = -1;
    }, 700);
  }

  function toggleWordsPanel() {
    wordsPanelOpen = !wordsPanelOpen;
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

    const clickedWordsUi = target.closest('[data-words-panel], [data-words-btn]');
    if (!clickedWordsUi) wordsPanelOpen = false;

    const clickedCard = view.wordCardContains(target);
    const clickedWord = target.closest('[data-word]');
    if (!clickedCard && !clickedWord) closeCard();
  }

  function handleKeydown(event: KeyboardEvent) {
    if (loading || event.repeat) return;

    const isAddStopShortcut =
      event.ctrlKey &&
      !event.altKey &&
      !event.metaKey &&
      (event.code === 'Space' || event.key === ' ');
    if (isAddStopShortcut) {
      event.preventDefault();
      addStopAtCurrent();
      return;
    }

    const isPlainDigit =
      !event.ctrlKey && !event.metaKey && !event.altKey && /^[0-9]$/.test(event.key);
    if (isPlainDigit) {
      const index = Number(event.key);
      if (index < stops.length) {
        event.preventDefault();
        replayStop(index);
      }
      return;
    }

    if (event.key !== 'Escape') return;

    if (wordsPanelOpen) {
      wordsPanelOpen = false;
    } else {
      closeCard();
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
      startPlayback(true);
      suppressScrollOnce = false;

      clearTimeout(snippetTimer);
      snippetTimer = setTimeout(pausePlayback, waitMs);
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
      toast(`Removed “${token.w}”`);
      return;
    }

    savedWords.push({ key, word: token.w, gloss: entry.g });
    toast(`Saved “${token.w}” to your words`);
  }

  function removeSaved(key: string) {
    const existingIndex = savedWords.findIndex((item) => item.key === key);
    if (existingIndex >= 0) savedWords.splice(existingIndex, 1);
  }

  function enterStudy() {
    closeCard();
    wordsPanelOpen = false;
    stops = [];
    playing = false;
    currentTime = 0;
    activeIdx = -1;
    currentLine = -1;
    selectedIdx = -1;
    selectedEl = null;
    cardPos = null;
    autoScroll = true;
    suppressScrollOnce = false;
    showJump = false;
    toastMsg = '';
    loading = false;

    updateAt(0);
    rafId = requestAnimationFrame(tick);
  }

  function destroy() {
    if (rafId !== undefined) cancelAnimationFrame(rafId);
    clearTimeout(toastTimer);
    clearTimeout(snippetTimer);
    clearTimeout(freshTimer);
    clearTimeout(firingTimer);
  }

  return {
    get loading() {
      return loading;
    },
    get playing() {
      return playing;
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
    get wordsPanelOpen() {
      return wordsPanelOpen;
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
    enterStudy,
    destroy,
    togglePlayback,
    handleSeek,
    setRate,
    selectWord,
    closeCard,
    handleTranscriptScroll,
    jumpToCurrent,
    addStopAtCurrent,
    replayStop,
    removeStop,
    toggleWordsPanel,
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

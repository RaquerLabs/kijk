import type { DictionaryEntry, Lesson, LessonLine, SavedWord, Token } from '$lib/lesson';

export type StopSlot = number | null;

export interface StoredStudyState {
  savedWords: SavedWord[];
  stops: StopSlot[];
  currentTime: number;
}

export interface WordCardPosition {
  left: number;
  top: number;
  arrowLeft: number;
  above: boolean;
}

export type PlayerState = 'unstarted' | 'ended' | 'playing' | 'paused' | 'buffering' | 'cued';

export interface StudyView {
  scrollTranscriptToLine(line: number, smooth: boolean): void;
  wordCardHeight(): number | null;
  wordCardContains(target: Node): boolean;
  playerPlay(): void;
  playerPause(): void;
  playerSeekTo(seconds: number): void;
  playerSetRate(rate: number): void;
  playerCurrentTime(): number;
}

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
  readonly stops: StopSlot[];
  readonly savedWords: SavedWord[];
  readonly toastMsg: string;
  readonly freshIndex: number;
  readonly firingIndex: number;
  readonly cardPos: WordCardPosition | null;
  readonly selectedToken: Token | undefined;
  readonly selectedLine: LessonLine | undefined;
  readonly selectedEntry: DictionaryEntry | undefined;
  readonly savedKeys: Set<string>;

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
  triggerStop(slot: number): void;
  clearStop(slot: number): void;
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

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

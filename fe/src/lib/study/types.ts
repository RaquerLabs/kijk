export interface WordCardPosition {
  left: number;
  top: number;
  arrowLeft: number;
  above: boolean;
}

export interface StudyView {
  scrollTranscriptToLine(line: number, smooth: boolean): void;
  wordCardHeight(): number | null;
  wordCardContains(target: Node): boolean;
}

export type ToneNumber = 1 | 2 | 3 | 4 | 5;

export interface ToneContourPoint {
  /** Normalized time 0..1 across the syllable */
  t: number;
  /** Chao 5-level pitch height (1 = lowest comfortable voice, 5 = highest) */
  level: number;
}

export interface TonePreset {
  tone: ToneNumber;
  label: string;
  shortLabel: string;
  mark: string;
  chao: string;
  summary: string;
  tip: string;
  englishCue: string;
  durationMs: number;
  contour: ToneContourPoint[];
}

export interface ToneMinimalPairItem {
  tone: ToneNumber;
  hanzi: string;
  pinyin: string;
  meaning: string;
}

export interface ToneMinimalPairSet {
  id: string;
  base: string;
  label: string;
  items: ToneMinimalPairItem[];
}

export const MANDARIN_TONES: TonePreset[] = [
  {
    tone: 1,
    label: '1st Tone · High & Flat',
    shortLabel: '1st · High',
    mark: 'ā',
    chao: '55',
    summary: 'High, level, and steady — like holding a clear musical note.',
    tip: 'Start near the top of your comfortable speaking range and hold it completely flat without letting it droop at the end.',
    englishCue: 'Like singing a steady "ahhh" for the doctor.',
    durationMs: 620,
    contour: [
      { t: 0, level: 4.9 },
      { t: 0.35, level: 5.0 },
      { t: 0.7, level: 5.0 },
      { t: 1, level: 4.95 }
    ]
  },
  {
    tone: 2,
    label: '2nd Tone · Rising',
    shortLabel: '2nd · Rising',
    mark: 'á',
    chao: '35',
    summary: 'Starts in the middle and glides cleanly up to the top.',
    tip: 'Keep the beginning relaxed at mid pitch, then raise your voice steadily all the way to the end without dipping first.',
    englishCue: 'Like asking a surprised "Huh?" or "What?"',
    durationMs: 640,
    contour: [
      { t: 0, level: 3.0 },
      { t: 0.3, level: 3.35 },
      { t: 0.68, level: 4.3 },
      { t: 1, level: 5.0 }
    ]
  },
  {
    tone: 3,
    label: '3rd Tone · Dipping / Low',
    shortLabel: '3rd · Low',
    mark: 'ǎ',
    chao: '214',
    summary: 'Drops deep to the bottom of your voice, then lifts gently at the end.',
    tip: 'Focus on getting genuinely LOW (almost slightly creaky). In fast everyday speech before another syllable, it usually stays low (21) and skips the final rise!',
    englishCue: 'Like a thoughtful, drawn-out "Well..."',
    durationMs: 780,
    contour: [
      { t: 0, level: 2.3 },
      { t: 0.38, level: 1.05 },
      { t: 0.62, level: 1.25 },
      { t: 1, level: 3.6 }
    ]
  },
  {
    tone: 4,
    label: '4th Tone · Sharp Falling',
    shortLabel: '4th · Falling',
    mark: 'à',
    chao: '51',
    summary: 'Starts crisp and high, then drops sharply straight to the bottom.',
    tip: 'Begin as high as Tone 1 and plunge decisively downward — short, energetic, and firm.',
    englishCue: 'Like a firm, decisive "No!" or "Stop!"',
    durationMs: 520,
    contour: [
      { t: 0, level: 5.0 },
      { t: 0.3, level: 4.15 },
      { t: 0.68, level: 2.1 },
      { t: 1, level: 1.0 }
    ]
  },
  {
    tone: 5,
    label: 'Neutral Tone · Light & Short',
    shortLabel: 'Neutral',
    mark: 'a',
    chao: '·',
    summary: 'Quick, soft, and unstressed — half the length of a full tone.',
    tip: 'Relax your throat and tap the syllable lightly without pushing pitch up or down. Common on grammar particles and repeated words (māma, xièxie).',
    englishCue: 'Like the soft "-a" at the end of "sofa".',
    durationMs: 320,
    contour: [
      { t: 0, level: 2.85 },
      { t: 0.5, level: 2.75 },
      { t: 1, level: 2.65 }
    ]
  }
];

export const TONE_MINIMAL_PAIRS: ToneMinimalPairSet[] = [
  {
    id: 'ma',
    base: 'ma',
    label: 'ma (classic)',
    items: [
      { tone: 1, hanzi: '妈', pinyin: 'mā', meaning: 'mom' },
      { tone: 2, hanzi: '麻', pinyin: 'má', meaning: 'numb / hemp' },
      { tone: 3, hanzi: '马', pinyin: 'mǎ', meaning: 'horse' },
      { tone: 4, hanzi: '骂', pinyin: 'mà', meaning: 'scold' },
      { tone: 5, hanzi: '吗', pinyin: 'ma', meaning: '(question)' }
    ]
  },
  {
    id: 'ba',
    base: 'ba',
    label: 'ba',
    items: [
      { tone: 1, hanzi: '八', pinyin: 'bā', meaning: 'eight' },
      { tone: 2, hanzi: '拔', pinyin: 'bá', meaning: 'pull out' },
      { tone: 3, hanzi: '把', pinyin: 'bǎ', meaning: 'hold / grasp' },
      { tone: 4, hanzi: '爸', pinyin: 'bà', meaning: 'dad' },
      { tone: 5, hanzi: '吧', pinyin: 'ba', meaning: '(suggestion)' }
    ]
  },
  {
    id: 'shi',
    base: 'shi',
    label: 'shi',
    items: [
      { tone: 1, hanzi: '诗', pinyin: 'shī', meaning: 'poem' },
      { tone: 2, hanzi: '十', pinyin: 'shí', meaning: 'ten' },
      { tone: 3, hanzi: '史', pinyin: 'shǐ', meaning: 'history' },
      { tone: 4, hanzi: '是', pinyin: 'shì', meaning: 'to be' }
    ]
  },
  {
    id: 'yi',
    base: 'yi',
    label: 'yi',
    items: [
      { tone: 1, hanzi: '一', pinyin: 'yī', meaning: 'one' },
      { tone: 2, hanzi: '姨', pinyin: 'yí', meaning: 'aunt' },
      { tone: 3, hanzi: '椅', pinyin: 'yǐ', meaning: 'chair' },
      { tone: 4, hanzi: '亿', pinyin: 'yì', meaning: '100 million' }
    ]
  }
];

export function findTone(tone: ToneNumber): TonePreset {
  return MANDARIN_TONES.find((t) => t.tone === tone) ?? MANDARIN_TONES[0];
}

/**
 * Sample a smooth pitch height on the Chao 1..5 scale at normalized progress `u` in [0, 1].
 */
export function sampleTonePitchLevel(tone: ToneNumber, u: number): number {
  const preset = findTone(tone);
  const pts = preset.contour;
  const clampedU = Math.min(1, Math.max(0, u));

  if (clampedU <= pts[0].t) return pts[0].level;
  if (clampedU >= pts[pts.length - 1].t) return pts[pts.length - 1].level;

  let i = 0;
  while (i < pts.length - 2 && clampedU > pts[i + 1].t) {
    i++;
  }

  const p0 = pts[Math.max(0, i - 1)];
  const p1 = pts[i];
  const p2 = pts[i + 1];
  const p3 = pts[Math.min(pts.length - 1, i + 2)];

  const span = p2.t - p1.t || 1;
  const localT = (clampedU - p1.t) / span;
  const t2 = localT * localT;
  const t3 = t2 * localT;

  // Catmull-Rom smooth pitch curve clamped strictly to [1, 5]
  const level =
    0.5 *
    (2 * p1.level +
      (-p0.level + p2.level) * localT +
      (2 * p0.level - 5 * p1.level + 4 * p2.level - p3.level) * t2 +
      (-p0.level + 3 * p1.level - 3 * p2.level + p3.level) * t3);

  return Math.min(5, Math.max(1, level));
}

/**
 * Convert a Chao 1..5 pitch level into a natural human vocal fundamental frequency (Hz).
 * Maps 1 -> ~145 Hz (low voice) up to 5 -> ~310 Hz (high voice) on a perceptual semitone scale.
 */
export function chaoLevelToHz(level: number): number {
  const norm = (Math.min(5, Math.max(1, level)) - 1) / 4; // 0..1
  // ~13 semitones span (~1 octave) matches natural Mandarin tonal range
  return 145 * Math.pow(2, norm * (13 / 12));
}

/**
 * Build an SVG path string for a tone contour inside a plot box.
 */
export function buildToneSvgPath(
  tone: ToneNumber,
  box: { left: number; right: number; top: number; bottom: number },
  samples = 36
): string {
  const parts: string[] = [];
  for (let i = 0; i <= samples; i++) {
    const u = i / samples;
    const level = sampleTonePitchLevel(tone, u);
    const x = box.left + (box.right - box.left) * u;
    const y = box.bottom - ((level - 1) / 4) * (box.bottom - box.top);
    parts.push(`${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return parts.join(' ');
}

let sharedAudioCtx: AudioContext | null = null;
let activeOsc: OscillatorNode | null = null;
let activeGain: GainNode | null = null;

export function stopTonePitchHum(): void {
  try {
    if (activeGain && sharedAudioCtx) {
      activeGain.gain.cancelScheduledValues(sharedAudioCtx.currentTime);
      activeGain.gain.setTargetAtTime(0.0001, sharedAudioCtx.currentTime, 0.015);
    }
    if (activeOsc && sharedAudioCtx) {
      activeOsc.stop(sharedAudioCtx.currentTime + 0.05);
    }
  } catch {
    // Ignore already-stopped oscillator
  }
  activeOsc = null;
  activeGain = null;
}

/**
 * Synthesize a warm, vocal-like pitch glide matching the exact Chao contour of `tone`
 * using Web Audio API (works reliably even when OS Mandarin TTS voices aren't installed).
 */
export function playTonePitchHum(tone: ToneNumber): boolean {
  if (typeof window === 'undefined') return false;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return false;

  try {
    stopTonePitchHum();
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume();
    }

    const ctx = sharedAudioCtx;
    const preset = findTone(tone);
    const durSec = preset.durationMs / 1000;
    const now = ctx.currentTime + 0.01;

    // Warm vocal-like tone: sawtooth softened through a gentle lowpass formant filter
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(760, now);
    filter.Q.setValueAtTime(1.8, now);

    // Schedule smooth frequency curve across 24 points
    const steps = 24;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const hz = chaoLevelToHz(sampleTonePitchLevel(tone, u));
      if (i === 0) {
        osc.frequency.setValueAtTime(hz, now);
      } else {
        osc.frequency.linearRampToValueAtTime(hz, now + u * durSec);
      }
    }

    // Soft attack & release envelope (no clicks!)
    const peakGain = tone === 5 ? 0.14 : 0.22;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.04);
    gain.gain.setValueAtTime(peakGain, now + Math.max(0.06, durSec - 0.07));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durSec);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + durSec + 0.03);

    activeOsc = osc;
    activeGain = gain;
    return true;
  } catch {
    return false;
  }
}

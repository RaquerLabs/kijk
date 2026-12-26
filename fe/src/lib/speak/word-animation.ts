import { findPhoneme } from './mandarin';
import type { ArticulationPose } from './types';

export interface WordKeyframe {
  /** Short phonetic label shown in the live speaking ribbon (e.g. "zh", "o", "-ng"). */
  label: string;
  /** Target mouth, tongue, velum, airflow, and voicing pose for this segment. */
  pose: ArticulationPose;
  /** Duration in ms to tween smoothly into this pose. */
  transitionMs: number;
  /** Duration in ms to hold this pose before moving to the next segment. */
  holdMs: number;
}

export interface WordAnimationPlan {
  hanzi: string;
  pinyin: string;
  keyframes: WordKeyframe[];
  /** Millisecond timestamp of each keyframe peak along [0, totalDurationMs]. */
  knotTimes: number[];
  totalDurationMs: number;
}

export interface PoseBlendChannels {
  /** Smooth 0..1 weight for bilabial lip seal (m, b, p). */
  bilabialWeight: number;
  /** Smooth 0..1 weight for labiodental lower-lip tuck under upper incisors (f). */
  labiodentalWeight: number;
  /** Smooth 0..1 weight for soft palate (velum) opening. */
  velumProgress: number;
}

export interface SampledWordFrame {
  pose: ArticulationPose;
  blend: PoseBlendChannels;
  /** Active keyframe index (0..keyframes.length-1). */
  activeStepIndex: number;
  /** Clamped timeline position in milliseconds along [0, plan.totalDurationMs]. */
  timeMs: number;
  done: boolean;
}

/**
 * Evaluate a C1-continuous, overshoot-free monotone cubic Hermite spline (PCHIP / Fritsch-Carlson)
 * through `(times[i], values[i])` at timestamp `t`.
 */
export function sampleMonotoneCubic(times: number[], values: number[], t: number): number {
  const n = times.length;
  if (n === 0) return 0;
  if (n === 1 || t <= times[0]) return values[0];
  if (t >= times[n - 1]) return values[n - 1];

  // Find segment i such that times[i] <= t <= times[i + 1]
  let i = 0;
  while (i < n - 2 && t > times[i + 1]) {
    i++;
  }

  const h = times[i + 1] - times[i];
  if (h <= 0) return values[i + 1];

  // Secant slopes
  const d: number[] = new Array(n - 1);
  for (let k = 0; k < n - 1; k++) {
    const dt = times[k + 1] - times[k];
    d[k] = dt > 0 ? (values[k + 1] - values[k]) / dt : 0;
  }

  // Fritsch-Carlson monotone tangents (zero overshoot, C1 smooth velocity through keyframes)
  const m: number[] = new Array(n).fill(0);
  for (let k = 1; k < n - 1; k++) {
    if (d[k - 1] * d[k] > 0) {
      const w1 = 2 * (times[k + 1] - times[k]) + (times[k] - times[k - 1]);
      const w2 = times[k + 1] - times[k] + 2 * (times[k] - times[k - 1]);
      m[k] = (w1 + w2) / (w1 / d[k - 1] + w2 / d[k]);
    }
  }
  // Smooth zero-slope start/end so the mouth eases naturally out of rest and back into rest
  m[0] = 0;
  m[n - 1] = 0;

  const u = (t - times[i]) / h;
  const u2 = u * u;
  const u3 = u2 * u;

  const h00 = 2 * u3 - 3 * u2 + 1;
  const h10 = u3 - 2 * u2 + u;
  const h01 = -2 * u3 + 3 * u2;
  const h11 = u3 - u2;

  return h00 * values[i] + h10 * h * m[i] + h01 * values[i + 1] + h11 * h * m[i + 1];
}

export function poseToBlendChannels(pose: ArticulationPose): PoseBlendChannels {
  return {
    bilabialWeight: pose.lipClosure === 'bilabial' ? 1 : 0,
    labiodentalWeight: pose.lipClosure === 'labiodental' ? 1 : 0,
    velumProgress: pose.velumOpen ? 1 : 0
  };
}

/**
 * Sample a deterministic, reversible, fluid coarticulated mouth pose at any `timeMs`
 * along `[0, plan.totalDurationMs]`. Used for both 60fps auto-playback and slider scrubbing.
 */
export function sampleWordTrajectory(plan: WordAnimationPlan, timeMs: number): SampledWordFrame {
  const kfs = plan.keyframes;
  if (kfs.length === 0) {
    const fallback = poseForSegment('a');
    return {
      pose: fallback,
      blend: poseToBlendChannels(fallback),
      activeStepIndex: -1,
      timeMs: 0,
      done: true
    };
  }

  const endTime = plan.totalDurationMs;
  const clampedT = Math.max(0, Math.min(timeMs, endTime));
  const done = timeMs >= endTime;
  const times = plan.knotTimes;
  const poses = kfs.map((kf) => kf.pose);

  // Pick the nearest phonetic knot for active chip highlight and discrete voicing/airflow cues
  let activeStepIndex = 0;
  let nearestDist = Math.abs(clampedT - times[0]);
  for (let i = 1; i < times.length; i++) {
    const dist = Math.abs(clampedT - times[i]);
    if (dist <= nearestDist) {
      nearestDist = dist;
      activeStepIndex = i;
    }
  }
  const discretePose = poses[activeStepIndex];

  const sample = (pick: (p: ArticulationPose) => number) =>
    sampleMonotoneCubic(times, poses.map(pick), clampedT);

  const bilabialWeight = sample((p) => (p.lipClosure === 'bilabial' ? 1 : 0));
  const labiodentalWeight = sample((p) => (p.lipClosure === 'labiodental' ? 1 : 0));
  const velumProgress = sample((p) => (p.velumOpen ? 1 : 0));

  const pose: ArticulationPose = {
    jawOpen: sample((p) => p.jawOpen),
    lipRounding: sample((p) => p.lipRounding),
    lipClosure:
      bilabialWeight > 0.65 ? 'bilabial' : labiodentalWeight > 0.65 ? 'labiodental' : 'open',
    tongueTipX: sample((p) => p.tongueTipX),
    tongueTipY: sample((p) => p.tongueTipY),
    tongueBodyX: sample((p) => p.tongueBodyX),
    tongueBodyY: sample((p) => p.tongueBodyY),
    velumOpen: velumProgress > 0.45,
    voiced: discretePose.voiced,
    airflow: discretePose.airflow
  };

  return {
    pose,
    blend: { bilabialWeight, labiodentalWeight, velumProgress },
    activeStepIndex,
    timeMs: clampedT,
    done
  };
}

const TONE_MAP: Record<string, string> = {
  ā: 'a',
  á: 'a',
  ǎ: 'a',
  à: 'a',
  ō: 'o',
  ó: 'o',
  ǒ: 'o',
  ò: 'o',
  ē: 'e',
  é: 'e',
  ě: 'e',
  è: 'e',
  ī: 'i',
  í: 'i',
  ǐ: 'i',
  ì: 'i',
  ū: 'u',
  ú: 'u',
  ǔ: 'u',
  ù: 'u',
  ǖ: 'ü',
  ǘ: 'ü',
  ǚ: 'ü',
  ǜ: 'ü'
};

/**
 * Strip Mandarin tone marks while keeping `ü` intact so `nǚ` stays distinct from `nu`.
 */
export function stripPinyinTones(pinyin: string): string {
  return pinyin
    .toLowerCase()
    .replace(/[āáǎàōóǒòēéěèīíǐìūúǔùǖǘǚǜ]/g, (ch) => TONE_MAP[ch] ?? ch)
    .replace(/v/g, 'ü');
}

/**
 * Internal vowel allophones not listed as top-level presets in MANDARIN_PHONEMES
 * (mid-front [ɛ], central schwa [ə], and Mandarin apical vowels for zhi/zi).
 */
const EXTRA_SEGMENT_POSES: Record<string, ArticulationPose> = {
  // Mid-front vowel [ɛ] as in ie / üe / ian
  eh: {
    jawOpen: 0.52,
    lipRounding: -0.45,
    lipClosure: 'open',
    tongueTipX: 0.18,
    tongueTipY: 0.2,
    tongueBodyX: 0.28,
    tongueBodyY: 0.48,
    velumOpen: false,
    voiced: true,
    airflow: 'smooth'
  },
  // Central schwa [ə] as in en / eng
  uh: {
    jawOpen: 0.4,
    lipRounding: -0.05,
    lipClosure: 'open',
    tongueTipX: 0.28,
    tongueTipY: 0.2,
    tongueBodyX: 0.54,
    tongueBodyY: 0.46,
    velumOpen: false,
    voiced: true,
    airflow: 'smooth'
  },
  // Retroflex apical vowel [ʅ] in zhi / chi / shi / ri
  retroflex_i: {
    jawOpen: 0.28,
    lipRounding: 0.26,
    lipClosure: 'open',
    tongueTipX: 0.8,
    tongueTipY: 0.72,
    tongueBodyX: 0.6,
    tongueBodyY: 0.5,
    velumOpen: false,
    voiced: true,
    airflow: 'smooth'
  },
  // Alveolar apical vowel [ɿ] in zi / ci / si
  alveolar_i: {
    jawOpen: 0.2,
    lipRounding: -0.32,
    lipClosure: 'open',
    tongueTipX: 0.16,
    tongueTipY: 0.72,
    tongueBodyX: 0.34,
    tongueBodyY: 0.42,
    velumOpen: false,
    voiced: true,
    airflow: 'smooth'
  }
};

function poseForSegment(id: string): ArticulationPose {
  if (id in EXTRA_SEGMENT_POSES) {
    return { ...EXTRA_SEGMENT_POSES[id] };
  }
  return { ...findPhoneme(id).pose };
}

interface RawSegment {
  id: string;
  label: string;
  kind: 'initial' | 'glide' | 'vowel' | 'coda';
}

const INITIALS_BY_LEN = [
  'zh',
  'ch',
  'sh',
  'b',
  'p',
  'm',
  'f',
  'd',
  't',
  'n',
  'l',
  'g',
  'k',
  'h',
  'j',
  'q',
  'x',
  'r',
  'z',
  'c',
  's',
  'y',
  'w'
];

// Longest-first Mandarin syllable matcher (operates on tone-stripped lowercase pinyin)
const SYLLABLE_RE =
  /(?:zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?(?:iang|iong|uang|uang|ang|eng|ing|ong|iao|ian|uai|uan|üan|ai|ei|ao|ou|an|en|in|un|ün|ia|ie|iu|ua|uo|ui|üe|er|[aoeiuvü])/g;

/**
 * Split a Mandarin pinyin word (single or multi-syllable, with or without tones)
 * into clean tone-stripped syllables (e.g. "zàijiàn" -> ["zai", "jian"]).
 */
export function splitPinyinSyllables(pinyin: string): string[] {
  const cleaned = stripPinyinTones(pinyin).replace(/[^a-zü\s'-]/g, '');
  const parts = cleaned.split(/[\s'-]+/).filter(Boolean);
  const syllables: string[] = [];

  for (const part of parts) {
    const matches = part.match(SYLLABLE_RE);
    if (matches && matches.length > 0) {
      syllables.push(...matches);
    }
  }
  return syllables;
}

function decomposeFinal(finalStr: string, initial: string): RawSegment[] {
  // Mandarin apical vowels after retroflex (zh/ch/sh/r) and alveolar (z/c/s)
  if (finalStr === 'i') {
    if (initial === 'zh' || initial === 'ch' || initial === 'sh' || initial === 'r') {
      return [{ id: 'retroflex_i', label: 'i', kind: 'vowel' }];
    }
    if (initial === 'z' || initial === 'c' || initial === 's') {
      return [{ id: 'alveolar_i', label: 'i', kind: 'vowel' }];
    }
    return [{ id: 'i', label: 'i', kind: 'vowel' }];
  }

  // Palatal initials j/q/x/y + u/ue/uan/un are pronounced with rounded front ü [y]
  const isPalatalU = initial === 'j' || initial === 'q' || initial === 'x' || initial === 'y';
  const normFinal = isPalatalU ? finalStr.replace(/^u/, 'ü') : finalStr;

  switch (normFinal) {
    case 'a':
      return [{ id: 'a', label: 'a', kind: 'vowel' }];
    case 'o':
      return [{ id: 'o', label: 'o', kind: 'vowel' }];
    case 'e':
      return [{ id: 'e', label: 'e', kind: 'vowel' }];
    case 'u':
      return [{ id: 'u', label: 'u', kind: 'vowel' }];
    case 'ü':
      return [{ id: 'ü', label: 'ü', kind: 'vowel' }];
    case 'er':
      return [
        { id: 'uh', label: 'e', kind: 'vowel' },
        { id: 'r', label: 'r', kind: 'coda' }
      ];
    case 'ai':
      return [
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'i', label: 'i', kind: 'coda' }
      ];
    case 'ei':
      return [
        { id: 'eh', label: 'e', kind: 'vowel' },
        { id: 'i', label: 'i', kind: 'coda' }
      ];
    case 'ao':
      return [
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'o', label: 'o', kind: 'coda' }
      ];
    case 'ou':
      return [
        { id: 'o', label: 'o', kind: 'vowel' },
        { id: 'u', label: 'u', kind: 'coda' }
      ];
    case 'an':
      return [
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'en':
      return [
        { id: 'uh', label: 'e', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'ang':
      return [
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'eng':
      return [
        { id: 'uh', label: 'e', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'ong':
      return [
        { id: 'o', label: 'o', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'ia':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' }
      ];
    case 'ie':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'eh', label: 'e', kind: 'vowel' }
      ];
    case 'iao':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'o', label: 'o', kind: 'coda' }
      ];
    case 'iu':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'o', label: 'o', kind: 'vowel' },
        { id: 'u', label: 'u', kind: 'coda' }
      ];
    case 'ian':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'eh', label: 'a', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'in':
      return [
        { id: 'i', label: 'i', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'iang':
      return [
        { id: 'i', label: 'i', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'ing':
      return [
        { id: 'i', label: 'i', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'iong':
      return [
        { id: 'ü', label: 'i', kind: 'glide' },
        { id: 'o', label: 'o', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'ua':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' }
      ];
    case 'uo':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'o', label: 'o', kind: 'vowel' }
      ];
    case 'uai':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'i', label: 'i', kind: 'coda' }
      ];
    case 'ui':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'eh', label: 'e', kind: 'vowel' },
        { id: 'i', label: 'i', kind: 'coda' }
      ];
    case 'uan':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'un':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'uh', label: 'e', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'uang':
      return [
        { id: 'u', label: 'u', kind: 'glide' },
        { id: 'a', label: 'a', kind: 'vowel' },
        { id: 'ng', label: '-ng', kind: 'coda' }
      ];
    case 'üe':
      return [
        { id: 'ü', label: 'ü', kind: 'glide' },
        { id: 'eh', label: 'e', kind: 'vowel' }
      ];
    case 'üan':
      return [
        { id: 'ü', label: 'ü', kind: 'glide' },
        { id: 'eh', label: 'a', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    case 'ün':
      return [
        { id: 'ü', label: 'ü', kind: 'vowel' },
        { id: 'n', label: '-n', kind: 'coda' }
      ];
    default:
      return [{ id: 'a', label: normFinal || 'a', kind: 'vowel' }];
  }
}

function decomposeSyllable(syllable: string): RawSegment[] {
  let initial = '';
  for (const candidate of INITIALS_BY_LEN) {
    if (syllable.startsWith(candidate)) {
      initial = candidate;
      break;
    }
  }
  const finalStr = syllable.slice(initial.length);
  const segments: RawSegment[] = [];

  // yī / wǔ / yú are orthographic markers rather than separate extra glides before i/u/ü
  const skipOrthographicInitial =
    (initial === 'y' &&
      (finalStr.startsWith('i') || finalStr.startsWith('u') || finalStr.startsWith('ü'))) ||
    (initial === 'w' && finalStr.startsWith('u'));

  if (initial && !skipOrthographicInitial) {
    segments.push({ id: initial, label: initial, kind: 'initial' });
  }

  if (finalStr) {
    segments.push(...decomposeFinal(finalStr, initial));
  }

  return segments;
}

/**
 * Convert a Mandarin example word into a timed sequence of articulation keyframes
 * that animate the 2D/3D mouth smoothly speaking the word.
 */
export function buildWordAnimationPlan(hanzi: string, pinyin: string): WordAnimationPlan {
  const syllables = splitPinyinSyllables(pinyin);
  const keyframes: WordKeyframe[] = [];
  const isMultiSyllable = syllables.length > 1;
  // Slightly tighter timing for multi-syllable words so they match natural TTS cadence (~0.85x)
  const pace = isMultiSyllable ? 0.82 : 1.0;

  for (let sIdx = 0; sIdx < syllables.length; sIdx++) {
    const segs = decomposeSyllable(syllables[sIdx]);
    const isLastSyllable = sIdx === syllables.length - 1;

    for (let i = 0; i < segs.length; i++) {
      const seg = segs[i];
      const isFirstOverall = sIdx === 0 && i === 0;
      const isFinalSegment = isLastSyllable && i === segs.length - 1;

      let transitionMs: number;
      let holdMs: number;

      if (seg.kind === 'initial') {
        transitionMs = isFirstOverall ? 110 : 125;
        holdMs = 175;
      } else if (seg.kind === 'glide') {
        transitionMs = 110;
        holdMs = 110;
      } else if (seg.kind === 'vowel') {
        transitionMs = 160;
        holdMs = isFinalSegment ? 300 : 210;
      } else {
        // coda (diphthong offglide or nasal -n / -ng)
        transitionMs = 150;
        holdMs = isFinalSegment ? 290 : 175;
      }

      keyframes.push({
        label: seg.label,
        pose: poseForSegment(seg.id),
        transitionMs: Math.round(transitionMs * pace),
        holdMs: Math.round(holdMs * pace)
      });
    }
  }

  // For pure single-vowel words (e.g. yī, wǔ, yú), prepend a brief relaxed breath onset
  // so clicking the example visibly articulates into the target mouth shape.
  if (keyframes.length === 1) {
    const target = keyframes[0];
    keyframes.unshift({
      label: '·',
      pose: {
        ...target.pose,
        jawOpen: Math.max(0.06, target.pose.jawOpen * 0.45),
        lipRounding: target.pose.lipRounding * 0.35,
        tongueTipY: target.pose.tongueTipY * 0.5,
        tongueBodyY: target.pose.tongueBodyY * 0.5,
        voiced: false
      },
      transitionMs: 80,
      holdMs: 65
    });
  }

  // Compute evenly weighted knot timestamps spanning [0, totalDurationMs]
  // so 0% is the first sound peak and 100% is the final sound peak when scrubbing!
  const knotTimes: number[] = [];
  if (keyframes.length === 1) {
    knotTimes.push(0);
  } else {
    let cursor = 0;
    knotTimes.push(0);
    for (let i = 1; i < keyframes.length; i++) {
      const prev = keyframes[i - 1];
      const curr = keyframes[i];
      cursor += Math.round((prev.holdMs + curr.transitionMs + curr.holdMs * 0.5) * 0.95);
      knotTimes.push(cursor);
    }
  }
  const totalDurationMs = knotTimes[knotTimes.length - 1] ?? 0;

  return { hanzi, pinyin, keyframes, knotTimes, totalDurationMs };
}

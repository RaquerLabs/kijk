import type { ArticulationPose } from './types';
import {
  poseToBlendChannels,
  sampleWordTrajectory,
  type PoseBlendChannels,
  type SampledWordFrame,
  type WordAnimationPlan
} from './word-animation';

/** Smooth C1-continuous S-curve (starts gently, glides smoothly, settles softly). */
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpNum(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

interface PoseTweenState {
  fromPose: ArticulationPose;
  toPose: ArticulationPose;
  fromBlend: PoseBlendChannels;
  toBlend: PoseBlendChannels;
  startTime: number;
  durationMs: number;
}

interface WordPlayState {
  plan: WordAnimationPlan;
  fromPose: ArticulationPose;
  fromBlend: PoseBlendChannels;
  leadInMs: number;
  startOffsetMs: number;
  startTime: number;
  onFrame?: (frame: SampledWordFrame) => void;
  onComplete?: () => void;
}

/**
 * Single locked-phase 60fps animator for all mouth/tongue/lip/velum channels.
 * Supports:
 *  - Smooth C1 eased transitions when picking phonemes
 *  - Continuous monotone-cubic coarticulated playback when speaking example words
 *  - Instant 60fps scrubbing when dragging a word timeline slider or customization sliders
 */
export class AnimatedPose {
  #current = $state<ArticulationPose>({} as ArticulationPose);
  #blend = $state<PoseBlendChannels>({
    bilabialWeight: 0,
    labiodentalWeight: 0,
    velumProgress: 0
  });

  #tween: PoseTweenState | null = null;
  #wordPlay: WordPlayState | null = null;
  #raf = 0;

  constructor(initial: ArticulationPose) {
    this.#current = { ...initial };
    this.#blend = poseToBlendChannels(initial);
  }

  private cancelLoop(): void {
    if (this.#raf && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.#raf);
    }
    this.#raf = 0;
  }

  private ensureLoop(): void {
    if (this.#raf || typeof requestAnimationFrame !== 'function') return;
    this.#raf = requestAnimationFrame(this.step);
  }

  private step = (now: number): void => {
    this.#raf = 0;

    if (this.#wordPlay) {
      const wp = this.#wordPlay;
      const elapsed = Math.max(0, now - wp.startTime);

      // Brief smooth lead-in from the current pose into the starting sound so there's zero jump
      if (wp.leadInMs > 0 && elapsed < wp.leadInMs) {
        const targetStart = sampleWordTrajectory(wp.plan, wp.startOffsetMs);
        const e = easeInOutCubic(elapsed / wp.leadInMs);
        const bilabialWeight = lerpNum(
          wp.fromBlend.bilabialWeight,
          targetStart.blend.bilabialWeight,
          e
        );
        const labiodentalWeight = lerpNum(
          wp.fromBlend.labiodentalWeight,
          targetStart.blend.labiodentalWeight,
          e
        );
        const velumProgress = lerpNum(
          wp.fromBlend.velumProgress,
          targetStart.blend.velumProgress,
          e
        );

        this.#blend = { bilabialWeight, labiodentalWeight, velumProgress };
        this.#current = {
          jawOpen: lerpNum(wp.fromPose.jawOpen, targetStart.pose.jawOpen, e),
          lipRounding: lerpNum(wp.fromPose.lipRounding, targetStart.pose.lipRounding, e),
          lipClosure:
            bilabialWeight > 0.65 ? 'bilabial' : labiodentalWeight > 0.65 ? 'labiodental' : 'open',
          tongueTipX: lerpNum(wp.fromPose.tongueTipX, targetStart.pose.tongueTipX, e),
          tongueTipY: lerpNum(wp.fromPose.tongueTipY, targetStart.pose.tongueTipY, e),
          tongueBodyX: lerpNum(wp.fromPose.tongueBodyX, targetStart.pose.tongueBodyX, e),
          tongueBodyY: lerpNum(wp.fromPose.tongueBodyY, targetStart.pose.tongueBodyY, e),
          velumOpen: velumProgress > 0.45,
          voiced: targetStart.pose.voiced,
          airflow: targetStart.pose.airflow
        };
        this.ensureLoop();
        return;
      }

      const timelineMs = wp.startOffsetMs + Math.max(0, elapsed - wp.leadInMs);
      const sampled = sampleWordTrajectory(wp.plan, timelineMs);

      this.#current = sampled.pose;
      this.#blend = sampled.blend;
      wp.onFrame?.(sampled);

      if (sampled.done) {
        this.#wordPlay = null;
        wp.onComplete?.();
      } else {
        this.ensureLoop();
      }
      return;
    }

    if (this.#tween) {
      const tw = this.#tween;
      const rawT =
        tw.durationMs <= 0 ? 1 : Math.min(1, Math.max(0, (now - tw.startTime) / tw.durationMs));
      const e = easeInOutCubic(rawT);

      const bilabialWeight = lerpNum(tw.fromBlend.bilabialWeight, tw.toBlend.bilabialWeight, e);
      const labiodentalWeight = lerpNum(
        tw.fromBlend.labiodentalWeight,
        tw.toBlend.labiodentalWeight,
        e
      );
      const velumProgress = lerpNum(tw.fromBlend.velumProgress, tw.toBlend.velumProgress, e);

      this.#blend = { bilabialWeight, labiodentalWeight, velumProgress };
      this.#current = {
        jawOpen: lerpNum(tw.fromPose.jawOpen, tw.toPose.jawOpen, e),
        lipRounding: lerpNum(tw.fromPose.lipRounding, tw.toPose.lipRounding, e),
        lipClosure:
          rawT >= 1
            ? tw.toPose.lipClosure
            : bilabialWeight > 0.65
              ? 'bilabial'
              : labiodentalWeight > 0.65
                ? 'labiodental'
                : 'open',
        tongueTipX: lerpNum(tw.fromPose.tongueTipX, tw.toPose.tongueTipX, e),
        tongueTipY: lerpNum(tw.fromPose.tongueTipY, tw.toPose.tongueTipY, e),
        tongueBodyX: lerpNum(tw.fromPose.tongueBodyX, tw.toPose.tongueBodyX, e),
        tongueBodyY: lerpNum(tw.fromPose.tongueBodyY, tw.toPose.tongueBodyY, e),
        velumOpen: rawT >= 1 ? tw.toPose.velumOpen : velumProgress > 0.45,
        voiced: tw.toPose.voiced,
        airflow: tw.toPose.airflow
      };

      if (rawT >= 1) {
        this.#tween = null;
      } else {
        this.ensureLoop();
      }
    }
  };

  setTarget(pose: ArticulationPose, options: { immediate?: boolean; durationMs?: number } = {}) {
    this.#wordPlay = null;
    const durationMs = options.immediate ? 0 : (options.durationMs ?? 320);

    if (durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
      this.cancelLoop();
      this.#tween = null;
      this.#current = { ...pose };
      this.#blend = poseToBlendChannels(pose);
      return;
    }

    this.#tween = {
      fromPose: { ...this.#current },
      toPose: { ...pose },
      fromBlend: { ...this.#blend },
      toBlend: poseToBlendChannels(pose),
      startTime: performance.now(),
      durationMs
    };
    this.ensureLoop();
  }

  /**
   * Fluidly animate through a full Mandarin word trajectory at 60fps from `startOffsetMs` to end.
   */
  playWord(
    plan: WordAnimationPlan,
    options: {
      startOffsetMs?: number;
      leadInMs?: number;
      onFrame?: (frame: SampledWordFrame) => void;
      onComplete?: () => void;
    } = {}
  ): void {
    this.#tween = null;

    if (plan.keyframes.length === 0 || typeof requestAnimationFrame !== 'function') {
      this.#wordPlay = null;
      options.onComplete?.();
      return;
    }

    const startOffsetMs = Math.max(0, Math.min(options.startOffsetMs ?? 0, plan.totalDurationMs));
    this.#wordPlay = {
      plan,
      fromPose: { ...this.#current },
      fromBlend: { ...this.#blend },
      leadInMs: options.leadInMs ?? 90,
      startOffsetMs,
      startTime: performance.now(),
      onFrame: options.onFrame,
      onComplete: options.onComplete
    };
    this.ensureLoop();
  }

  /**
   * Immediately position the mouth at a specific millisecond timestamp along a word timeline
   * (used for smooth 60fps slider dragging).
   */
  scrubWord(plan: WordAnimationPlan, timeMs: number): SampledWordFrame {
    this.#wordPlay = null;
    this.#tween = null;
    this.cancelLoop();

    const sampled = sampleWordTrajectory(plan, timeMs);
    this.#current = sampled.pose;
    this.#blend = sampled.blend;
    return sampled;
  }

  stopWord(): void {
    this.#wordPlay = null;
  }

  destroy(): void {
    this.#wordPlay = null;
    this.#tween = null;
    this.cancelLoop();
  }

  get current(): ArticulationPose {
    return this.#current;
  }

  get blend(): PoseBlendChannels {
    return this.#blend;
  }

  get velumProgress(): number {
    return this.#blend.velumProgress;
  }
}

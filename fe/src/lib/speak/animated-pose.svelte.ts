import { cubicOut } from 'svelte/easing';
import { Tween } from 'svelte/motion';
import type { ArticulationPose } from './types';

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/**
 * Smoothly interpolates numeric mouth/tongue/velum parameters when switching phonemes,
 * while allowing instant (0ms) updates when dragging customization sliders.
 */
export class AnimatedPose {
  #jawOpen: Tween<number>;
  #lipRounding: Tween<number>;
  #tongueTipX: Tween<number>;
  #tongueTipY: Tween<number>;
  #tongueBodyX: Tween<number>;
  #tongueBodyY: Tween<number>;
  #velumProgress: Tween<number>;

  #lipClosure = $state<ArticulationPose['lipClosure']>('open');
  #velumOpen = $state(false);
  #voiced = $state(false);
  #airflow = $state<ArticulationPose['airflow']>('smooth');

  constructor(initial: ArticulationPose) {
    const opts = { duration: 240, easing: cubicOut };
    this.#jawOpen = new Tween(initial.jawOpen, opts);
    this.#lipRounding = new Tween(initial.lipRounding, opts);
    this.#tongueTipX = new Tween(initial.tongueTipX, opts);
    this.#tongueTipY = new Tween(initial.tongueTipY, opts);
    this.#tongueBodyX = new Tween(initial.tongueBodyX, opts);
    this.#tongueBodyY = new Tween(initial.tongueBodyY, opts);
    this.#velumProgress = new Tween(initial.velumOpen ? 1 : 0, opts);

    this.#lipClosure = initial.lipClosure;
    this.#velumOpen = initial.velumOpen;
    this.#voiced = initial.voiced;
    this.#airflow = initial.airflow;
  }

  setTarget(pose: ArticulationPose, options: { immediate?: boolean } = {}) {
    const duration = options.immediate || prefersReducedMotion() ? 0 : 240;
    const tweenOpts = { duration, easing: cubicOut };

    void this.#jawOpen.set(pose.jawOpen, tweenOpts);
    void this.#lipRounding.set(pose.lipRounding, tweenOpts);
    void this.#tongueTipX.set(pose.tongueTipX, tweenOpts);
    void this.#tongueTipY.set(pose.tongueTipY, tweenOpts);
    void this.#tongueBodyX.set(pose.tongueBodyX, tweenOpts);
    void this.#tongueBodyY.set(pose.tongueBodyY, tweenOpts);
    void this.#velumProgress.set(pose.velumOpen ? 1 : 0, tweenOpts);

    this.#lipClosure = pose.lipClosure;
    this.#velumOpen = pose.velumOpen;
    this.#voiced = pose.voiced;
    this.#airflow = pose.airflow;
  }

  get current(): ArticulationPose {
    return {
      jawOpen: this.#jawOpen.current,
      lipRounding: this.#lipRounding.current,
      lipClosure: this.#lipClosure,
      tongueTipX: this.#tongueTipX.current,
      tongueTipY: this.#tongueTipY.current,
      tongueBodyX: this.#tongueBodyX.current,
      tongueBodyY: this.#tongueBodyY.current,
      velumOpen: this.#velumOpen,
      voiced: this.#voiced,
      airflow: this.#airflow
    };
  }

  get velumProgress(): number {
    return this.#velumProgress.current;
  }
}

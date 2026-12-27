import { describe, expect, it } from 'vitest';
import {
  buildToneSvgPath,
  buildWordAnimationPlan,
  chaoLevelToHz,
  computeAirflow3D,
  computeMouth3DSpine,
  dentalArchPoint,
  findPhoneme,
  MANDARIN_PHONEMES,
  MANDARIN_TONES,
  palateCeiling3D,
  PHONEME_GROUPS,
  rotateAroundJawPivot,
  sampleMonotoneCubic,
  sampleTonePitchLevel,
  sampleWordTrajectory,
  splitPinyinSyllables,
  stripPinyinTones,
  TONE_MINIMAL_PAIRS,
  type ArticulationPose
} from './index';

describe('Mandarin phoneme presets', () => {
  it('defines valid poses, groups, examples, and comparison links for every phoneme', () => {
    const groupIds = new Set(PHONEME_GROUPS.map((g) => g.id));
    const phonemeIds = new Set(MANDARIN_PHONEMES.map((p) => p.id));

    expect(MANDARIN_PHONEMES.length).toBeGreaterThanOrEqual(20);

    for (const p of MANDARIN_PHONEMES) {
      expect(groupIds.has(p.group)).toBe(true);
      expect(p.tip.length).toBeGreaterThan(10);
      expect(p.examples.length).toBeGreaterThanOrEqual(1);
      for (const targetId of p.compareWith) {
        expect(phonemeIds.has(targetId)).toBe(true);
      }

      expect(p.pose.jawOpen).toBeGreaterThanOrEqual(0);
      expect(p.pose.jawOpen).toBeLessThanOrEqual(1);
      expect(p.pose.lipRounding).toBeGreaterThanOrEqual(-1);
      expect(p.pose.lipRounding).toBeLessThanOrEqual(1);
      expect(p.pose.tongueTipX).toBeGreaterThanOrEqual(0);
      expect(p.pose.tongueTipX).toBeLessThanOrEqual(1);
      expect(p.pose.tongueTipY).toBeGreaterThanOrEqual(0);
      expect(p.pose.tongueTipY).toBeLessThanOrEqual(1);
      expect(p.pose.tongueBodyX).toBeGreaterThanOrEqual(0);
      expect(p.pose.tongueBodyX).toBeLessThanOrEqual(1);
      expect(p.pose.tongueBodyY).toBeGreaterThanOrEqual(0);
      expect(p.pose.tongueBodyY).toBeLessThanOrEqual(1);
    }
  });

  it('captures key Mandarin minimal-pair contrasts accurately', () => {
    const i = findPhoneme('i');
    const yu = findPhoneme('ü');
    expect(i.pose.tongueTipX).toBe(yu.pose.tongueTipX);
    expect(i.pose.tongueTipY).toBe(yu.pose.tongueTipY);
    expect(i.pose.tongueBodyX).toBe(yu.pose.tongueBodyX);
    expect(i.pose.tongueBodyY).toBe(yu.pose.tongueBodyY);
    expect(i.pose.lipRounding).toBeLessThan(0);
    expect(yu.pose.lipRounding).toBeGreaterThan(0.8);

    const zh = findPhoneme('zh');
    const ch = findPhoneme('ch');
    expect(zh.pose.airflow).toBe('stop');
    expect(ch.pose.airflow).toBe('aspirated');
    expect(zh.pose.voiced).toBe(false);
    expect(ch.pose.voiced).toBe(false);

    const sh = findPhoneme('sh');
    const r = findPhoneme('r');
    expect(sh.pose.voiced).toBe(false);
    expect(r.pose.voiced).toBe(true);

    // Mandarin stop pairs are all voiceless; contrast is stop vs. aspirated
    for (const [unaspirated, aspirated] of [
      ['b', 'p'],
      ['d', 't'],
      ['g', 'k']
    ]) {
      const u = findPhoneme(unaspirated);
      const a = findPhoneme(aspirated);
      expect(u.pose.voiced).toBe(false);
      expect(a.pose.voiced).toBe(false);
      expect(u.pose.airflow).toBe('stop');
      expect(a.pose.airflow).toBe('aspirated');
    }

    expect(findPhoneme('y').pose.tongueBodyX).toBeLessThan(0.2);
    expect(findPhoneme('w').pose.lipRounding).toBeGreaterThan(0.85);

    const er = findPhoneme('er');
    expect(er.pose.voiced).toBe(true);
    expect(er.pose.tongueTipX).toBeGreaterThan(0.75);
    expect(er.pose.airflow).toBe('smooth');

    const retroI = findPhoneme('retroflex_i');
    const alvI = findPhoneme('alveolar_i');
    expect(retroI.pose.voiced).toBe(true);
    expect(retroI.pose.tongueTipX).toBeGreaterThan(0.7);
    expect(alvI.pose.voiced).toBe(true);
    expect(alvI.pose.tongueTipX).toBeLessThan(0.25);
  });
});

describe('3D mouth kinematics & airflow geometry', () => {
  it('computes finite, ceiling-clamped 3D tongue splines and airflow for every Mandarin preset', () => {
    for (const p of MANDARIN_PHONEMES) {
      const kin = computeMouth3DSpine(p.pose);
      expect(kin.spine.length).toBe(6);

      for (const pt of kin.spine) {
        expect(Number.isFinite(pt.x)).toBe(true);
        expect(Number.isFinite(pt.y)).toBe(true);
        expect(Number.isFinite(pt.z)).toBe(true);
      }

      // Tongue tip and body stay strictly beneath the 3D oral palate ceiling
      expect(kin.tip.y).toBeLessThanOrEqual(palateCeiling3D(kin.tip.x, kin.velumOpenFactor));
      expect(kin.body.y).toBeLessThanOrEqual(palateCeiling3D(kin.body.x, kin.velumOpenFactor));

      const airflow = computeAirflow3D(p.pose, kin);
      if (p.pose.velumOpen || p.pose.airflow === 'nasal') {
        expect(airflow.nasalCurve).not.toBeNull();
      }
      if (p.pose.airflow === 'lateral') {
        expect(airflow.oralCurves.length).toBe(2);
      }
      if (p.pose.airflow === 'aspirated') {
        expect(airflow.burstCurves.length).toBe(3);
      }
    }
  });

  it('handles extreme out-of-range poses safely and forms a symmetric dental arch', () => {
    const frontTooth = { x: -1.46, y: -0.08, z: 0 };
    const closed = rotateAroundJawPivot(frontTooth, 0);
    const open = rotateAroundJawPivot(frontTooth, 0.4);
    expect(open.y).toBeLessThan(closed.y);

    const left = dentalArchPoint(-0.5, 1.58, 0.96);
    const right = dentalArchPoint(0.5, 1.58, 0.96);
    expect(left.x).toBeCloseTo(right.x, 5);
    expect(left.z).toBeCloseTo(-right.z, 5);

    const extreme: ArticulationPose = {
      jawOpen: 5,
      lipRounding: -5,
      lipClosure: 'open',
      tongueTipX: 2,
      tongueTipY: 2,
      tongueBodyX: 2,
      tongueBodyY: 2,
      velumOpen: false,
      voiced: true,
      airflow: 'smooth'
    };
    const kin = computeMouth3DSpine(extreme);
    expect(kin.spine.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y))).toBe(true);
    expect(kin.tip.y).toBeLessThanOrEqual(palateCeiling3D(kin.tip.x, 0));
  });
});

describe('Mandarin word speaking animation', () => {
  it('strips tone marks while preserving ü and splits multi-syllable pinyin accurately', () => {
    expect(stripPinyinTones('nǚ')).toBe('nü');
    expect(stripPinyinTones('zàijiàn')).toBe('zaijian');
    expect(splitPinyinSyllables('xièxie')).toEqual(['xie', 'xie']);
    expect(splitPinyinSyllables('zàijiàn')).toEqual(['zai', 'jian']);
    expect(splitPinyinSyllables('zhōng')).toEqual(['zhong']);
  });

  it('builds valid animated mouth sequences for every example word in MANDARIN_PHONEMES', () => {
    for (const phoneme of MANDARIN_PHONEMES) {
      for (const ex of phoneme.examples) {
        const plan = buildWordAnimationPlan(ex.hanzi, ex.pinyin);
        expect(plan.keyframes.length).toBeGreaterThanOrEqual(2);
        expect(plan.totalDurationMs).toBeGreaterThan(200);

        for (const kf of plan.keyframes) {
          expect(kf.transitionMs).toBeGreaterThan(0);
          expect(kf.holdMs).toBeGreaterThan(0);
          const kin3d = computeMouth3DSpine(kf.pose);
          expect(kin3d.spine.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y))).toBe(
            true
          );
        }
      }
    }
  });

  it('captures key Mandarin coarticulation details (nasals, palatals + ü, retroflex apical i, diphthongs)', () => {
    const zhong = buildWordAnimationPlan('中', 'zhōng');
    expect(zhong.keyframes.map((k) => k.label)).toEqual(['zh', 'o', '-ng']);
    expect(zhong.keyframes[0].pose.tongueTipX).toBeGreaterThan(0.7);
    expect(zhong.keyframes[1].pose.lipRounding).toBeGreaterThan(0.6);
    expect(zhong.keyframes[2].pose.velumOpen).toBe(true);

    const qu = buildWordAnimationPlan('去', 'qù');
    expect(qu.keyframes.map((k) => k.label)).toEqual(['q', 'ü']);
    expect(qu.keyframes[1].pose.lipRounding).toBeGreaterThan(0.8);
    expect(qu.keyframes[1].pose.tongueBodyX).toBeLessThan(0.3);

    const chi = buildWordAnimationPlan('吃', 'chī');
    expect(chi.keyframes[1].pose.voiced).toBe(true);
    expect(chi.keyframes[1].pose.tongueTipX).toBeGreaterThan(0.7);

    const mao = buildWordAnimationPlan('猫', 'māo');
    expect(mao.keyframes.map((k) => k.label)).toEqual(['m', 'a', 'o']);
    expect(mao.keyframes[0].pose.lipClosure).toBe('bilabial');
    expect(mao.keyframes[1].pose.jawOpen).toBeGreaterThan(0.8);
    expect(mao.keyframes[2].pose.lipRounding).toBeGreaterThan(0.6);
  });

  it('produces fluid, jump-free 60fps trajectories with zero overshoot across lip closures and tongue curls', () => {
    // Monotone cubic stays strictly bounded between knots (zero overshoot)
    const times = [0, 200, 500, 800];
    const vals = [0, 1, 1, 0];
    for (let t = 0; t <= 800; t += 10) {
      const v = sampleMonotoneCubic(times, vals, t);
      expect(v).toBeGreaterThanOrEqual(-1e-6);
      expect(v).toBeLessThanOrEqual(1 + 1e-6);
    }

    // Verify 16ms (~60fps) step continuity for bilabial (māo), labiodental (fàn), and retroflex-nasal (zhōng)
    const cases = [
      { phonemeId: 'm', hanzi: '猫', pinyin: 'māo' },
      { phonemeId: 'f', hanzi: '饭', pinyin: 'fàn' },
      { phonemeId: 'zh', hanzi: '中', pinyin: 'zhōng' }
    ];

    for (const c of cases) {
      const plan = buildWordAnimationPlan(c.hanzi, c.pinyin);
      expect(plan.knotTimes.length).toBe(plan.keyframes.length);
      expect(plan.knotTimes[0]).toBe(0);
      expect(plan.knotTimes[plan.knotTimes.length - 1]).toBe(plan.totalDurationMs);

      let prevFrame = sampleWordTrajectory(plan, 0);
      let prevKin = computeMouth3DSpine(prevFrame.pose, prevFrame.blend);

      for (let t = 16; t <= plan.totalDurationMs; t += 16) {
        const frame = sampleWordTrajectory(plan, t);
        const kin = computeMouth3DSpine(frame.pose, frame.blend);

        // No channel or 3D landmark should ever jump abruptly in a single 16ms frame
        expect(Math.abs(frame.pose.jawOpen - prevFrame.pose.jawOpen)).toBeLessThan(0.14);
        expect(Math.abs(frame.blend.bilabialWeight - prevFrame.blend.bilabialWeight)).toBeLessThan(
          0.16
        );
        expect(
          Math.abs(frame.blend.labiodentalWeight - prevFrame.blend.labiodentalWeight)
        ).toBeLessThan(0.16);
        expect(Math.abs(frame.blend.velumProgress - prevFrame.blend.velumProgress)).toBeLessThan(
          0.16
        );
        expect(Math.hypot(kin.tip.x - prevKin.tip.x, kin.tip.y - prevKin.tip.y)).toBeLessThan(0.16);
        expect(
          Math.hypot(kin.blade.x - prevKin.blade.x, kin.blade.y - prevKin.blade.y)
        ).toBeLessThan(0.16);

        prevFrame = frame;
        prevKin = kin;
      }

      // Scrubbing to 0 hits first sound peak; scrubbing to totalDurationMs hits final sound peak
      const startFrame = sampleWordTrajectory(plan, 0);
      const endFrame = sampleWordTrajectory(plan, plan.totalDurationMs);
      expect(startFrame.pose.jawOpen).toBeCloseTo(plan.keyframes[0].pose.jawOpen, 3);
      expect(endFrame.done).toBe(true);
      expect(endFrame.pose.jawOpen).toBeCloseTo(
        plan.keyframes[plan.keyframes.length - 1].pose.jawOpen,
        3
      );
    }
  });
});

describe('Mandarin four tones trainer', () => {
  it('models accurate Chao 1..5 pitch contours, frequencies, and NaN-free SVG paths', () => {
    expect(MANDARIN_TONES.map((t) => t.tone)).toEqual([1, 2, 3, 4, 5]);

    // Tone 1: high and flat (~5)
    expect(sampleTonePitchLevel(1, 0)).toBeGreaterThan(4.7);
    expect(sampleTonePitchLevel(1, 0.5)).toBeGreaterThan(4.8);
    expect(sampleTonePitchLevel(1, 1)).toBeGreaterThan(4.7);

    // Tone 2: rising (mid -> high)
    expect(sampleTonePitchLevel(2, 1)).toBeGreaterThan(sampleTonePitchLevel(2, 0) + 1.5);

    // Tone 3: dipping low near middle, then rising
    const t3Start = sampleTonePitchLevel(3, 0);
    const t3Mid = sampleTonePitchLevel(3, 0.4);
    const t3End = sampleTonePitchLevel(3, 1);
    expect(t3Mid).toBeLessThan(1.4);
    expect(t3Mid).toBeLessThan(t3Start);
    expect(t3End).toBeGreaterThan(t3Mid + 1.5);

    // Tone 4: sharp falling (high -> low)
    expect(sampleTonePitchLevel(4, 0)).toBeGreaterThan(4.8);
    expect(sampleTonePitchLevel(4, 1)).toBeLessThan(1.2);

    // Frequency increases monotonically with pitch level
    expect(chaoLevelToHz(5)).toBeGreaterThan(chaoLevelToHz(3));
    expect(chaoLevelToHz(3)).toBeGreaterThan(chaoLevelToHz(1));

    const box = { left: 46, right: 392, top: 18, bottom: 130 };
    for (const t of MANDARIN_TONES) {
      const path = buildToneSvgPath(t.tone, box);
      expect(path).not.toContain('NaN');
      expect(path.startsWith('M ')).toBe(true);
    }
  });

  it('builds valid word animations for every tone minimal-pair syllable', () => {
    for (const set of TONE_MINIMAL_PAIRS) {
      expect(set.items.length).toBeGreaterThanOrEqual(4);
      for (const item of set.items) {
        const plan = buildWordAnimationPlan(item.hanzi, item.pinyin);
        expect(plan.keyframes.length).toBeGreaterThanOrEqual(2);
      }
    }
  });
});

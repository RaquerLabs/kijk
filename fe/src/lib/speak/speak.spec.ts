import { describe, expect, it } from 'vitest';
import {
  computeFrontView,
  computeSideView,
  findPhoneme,
  MANDARIN_PHONEMES,
  palateCeilingY,
  PHONEME_GROUPS,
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
  });
});

describe('Mouth & tongue SVG geometry', () => {
  it('renders clean NaN-free SVG paths for every preset in both views', () => {
    for (const p of MANDARIN_PHONEMES) {
      const side = computeSideView(p.pose);
      const front = computeFrontView(p.pose);

      for (const path of [
        side.headUpperPath,
        side.nasalCavityPath,
        side.upperToothPath,
        side.velumPath,
        side.lowerJawPath,
        side.lowerToothPath,
        side.tonguePath,
        front.outerLipPath
      ]) {
        expect(path).not.toContain('NaN');
        expect(path).not.toContain('undefined');
        expect(path.length).toBeGreaterThan(10);
      }

      // Tongue tip and body never clip above the oral palate ceiling
      expect(side.tongueTip.y).toBeGreaterThanOrEqual(
        palateCeilingY(side.tongueTip.x, p.pose.velumOpen)
      );
      expect(side.tongueBody.y).toBeGreaterThanOrEqual(
        palateCeilingY(side.tongueBody.x, p.pose.velumOpen)
      );
    }
  });

  it('produces nasal air paths for m, n, ng and aspirated burst streaks for ch, q, c', () => {
    for (const id of ['m', 'n', 'ng']) {
      const side = computeSideView(findPhoneme(id).pose);
      expect(side.velumOpen).toBe(true);
      expect(side.nasalAirPath).toBeTruthy();
    }

    for (const id of ['ch', 'q', 'c']) {
      const side = computeSideView(findPhoneme(id).pose);
      const front = computeFrontView(findPhoneme(id).pose);
      expect(side.burstPaths.length).toBe(3);
      expect(front.burstPaths.length).toBe(3);
    }

    const zhSide = computeSideView(findPhoneme('zh').pose);
    expect(zhSide.stopPoint).not.toBeNull();
    expect(zhSide.burstPaths.length).toBe(0);
  });

  it('handles bilabial, labiodental, lateral, and extreme out-of-range poses safely', () => {
    const mFront = computeFrontView(findPhoneme('m').pose);
    expect(mFront.lipSeamPath).toBeTruthy();
    expect(mFront.innerOpeningPath).toBe('');

    const fFront = computeFrontView(findPhoneme('f').pose);
    expect(fFront.upperTeethPath).toBeTruthy();
    expect(fFront.lowerTeethPath).toBeNull();

    const lFront = computeFrontView(findPhoneme('l').pose);
    expect(lFront.lateralArrowPaths.length).toBe(2);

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
    const side = computeSideView(extreme);
    expect(side.tonguePath).not.toContain('NaN');
    expect(side.tongueTip.y).toBeGreaterThanOrEqual(palateCeilingY(side.tongueTip.x, false));
  });
});

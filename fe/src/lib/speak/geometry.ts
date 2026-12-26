import type { ArticulationPose } from './types';

export interface Point {
  x: number;
  y: number;
}

export interface SideViewGeometry {
  headUpperPath: string;
  nasalCavityPath: string;
  upperToothPath: string;
  velumPath: string;
  lowerJawPath: string;
  lowerToothPath: string;
  tonguePath: string;
  tongueTip: Point;
  tongueBody: Point;
  contactPoint: Point | null;
  oralAirPath: string | null;
  turbulencePath: string | null;
  nasalAirPath: string | null;
  burstPaths: string[];
  stopPoint: Point | null;
  lateralNotePoint: Point | null;
  voiced: boolean;
  velumOpen: boolean;
}

export interface FrontViewGeometry {
  outerLipPath: string;
  innerOpeningPath: string;
  lipSeamPath: string | null;
  upperTeethPath: string | null;
  lowerTeethPath: string | null;
  tonguePath: string | null;
  lateralArrowPaths: string[];
  burstPaths: string[];
  lipClosure: ArticulationPose['lipClosure'];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function fmt(n: number): string {
  return Number(n.toFixed(1)).toString();
}

function pt(p: Point): string {
  return `${fmt(p.x)} ${fmt(p.y)}`;
}

/**
 * Rotate a point around the jaw pivot (TMJ) so jaw opening swings
 * downward and slightly backward like a real mandible.
 */
const JAW_PIVOT: Point = { x: 248, y: 178 };

function rotateJaw(p: Point, jawOpen: number): Point {
  // Negative angle in SVG coordinates swings left-of-pivot points downward (+y).
  const theta = -clamp(jawOpen, 0, 1) * 0.27;
  const dx = p.x - JAW_PIVOT.x;
  const dy = p.y - JAW_PIVOT.y;
  const cos = Math.cos(theta);
  const sin = Math.sin(theta);
  return {
    x: JAW_PIVOT.x + dx * cos - dy * sin,
    y: JAW_PIVOT.y + dx * sin + dy * cos
  };
}

/**
 * Exact Y coordinate of the oral roof (teeth -> gum ridge -> hard palate -> velum)
 * so the tongue can press cleanly against landmarks without ever clipping into bone.
 */
export function palateCeilingY(x: number, velumOpen: boolean): number {
  if (x <= 125) return 154;
  if (x <= 142) {
    // Upper teeth back to alveolar ridge
    return lerp(153, 146, (x - 125) / 17);
  }
  if (x <= 164) {
    // Alveolar ridge curving upward into hard palate
    const t = (x - 142) / 22;
    return lerp(146, 128, t * t * (3 - 2 * t));
  }
  if (x <= 202) {
    // Front hard palate arch to apex
    const t = (x - 164) / 38;
    return lerp(128, 117, Math.sin((t * Math.PI) / 2));
  }
  if (x <= 246) {
    // Back hard palate gently sloping to velum hinge
    const t = (x - 202) / 44;
    return lerp(117, 123, t * t);
  }
  // Velum region: slopes down further when velum is lowered
  const t = clamp((x - 246) / 36, 0, 1);
  return lerp(123, velumOpen ? 156 : 134, t);
}

/**
 * Builds a smooth open cubic Bezier segment string from ordered points (Catmull-Rom).
 */
function smoothCurveSegments(points: Point[], tension = 0.22): string {
  if (points.length < 2) return '';
  let d = '';
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1: Point = {
      x: p1.x + (p2.x - p0.x) * tension,
      y: p1.y + (p2.y - p0.y) * tension
    };
    const cp2: Point = {
      x: p2.x - (p3.x - p1.x) * tension,
      y: p2.y - (p3.y - p1.y) * tension
    };
    d += ` C ${pt(cp1)}, ${pt(cp2)}, ${pt(p2)}`;
  }
  return d;
}

/**
 * Build a small zigzag/wavy friction overlay along a short segment around `center`.
 */
function buildTurbulenceWave(from: Point, to: Point, waves = 4, amp = 4): string {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;
  let d = `M ${pt(from)}`;
  for (let i = 0; i < waves; i++) {
    const tMid = (i + 0.5) / waves;
    const tEnd = (i + 1) / waves;
    const sign = i % 2 === 0 ? 1 : -1;
    const ctrl: Point = {
      x: lerp(from.x, to.x, tMid) + nx * amp * sign,
      y: lerp(from.y, to.y, tMid) + ny * amp * sign
    };
    const end: Point = {
      x: lerp(from.x, to.x, tEnd),
      y: lerp(from.y, to.y, tEnd)
    };
    d += ` Q ${pt(ctrl)}, ${pt(end)}`;
  }
  return d;
}

export function computeSideView(pose: ArticulationPose, velumProgress?: number): SideViewGeometry {
  const jaw = clamp(pose.jawOpen, 0, 1);
  const rounding = clamp(pose.lipRounding, -1, 1);
  const protrude = Math.max(0, rounding) * 11;
  const spreadPull = Math.max(0, -rounding) * 4;
  const lipShiftX = -protrude + spreadPull;

  // 1. Upper head, nose, philtrum, upper lip, hard palate, back of head
  const upperLipCrest: Point = {
    x: 89 + lipShiftX,
    y: pose.lipClosure === 'bilabial' ? 148 : 144 + Math.max(0, rounding) * 3
  };
  const upperLipInner: Point = {
    x: 96 + lipShiftX * 0.7,
    y: pose.lipClosure === 'bilabial' ? 160 : 156 + Math.max(0, rounding) * 2
  };

  const headUpperPath = [
    'M 134 14',
    'C 130 42, 118 62, 102 82',
    'L 72 114',
    'Q 66 121, 76 125',
    'L 100 127',
    `Q ${fmt(94 + lipShiftX * 0.4)} 135, ${pt(upperLipCrest)}`,
    `Q ${fmt(85 + lipShiftX)} 155, ${pt(upperLipInner)}`,
    'Q 106 156, 113 152',
    'L 125 153',
    // Alveolar ridge & hard palate roof
    'C 134 151, 141 147, 148 141',
    'C 158 132, 174 117, 202 117',
    'C 222 117, 236 119, 246 123',
    // Back of velum base & nasal roof cut
    'L 256 107',
    'L 118 110',
    'Q 92 112, 82 121',
    'C 96 86, 134 48, 186 44',
    'C 238 40, 276 66, 298 104',
    'C 305 116, 308 134, 309 162',
    'C 311 210, 308 265, 310 330',
    'L 346 330',
    'L 340 14',
    'Z'
  ].join(' ');

  // 2. Nasal cavity highlight region (behind nostril, above hard palate)
  const nasalCavityPath = [
    'M 82 121',
    'C 96 86, 134 48, 186 44',
    'C 238 40, 276 66, 298 104',
    'C 303 114, 306 126, 308 142',
    'L 276 144',
    'C 272 124, 264 112, 256 107',
    'L 118 110',
    'Q 92 112, 82 121',
    'Z'
  ].join(' ');

  // 3. Upper incisor tooth (fixed)
  const upperToothPath = 'M 113 152 L 114 173 Q 119 176, 123 172 L 125 153 Z';

  // 4. Velum (soft palate + uvula) — pivots smoothly between closed & open
  const vOpen = velumProgress !== undefined ? clamp(velumProgress, 0, 1) : pose.velumOpen ? 1 : 0;
  const velumBackTop: Point = { x: lerp(306, 278, vOpen), y: lerp(124, 140, vOpen) };
  const uvulaTip: Point = { x: lerp(298, 268, vOpen), y: lerp(142, 168, vOpen) };
  const velumUnderside: Point = { x: lerp(276, 258, vOpen), y: lerp(136, 146, vOpen) };

  const velumPath = [
    'M 256 107',
    `Q ${fmt(lerp(286, 274, vOpen))} ${fmt(lerp(110, 120, vOpen))}, ${pt(velumBackTop)}`,
    `Q ${fmt(lerp(307, 278, vOpen))} ${fmt(lerp(136, 158, vOpen))}, ${pt(uvulaTip)}`,
    `Q ${fmt(lerp(288, 260, vOpen))} ${fmt(lerp(144, 166, vOpen))}, ${pt(velumUnderside)}`,
    'Q 256 128, 246 123',
    'Z'
  ].join(' ');

  // 5. Lower jaw, chin, lower lip, lower teeth
  const effectiveJaw = pose.lipClosure === 'bilabial' ? Math.min(jaw, 0.08) : jaw;

  const baseLowerLipOuter: Point = { x: 92 + lipShiftX, y: 174 };
  const baseLowerLipTop: Point = { x: 98 + lipShiftX * 0.7, y: 168 };
  let lowerLipOuter = rotateJaw(baseLowerLipOuter, effectiveJaw);
  let lowerLipTop = rotateJaw(baseLowerLipTop, effectiveJaw);

  if (pose.lipClosure === 'bilabial') {
    // Press lower lip flush against upper lip bottom
    lowerLipTop = { x: upperLipInner.x, y: upperLipInner.y + 1 };
    lowerLipOuter = { x: upperLipCrest.x + 1, y: upperLipInner.y + 11 };
  } else if (pose.lipClosure === 'labiodental') {
    // Tuck lower lip cleanly under the upper incisors
    lowerLipTop = { x: 113, y: 174 };
    lowerLipOuter = { x: 98, y: 183 };
  }

  const lowerGumFront = rotateJaw({ x: 115, y: 192 }, effectiveJaw);
  const lowerToothTopOuter = rotateJaw({ x: 117, y: 175 }, effectiveJaw);
  const lowerToothTopInner = rotateJaw({ x: 124, y: 176 }, effectiveJaw);
  const lowerGumBack = rotateJaw({ x: 126, y: 194 }, effectiveJaw);
  const chinFront = rotateJaw({ x: 96, y: 214 }, effectiveJaw);
  const chinBottom = rotateJaw({ x: 116, y: 242 }, effectiveJaw);
  const underJaw = rotateJaw({ x: 196, y: 248 }, effectiveJaw * 0.55);

  const lowerToothPath = `M ${pt(lowerGumFront)} L ${pt(lowerToothTopOuter)} Q ${fmt(
    (lowerToothTopOuter.x + lowerToothTopInner.x) / 2
  )} ${fmt(lowerToothTopOuter.y - 2)}, ${pt(lowerToothTopInner)} L ${pt(lowerGumBack)} Z`;

  const lowerJawPath = [
    `M ${pt(lowerGumBack)}`,
    `L ${pt(lowerGumFront)}`,
    `Q ${fmt(lowerLipTop.x + 8)} ${fmt(lowerLipTop.y + 14)}, ${pt(lowerLipTop)}`,
    `Q ${fmt(lowerLipOuter.x - 5)} ${fmt(lowerLipTop.y + 3)}, ${pt(lowerLipOuter)}`,
    `Q ${fmt(chinFront.x - 2)} ${fmt((lowerLipOuter.y + chinFront.y) / 2)}, ${pt(chinFront)}`,
    `Q ${fmt(chinFront.x + 2)} ${fmt(chinBottom.y)}, ${pt(chinBottom)}`,
    `Q ${fmt((chinBottom.x + underJaw.x) / 2)} ${fmt(chinBottom.y + 10)}, ${pt(underJaw)}`,
    'Q 222 262, 224 330',
    'L 254 330',
    'L 252 254',
    `Q 214 ${fmt(underJaw.y - 12)}, ${fmt(lowerGumBack.x + 16)} ${fmt(lowerGumBack.y + 18)}`,
    `Q ${fmt(lowerGumBack.x + 4)} ${fmt(lowerGumBack.y + 10)}, ${pt(lowerGumBack)}`,
    'Z'
  ].join(' ');

  // 6. Parametric Tongue (smooth spline clamped cleanly under the oral roof)
  const tipXNorm = clamp(pose.tongueTipX, 0, 1);
  const tipYNorm = clamp(pose.tongueTipY, 0, 1);
  const bodyXNorm = clamp(pose.tongueBodyX, 0, 1);
  const bodyYNorm = clamp(pose.tongueBodyY, 0, 1);

  const jawDropPx = effectiveJaw * 32;

  // Tongue tip coordinates
  const rawTipX = lerp(126, 178, tipXNorm);
  const tipCeiling = palateCeilingY(rawTipX, pose.velumOpen) + 2;
  const tipFloor = 194 + jawDropPx * 0.72;
  const tongueTip: Point = {
    x: rawTipX,
    y: clamp(lerp(tipFloor, tipCeiling, tipYNorm), tipCeiling, 224)
  };

  // Tongue body (dorsum) coordinates
  const rawBodyX = lerp(168, 248, bodyXNorm);
  const bodyCeiling = palateCeilingY(rawBodyX, pose.velumOpen) + 2;
  const bodyFloor = 196 + jawDropPx * 0.55;
  const tongueBody: Point = {
    x: rawBodyX,
    y: clamp(lerp(bodyFloor, bodyCeiling, bodyYNorm), bodyCeiling, 226)
  };

  // Ensure blade sits smoothly between tip & body without kinking
  const bladeX = clamp(lerp(tongueTip.x, tongueBody.x, 0.45), tongueTip.x + 8, tongueBody.x - 6);
  const bladeCeiling = palateCeilingY(bladeX, pose.velumOpen) + 3;
  // Retroflex dip right behind curled tip vs high arch for palatal/i
  const isCurled = tipXNorm > 0.65 && tipYNorm > 0.65;
  const bladeBias = isCurled ? 10 : bodyXNorm < 0.3 && bodyYNorm > 0.75 ? -10 : -2;
  const tongueBlade: Point = {
    x: bladeX,
    y: clamp(lerp(tongueTip.y, tongueBody.y, 0.52) + bladeBias, bladeCeiling, 226)
  };

  // Back of tongue smoothly descending toward pharynx
  const backX = Math.max(tongueBody.x + 22, 262);
  const backCeiling = palateCeilingY(Math.min(backX, 272), pose.velumOpen) + 5;
  const tongueBack: Point = {
    x: clamp(backX, 256, 276),
    y: clamp(lerp(182, 148, bodyXNorm * bodyYNorm), backCeiling, 206)
  };

  const tongueRoot: Point = {
    x: lerp(272, 266, bodyXNorm * 0.4),
    y: 222
  };
  const epiglottisBase: Point = { x: 256, y: 248 };

  // Underside of tongue tip anchors into the mouth floor behind lower teeth
  const subTip: Point = {
    x: isCurled ? tongueTip.x - 16 : Math.min(tongueTip.x + 4, lowerGumBack.x + 14),
    y: Math.max(tongueTip.y + (isCurled ? 18 : 13), lowerGumBack.y - 4)
  };
  const mouthFloorFront: Point = {
    x: lowerGumBack.x + 4,
    y: lowerGumBack.y + 8
  };
  const mouthFloorMid: Point = {
    x: 186,
    y: 234 + jawDropPx * 0.35
  };

  const spinePoints: Point[] = [
    subTip,
    tongueTip,
    tongueBlade,
    tongueBody,
    tongueBack,
    tongueRoot,
    epiglottisBase
  ];

  const tonguePath = [
    `M ${pt(mouthFloorFront)}`,
    `Q ${fmt(mouthFloorFront.x + 2)} ${fmt((mouthFloorFront.y + subTip.y) / 2)}, ${pt(subTip)}`,
    smoothCurveSegments(spinePoints, 0.2),
    `Q 234 252, ${pt(mouthFloorMid)}`,
    `Q ${fmt((mouthFloorMid.x + mouthFloorFront.x) / 2)} ${fmt(mouthFloorMid.y - 4)}, ${pt(mouthFloorFront)}`,
    'Z'
  ].join(' ');

  // 7. Active contact / constriction highlight point
  let contactPoint: Point | null = null;
  if (pose.lipClosure === 'bilabial') {
    contactPoint = { x: upperLipInner.x - 2, y: upperLipInner.y };
  } else if (pose.lipClosure === 'labiodental') {
    contactPoint = { x: 114, y: 173 };
  } else if (tipYNorm >= 0.92) {
    contactPoint = { x: tongueTip.x, y: tongueTip.y - 1 };
  } else if (bodyYNorm >= 0.92) {
    contactPoint = { x: tongueBody.x, y: tongueBody.y - 1 };
  }

  // 8. Airflow paths (throat -> oral / nasal / turbulent / aspirated / stop / lateral)
  const lipExitY = (upperLipInner.y + lowerLipTop.y) / 2;
  const lipExitX = Math.min(upperLipCrest.x, lowerLipOuter.x) - 18;

  const oralMidY = Math.min(
    (palateCeilingY(tongueBody.x, pose.velumOpen) + tongueBody.y) / 2,
    tongueBody.y - 7
  );
  const frontMidY = Math.min(
    (palateCeilingY(tongueTip.x, pose.velumOpen) + tongueTip.y) / 2,
    tongueTip.y - 6
  );

  let oralAirPath: string | null = null;
  let turbulencePath: string | null = null;
  let nasalAirPath: string | null = null;
  let burstPaths: string[] = [];
  let stopPoint: Point | null = null;
  let lateralNotePoint: Point | null = null;

  // Nasal streamline whenever velum is open or airflow === 'nasal'
  if (pose.velumOpen || pose.airflow === 'nasal') {
    nasalAirPath = [
      'M 284 314',
      'C 290 258, 294 196, 294 146',
      'C 294 108, 268 74, 214 66',
      'C 162 58, 122 82, 92 114',
      'L 56 124'
    ].join(' ');
  }

  if (pose.airflow === 'smooth') {
    oralAirPath = [
      'M 282 314',
      'C 286 254, 290 198, 280 164',
      `C 270 138, ${fmt(tongueBody.x + 18)} ${fmt(oralMidY - 2)}, ${fmt(tongueBody.x)} ${fmt(oralMidY)}`,
      `C ${fmt(tongueBlade.x)} ${fmt((oralMidY + frontMidY) / 2)}, ${fmt(tongueTip.x)} ${fmt(frontMidY)}, ${fmt(lipExitX)} ${fmt(lipExitY)}`
    ].join(' ');
  } else if (pose.airflow === 'turbulent') {
    // Identify narrowest constriction point for the wavy friction highlight
    let pinch: Point;
    if (pose.lipClosure === 'labiodental') {
      pinch = { x: 112, y: 171 };
    } else if (bodyYNorm >= tipYNorm) {
      pinch = { x: tongueBody.x, y: oralMidY };
    } else {
      pinch = { x: tongueTip.x, y: frontMidY };
    }

    oralAirPath = [
      'M 282 314',
      'C 286 256, 290 198, 280 164',
      `Q ${fmt((280 + pinch.x) / 2)} ${fmt(Math.min(144, pinch.y))}, ${fmt(pinch.x + 16)} ${fmt(pinch.y)}`
    ].join(' ');

    turbulencePath = buildTurbulenceWave(
      { x: pinch.x + 16, y: pinch.y },
      { x: Math.min(pinch.x - 36, lipExitX), y: lipExitY },
      5,
      4.5
    );
  } else if (pose.airflow === 'stop' || pose.airflow === 'aspirated') {
    const block: Point = contactPoint ?? { x: tongueTip.x, y: tongueTip.y - 3 };
    stopPoint = block;
    oralAirPath = [
      'M 282 314',
      'C 286 256, 290 198, 280 164',
      `Q ${fmt((280 + block.x) / 2)} ${fmt(Math.min(148, block.y))}, ${fmt(block.x + 14)} ${fmt(block.y + 4)}`
    ].join(' ');

    if (pose.airflow === 'aspirated') {
      const bx = lipExitX + 4;
      const by = lipExitY;
      burstPaths = [
        `M ${fmt(bx)} ${fmt(by - 6)} Q ${fmt(bx - 20)} ${fmt(by - 14)}, ${fmt(bx - 38)} ${fmt(by - 20)}`,
        `M ${fmt(bx)} ${fmt(by)} L ${fmt(bx - 44)} ${fmt(by)}`,
        `M ${fmt(bx)} ${fmt(by + 6)} Q ${fmt(bx - 20)} ${fmt(by + 14)}, ${fmt(bx - 38)} ${fmt(by + 20)}`
      ];
    }
  } else if (pose.airflow === 'lateral') {
    // Air curves around the side of the tongue while tip touches the gum ridge
    oralAirPath = [
      'M 282 314',
      'C 286 256, 290 198, 280 166',
      `C 262 150, ${fmt(tongueBody.x)} ${fmt(tongueBody.y + 6)}, ${fmt(tongueTip.x + 6)} ${fmt(tongueTip.y + 18)}`,
      `Q ${fmt(tongueTip.x - 16)} ${fmt(lipExitY + 6)}, ${fmt(lipExitX)} ${fmt(lipExitY)}`
    ].join(' ');
    lateralNotePoint = { x: tongueTip.x + 4, y: tongueTip.y + 20 };
  }

  return {
    headUpperPath,
    nasalCavityPath,
    upperToothPath,
    velumPath,
    lowerJawPath,
    lowerToothPath,
    tonguePath,
    tongueTip,
    tongueBody,
    contactPoint,
    oralAirPath,
    turbulencePath,
    nasalAirPath,
    burstPaths,
    stopPoint,
    lateralNotePoint,
    voiced: pose.voiced,
    velumOpen: pose.velumOpen
  };
}

/**
 * Compute front-facing mouth schematic (`viewBox="0 0 220 200"`).
 * Shows lip spread vs rounding, teeth visibility, labiodental tuck, and visible tongue.
 */
export function computeFrontView(pose: ArticulationPose): FrontViewGeometry {
  const cx = 110;
  const cy = 104;
  const jaw = clamp(pose.jawOpen, 0, 1);
  const rounding = clamp(pose.lipRounding, -1, 1);

  // Mouth corner half-width: wide for spread (-1), narrow for rounded (+1)
  const halfW = lerp(58, 24, (rounding + 1) / 2);

  // Inner opening vertical half-height
  const rawOpenH =
    pose.lipClosure === 'bilabial'
      ? 0
      : pose.lipClosure === 'labiodental'
        ? 6
        : lerp(5, 34, jaw) * lerp(1, 0.72, Math.max(0, rounding));

  const innerHalfW =
    pose.lipClosure === 'bilabial'
      ? halfW * 0.85
      : Math.max(10, halfW - lerp(10, 8, (rounding + 1) / 2));

  // Lip thickness looks fuller when rounded
  const upperLipThick = lerp(11, 16, (rounding + 1) / 2);
  const lowerLipThick = lerp(13, 19, (rounding + 1) / 2);

  const cupidsDip = lerp(4.5, 1.5, Math.max(0, rounding));
  const cornerY = cy + lerp(-4, 2, (rounding + 1) / 2) + jaw * 3;
  const topY = cy - rawOpenH - upperLipThick;
  const bottomY = cy + rawOpenH + lowerLipThick;

  // Outer lip contour (classic cupid's bow top, rounded bottom)
  const outerLipPath = [
    `M ${fmt(cx - halfW)} ${fmt(cornerY)}`,
    `C ${fmt(cx - halfW * 0.65)} ${fmt(topY)}, ${fmt(cx - halfW * 0.25)} ${fmt(topY - 2)}, ${fmt(cx)} ${fmt(topY + cupidsDip)}`,
    `C ${fmt(cx + halfW * 0.25)} ${fmt(topY - 2)}, ${fmt(cx + halfW * 0.65)} ${fmt(topY)}, ${fmt(cx + halfW)} ${fmt(cornerY)}`,
    `C ${fmt(cx + halfW * 0.72)} ${fmt(bottomY + 2)}, ${fmt(cx - halfW * 0.72)} ${fmt(bottomY + 2)}, ${fmt(cx - halfW)} ${fmt(cornerY)}`,
    'Z'
  ].join(' ');

  if (pose.lipClosure === 'bilabial') {
    const lipSeamPath = `M ${fmt(cx - innerHalfW)} ${fmt(cornerY)} Q ${fmt(cx)} ${fmt(cornerY + 2)}, ${fmt(cx + innerHalfW)} ${fmt(cornerY)}`;
    return {
      outerLipPath,
      innerOpeningPath: '',
      lipSeamPath,
      upperTeethPath: null,
      lowerTeethPath: null,
      tonguePath: null,
      lateralArrowPaths: [],
      burstPaths: [],
      lipClosure: pose.lipClosure
    };
  }

  // Inner oral opening contour
  const openTopY = cy - rawOpenH;
  const openBottomY = cy + rawOpenH;
  const innerOpeningPath = [
    `M ${fmt(cx - innerHalfW)} ${fmt(cornerY)}`,
    `Q ${fmt(cx)} ${fmt(openTopY - rawOpenH * 0.35)}, ${fmt(cx + innerHalfW)} ${fmt(cornerY)}`,
    `Q ${fmt(cx)} ${fmt(openBottomY + rawOpenH * 0.45)}, ${fmt(cx - innerHalfW)} ${fmt(cornerY)}`,
    'Z'
  ].join(' ');

  // Upper teeth strip (hidden when lips are tightly pursed)
  const showTeeth = rounding < 0.72 || pose.lipClosure === 'labiodental';
  const teethW = innerHalfW * 0.78;
  const teethH = pose.lipClosure === 'labiodental' ? 11 : Math.min(12, rawOpenH * 0.62 + 4);
  const upperTeethPath = showTeeth
    ? [
        `M ${fmt(cx - teethW)} ${fmt(openTopY - 2)}`,
        `L ${fmt(cx + teethW)} ${fmt(openTopY - 2)}`,
        `L ${fmt(cx + teethW * 0.92)} ${fmt(openTopY + teethH)}`,
        `Q ${fmt(cx)} ${fmt(openTopY + teethH + 2)}, ${fmt(cx - teethW * 0.92)} ${fmt(openTopY + teethH)}`,
        'Z'
      ].join(' ')
    : null;

  // Lower teeth visible when jaw opens moderately and not labiodental
  const showLowerTeeth = showTeeth && jaw > 0.35 && pose.lipClosure !== 'labiodental';
  const lowerTeethH = Math.min(9, (jaw - 0.3) * 14);
  const lowerTeethPath = showLowerTeeth
    ? [
        `M ${fmt(cx - teethW * 0.85)} ${fmt(openBottomY + 2)}`,
        `L ${fmt(cx - teethW * 0.78)} ${fmt(openBottomY - lowerTeethH)}`,
        `Q ${fmt(cx)} ${fmt(openBottomY - lowerTeethH - 1)}, ${fmt(cx + teethW * 0.78)} ${fmt(openBottomY - lowerTeethH)}`,
        `L ${fmt(cx + teethW * 0.85)} ${fmt(openBottomY + 2)}`,
        'Z'
      ].join(' ')
    : null;

  // Tongue visible inside mouth opening (narrower for lateral /l/, higher when tip/body raised)
  const tongueLift = Math.max(pose.tongueTipY * 0.85, pose.tongueBodyY * 0.65);
  const tongueTopY = lerp(openBottomY - 2, openTopY + 5, tongueLift);
  const tongueW = pose.airflow === 'lateral' ? innerHalfW * 0.46 : innerHalfW * 0.82;
  const tonguePath =
    pose.lipClosure === 'labiodental'
      ? null
      : [
          `M ${fmt(cx - tongueW)} ${fmt(openBottomY + 6)}`,
          `Q ${fmt(cx)} ${fmt(tongueTopY - 4)}, ${fmt(cx + tongueW)} ${fmt(openBottomY + 6)}`,
          'Z'
        ].join(' ');

  // Lateral airflow arrows around sides of tongue for /l/
  const lateralArrowPaths =
    pose.airflow === 'lateral'
      ? [
          `M ${fmt(cx - tongueW - 10)} ${fmt(cy - 6)} Q ${fmt(cx - tongueW - 14)} ${fmt(cy + 2)}, ${fmt(cx - tongueW - 8)} ${fmt(cy + 10)}`,
          `M ${fmt(cx + tongueW + 10)} ${fmt(cy - 6)} Q ${fmt(cx + tongueW + 14)} ${fmt(cy + 2)}, ${fmt(cx + tongueW + 8)} ${fmt(cy + 10)}`
        ]
      : [];

  // Aspirated puff cues radiating from lips in front view
  const burstPaths =
    pose.airflow === 'aspirated'
      ? [
          `M ${fmt(cx - 18)} ${fmt(bottomY + 10)} L ${fmt(cx - 26)} ${fmt(bottomY + 24)}`,
          `M ${fmt(cx)} ${fmt(bottomY + 12)} L ${fmt(cx)} ${fmt(bottomY + 28)}`,
          `M ${fmt(cx + 18)} ${fmt(bottomY + 10)} L ${fmt(cx + 26)} ${fmt(bottomY + 24)}`
        ]
      : [];

  return {
    outerLipPath,
    innerOpeningPath,
    lipSeamPath: null,
    upperTeethPath,
    lowerTeethPath,
    tonguePath,
    lateralArrowPaths,
    burstPaths,
    lipClosure: pose.lipClosure
  };
}

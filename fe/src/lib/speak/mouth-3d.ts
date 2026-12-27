import * as THREE from 'three';
import type { ArticulationPose } from './types';
import type { PoseBlendChannels } from './word-animation';

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface Mouth3DSpine {
  /** Ordered points from tongue root (back/throat) to tongue tip (front). */
  spine: Vec3[];
  tip: Vec3;
  blade: Vec3;
  body: Vec3;
  contactPoint: Vec3 | null;
  jawAngle: number;
  effectiveJaw: number;
  lipHalfWidth: number;
  lipProtrude: number;
  lipOpenHalfH: number;
  bilabialWeight: number;
  labiodentalWeight: number;
  velumOpenFactor: number;
  isCurled: boolean;
}

/**
 * Shared 3D anatomical constants (in Three.js world units).
 * Orientation:
 *   -X = Front (lips, nose, chin)
 *   +X = Back  (palate -> velum -> pharynx/throat)
 *   +Y = Up    (upper teeth, hard palate roof, nasal cavity)
 *   -Y = Down  (lower teeth, tongue floor, chin, larynx)
 *    Z = Left (-Z, far/solid half) to Right (+Z, near/cutaway half)
 */
export const MOUTH_3D = {
  jawPivot: { x: 1.24, y: 0.34, z: 0 } as Vec3,
  archCenterX: 0.12,
  upperArchDepth: 1.58,
  upperArchHalfW: 0.96,
  lowerArchDepth: 1.48,
  lowerArchHalfW: 0.88,
  velumHinge: { x: 0.62, y: 0.94, z: 0 } as Vec3,
  larynxPos: { x: 1.22, y: -1.58, z: 0 } as Vec3
} as const;

/**
 * Mid-sagittal oral roof height Y at horizontal position `x` (front = -1.46, back = +1.1).
 * Models the alveolar (gum) ridge -> hard palate vault -> soft palate (velum) slope.
 */
export function palateCeiling3D(x: number, velumOpenFactor = 0): number {
  if (x <= -1.4) return 0.42;
  if (x <= -1.14) {
    // Upper incisors back to alveolar (gum) ridge
    const t = (x - -1.4) / 0.26;
    return lerp(0.42, 0.58, t * t * (3 - 2 * t));
  }
  if (x <= -0.8) {
    // Alveolar ridge curving upward into hard palate arch
    const t = (x - -1.14) / 0.34;
    return lerp(0.58, 0.94, t * t * (3 - 2 * t));
  }
  if (x <= -0.18) {
    // Hard palate vault apex
    const t = (x - -0.8) / 0.62;
    return lerp(0.94, 1.1, Math.sin((t * Math.PI) / 2));
  }
  if (x <= 0.62) {
    // Posterior hard palate gently sloping toward velum hinge
    const t = (x - -0.18) / 0.8;
    return lerp(1.1, 0.94, t * t);
  }
  // Velum region: slopes down further when velum lowers for nasal sounds
  const t = clamp((x - 0.62) / 0.56, 0, 1);
  return lerp(0.94, lerp(0.74, 0.44, clamp(velumOpenFactor, 0, 1)), t);
}

/**
 * Rotate a point around the jaw TMJ pivot in the sagittal (X-Y) plane.
 * Positive angle swings front points (-X relative to pivot) downward (-Y) and slightly back (+X).
 */
export function rotateAroundJawPivot(p: Vec3, jawAngle: number): Vec3 {
  const dx = p.x - MOUTH_3D.jawPivot.x;
  const dy = p.y - MOUTH_3D.jawPivot.y;
  const cos = Math.cos(jawAngle);
  const sin = Math.sin(jawAngle);
  return {
    x: MOUTH_3D.jawPivot.x + dx * cos - dy * sin,
    y: MOUTH_3D.jawPivot.y + dx * sin + dy * cos,
    z: p.z
  };
}

/**
 * Compute all core 3D kinematic landmarks (jaw angle, tongue spine, lip metrics,
 * contact point) from an ArticulationPose. Pure function — testable without WebGL.
 */
export function computeMouth3DSpine(
  pose: ArticulationPose,
  blendOrVelum?: number | PoseBlendChannels
): Mouth3DSpine {
  const jaw = clamp(pose.jawOpen, 0, 1);
  const rounding = clamp(pose.lipRounding, -1, 1);

  const bilabialWeight =
    typeof blendOrVelum === 'object'
      ? clamp(blendOrVelum.bilabialWeight, 0, 1)
      : pose.lipClosure === 'bilabial'
        ? 1
        : 0;
  const labiodentalWeight =
    typeof blendOrVelum === 'object'
      ? clamp(blendOrVelum.labiodentalWeight, 0, 1)
      : pose.lipClosure === 'labiodental'
        ? 1
        : 0;
  const vOpen =
    typeof blendOrVelum === 'object'
      ? clamp(blendOrVelum.velumProgress, 0, 1)
      : blendOrVelum !== undefined
        ? clamp(blendOrVelum, 0, 1)
        : pose.velumOpen
          ? 1
          : 0;

  // Smoothly dampen jaw opening as lips approach bilabial seal (no abrupt jump!)
  const effectiveJaw = lerp(jaw, Math.min(jaw, 0.04), bilabialWeight);
  const jawAngle = effectiveJaw * 0.4; // natural mandibular swing (~23 deg max)

  const tipXNorm = clamp(pose.tongueTipX, 0, 1);
  const tipYNorm = clamp(pose.tongueTipY, 0, 1);
  const bodyXNorm = clamp(pose.tongueBodyX, 0, 1);
  const bodyYNorm = clamp(pose.tongueBodyY, 0, 1);

  const jawDrop = effectiveJaw * 0.52;

  // Tongue tip: 0 = behind front teeth (-1.26), 0.5 = gum ridge (-0.98), 1 = curled back (-0.66)
  const rawTipX = lerp(-1.26, -0.66, tipXNorm);
  const tipCeiling = palateCeiling3D(rawTipX, vOpen) - 0.13;
  const tipFloor = -0.3 - jawDrop * 0.68;
  const tip: Vec3 = {
    x: rawTipX,
    y: clamp(lerp(tipFloor, tipCeiling, tipYNorm), -0.82, tipCeiling),
    z: 0
  };

  // Tongue body (dorsum): 0 = front hard palate (-0.64), 1 = back velum (+0.58)
  const rawBodyX = lerp(-0.62, 0.58, bodyXNorm);
  const bodyCeiling = palateCeiling3D(rawBodyX, vOpen) - 0.19;
  const bodyFloor = -0.32 - jawDrop * 0.48;
  const body: Vec3 = {
    x: rawBodyX,
    y: clamp(lerp(bodyFloor, bodyCeiling, bodyYNorm), -0.78, bodyCeiling),
    z: 0
  };

  // Continuous C1-smooth blade arch/dip weights (zero discontinuous pop during transitions!)
  const curlWeight = smoothstep(0.48, 0.8, tipXNorm) * smoothstep(0.48, 0.8, tipYNorm);
  const palatalWeight = (1 - smoothstep(0.18, 0.44, bodyXNorm)) * smoothstep(0.58, 0.88, bodyYNorm);
  const isCurled = curlWeight > 0.5;
  const bladeX = clamp(lerp(tip.x, body.x, 0.48), tip.x + 0.16, body.x - 0.14);
  const bladeCeiling = palateCeiling3D(bladeX, vOpen) - 0.18;
  const bladeBias = lerp(0.02, -0.14, curlWeight) + 0.1 * palatalWeight * (1 - curlWeight);
  const blade: Vec3 = {
    x: bladeX,
    y: clamp(lerp(tip.y, body.y, 0.52) + bladeBias, -0.8, bladeCeiling),
    z: 0
  };

  // Posterior dorsum -> pharyngeal root descending gently toward epiglottis
  const backX = clamp(Math.max(body.x + 0.34, 0.72), 0.68, 0.96);
  const backCeiling = palateCeiling3D(Math.min(backX, 0.9), vOpen) - 0.24;
  const back: Vec3 = {
    x: backX,
    y: clamp(lerp(-0.2, 0.38, bodyXNorm * bodyYNorm), -0.56, backCeiling),
    z: 0
  };

  const rootUpper: Vec3 = {
    x: lerp(1.02, 0.95, bodyXNorm * 0.35),
    y: -0.56,
    z: 0
  };
  const rootBase: Vec3 = {
    x: 0.94,
    y: -0.96,
    z: 0
  };

  const spine: Vec3[] = [rootBase, rootUpper, back, body, blade, tip];

  // Smoothly blended lip metrics
  const lipHalfWidth = lerp(1.06, 0.56, (rounding + 1) / 2);
  const lipProtrude = Math.max(0, rounding) * 0.28 - Math.max(0, -rounding) * 0.07;
  const openHBase = lerp(0.06, 0.44, effectiveJaw) * lerp(1, 0.74, Math.max(0, rounding));
  const lipOpenHalfH = lerp(lerp(openHBase, 0.06, labiodentalWeight), 0, bilabialWeight);

  // Contact point highlight
  let contactPoint: Vec3 | null = null;
  if (bilabialWeight > 0.75) {
    contactPoint = { x: -1.72 - lipProtrude, y: 0.08, z: 0 };
  } else if (labiodentalWeight > 0.75) {
    contactPoint = { x: -1.48, y: 0.14, z: 0 };
  } else if (tipYNorm >= 0.92) {
    contactPoint = { x: tip.x, y: palateCeiling3D(tip.x, vOpen) - 0.03, z: 0 };
  } else if (bodyYNorm >= 0.92) {
    contactPoint = { x: body.x, y: palateCeiling3D(body.x, vOpen) - 0.03, z: 0 };
  }

  return {
    spine,
    tip,
    blade,
    body,
    contactPoint,
    jawAngle,
    effectiveJaw,
    lipHalfWidth,
    lipProtrude,
    lipOpenHalfH,
    bilabialWeight,
    labiodentalWeight,
    velumOpenFactor: vOpen,
    isCurled
  };
}

/**
 * Position along a U-shaped dental arch.
 * u in [-1, 1]: -1 = far back molar (-Z), 0 = front midline (Z=0), +1 = near back molar (+Z).
 */
export function dentalArchPoint(
  u: number,
  depth: number,
  halfWidth: number,
  centerX = MOUTH_3D.archCenterX
): { x: number; z: number; tangentX: number; tangentZ: number } {
  const maxAngle = Math.PI * 0.54;
  const angle = u * maxAngle;
  const x = centerX - depth * Math.cos(angle);
  const z = halfWidth * Math.sin(angle);
  const tangentX = depth * Math.sin(angle);
  const tangentZ = halfWidth * Math.cos(angle);
  const len = Math.hypot(tangentX, tangentZ) || 1;
  return { x, z, tangentX: tangentX / len, tangentZ: tangentZ / len };
}

// ── Procedural 3D Anatomy Builders ────────────────────────────────────────────

/**
 * Create a realistic, smoothly rounded human tooth crown (squarish flat chisel for incisors,
 * subtly rounded cusp for canines, broad flat crown for premolars/molars).
 */
function createToothGeometry(
  width: number,
  height: number,
  thickness: number,
  pointed = 0,
  isLower = false
): THREE.BufferGeometry {
  const geo = new THREE.SphereGeometry(0.5, 16, 14);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const ux = pos.getX(i); // labial-lingual (-0.5..+0.5)
    const uy = pos.getY(i); // +0.5 = top, -0.5 = bottom
    const uz = pos.getZ(i); // mesial-distal (-0.5..+0.5)

    // Soft squaring so crowns have flat smiling faces & neat rounded corners
    const sx = Math.sign(ux) * Math.pow(Math.abs(ux * 2), 0.58) * 0.5;
    const sy = Math.sign(uy) * Math.pow(Math.abs(uy * 2), 0.5) * 0.5;
    const sz = Math.sign(uz) * Math.pow(Math.abs(uz * 2), 0.54) * 0.5;

    // Gentle chisel thinning toward biting edge (bottom for upper teeth, top for lower teeth)
    const edgeFactor = isLower ? clamp(sy + 0.5, 0, 1) : clamp(-sy + 0.5, 0, 1);
    const edgeThin = lerp(1.0, 0.66, edgeFactor * edgeFactor);
    const subtleCusp = pointed * edgeFactor * Math.max(0, 1 - Math.abs(sz * 2.2));
    const cuspDir = isLower ? 1 : -1;

    const x = sx * thickness * edgeThin;
    const y = sy * height + cuspDir * subtleCusp * 0.03;
    const z = sz * width * lerp(0.9, 1.0, edgeFactor);

    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

interface ToothSpec {
  u: number;
  width: number;
  height: number;
  thickness: number;
  pointed?: number;
  isNearHalf: boolean;
}

function mirrorTeeth(farSide: Omit<ToothSpec, 'isNearHalf'>[]): ToothSpec[] {
  const all: ToothSpec[] = [];
  for (const t of farSide) {
    all.push({ ...t, isNearHalf: false });
    all.push({ ...t, u: -t.u, isNearHalf: true });
  }
  return all;
}

// Snugly spaced natural human dental arches (7 teeth per quadrant)
const UPPER_TEETH_SPECS: ToothSpec[] = mirrorTeeth([
  { u: -0.072, width: 0.225, height: 0.245, thickness: 0.11 }, // central incisor
  { u: -0.195, width: 0.185, height: 0.225, thickness: 0.105 }, // lateral incisor
  { u: -0.312, width: 0.19, height: 0.24, thickness: 0.125, pointed: 0.35 }, // canine
  { u: -0.44, width: 0.205, height: 0.205, thickness: 0.175 }, // 1st premolar
  { u: -0.58, width: 0.215, height: 0.2, thickness: 0.195 }, // 2nd premolar
  { u: -0.74, width: 0.265, height: 0.195, thickness: 0.23 }, // 1st molar
  { u: -0.92, width: 0.255, height: 0.19, thickness: 0.225 } // 2nd molar
]);

const LOWER_TEETH_SPECS: ToothSpec[] = mirrorTeeth([
  { u: -0.062, width: 0.175, height: 0.215, thickness: 0.1 }, // central incisor
  { u: -0.175, width: 0.175, height: 0.215, thickness: 0.1 }, // lateral incisor
  { u: -0.295, width: 0.185, height: 0.23, thickness: 0.12, pointed: 0.25 }, // canine
  { u: -0.43, width: 0.2, height: 0.195, thickness: 0.165 }, // 1st premolar
  { u: -0.575, width: 0.215, height: 0.19, thickness: 0.185 }, // 2nd premolar
  { u: -0.74, width: 0.255, height: 0.185, thickness: 0.22 }, // 1st molar
  { u: -0.92, width: 0.245, height: 0.18, thickness: 0.215 } // 2nd molar
]);

/**
 * Build a solid, watertight, properly outward-wound horseshoe gum ridge (gingiva)
 * spanning u in [uStart, uEnd] with sealed end caps.
 */
function createGumArchGeometry(
  uStart: number,
  uEnd: number,
  depth: number,
  halfWidth: number,
  baseY: number,
  isUpper: boolean,
  uSteps = 32,
  rSteps = 16
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];

  const ringCenters: Vec3[] = [];

  for (let i = 0; i <= uSteps; i++) {
    const t = i / uSteps;
    const u = lerp(uStart, uEnd, t);
    const pt = dentalArchPoint(u, depth, halfWidth);
    // Outward horizontal normal (pointing toward cheek/lip)
    const nx = -pt.tangentZ;
    const nz = pt.tangentX;

    const frontFactor = Math.exp(-u * u * 9);
    const radiusH = (isUpper ? 0.165 : 0.15) + (isUpper ? frontFactor * 0.04 : 0);
    const radiusV = isUpper ? 0.155 : 0.14;
    const centerY = baseY + (isUpper ? 0.04 : -0.04);
    ringCenters.push({ x: pt.x, y: centerY, z: pt.z });

    for (let j = 0; j <= rSteps; j++) {
      const phi = (j / rSteps) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const radialOffset = cosP * radiusH;
      const verticalOffset = sinP * radiusV;
      // Alveolar ridge fullness right behind upper incisors
      const innerAlveolarPull = isUpper && cosP < 0 ? frontFactor * 0.1 * -cosP : 0;

      const x = pt.x + nx * radialOffset + innerAlveolarPull;
      const y = centerY + verticalOffset;
      const z = pt.z + nz * radialOffset;
      positions.push(x, y, z);
    }
  }

  // Verified outward winding: (dP/du) x (dP/dphi) = (+Z) x (+Y) = -X (OUTWARD!) => (a, b, d), (b, c, d)
  const stride = rSteps + 1;
  for (let i = 0; i < uSteps; i++) {
    for (let j = 0; j < rSteps; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // Watertight end caps at uStart (i=0) and uEnd (i=uSteps)
  const startCenterIdx = positions.length / 3;
  positions.push(ringCenters[0].x, ringCenters[0].y, ringCenters[0].z);
  for (let j = 0; j < rSteps; j++) {
    indices.push(startCenterIdx, j, j + 1);
  }

  const endCenterIdx = positions.length / 3;
  const lastCenter = ringCenters[uSteps];
  positions.push(lastCenter.x, lastCenter.y, lastCenter.z);
  const lastRingStart = uSteps * stride;
  for (let j = 0; j < rSteps; j++) {
    indices.push(endCenterIdx, lastRingStart + j + 1, lastRingStart + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build a solid thickened 3D vaulted hard palate dome (top + mucosa ceiling + sealed midline edge).
 * Spans Z fraction from -1 (far gums) to `zFractionMax` (0 in cutaway, +1 in full).
 */
function createPalateDomeGeometry(
  zFractionMax: number,
  xSteps = 26,
  zSteps = 18
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  const thickness = 0.055;

  const evalSurface = (i: number, j: number, isTop: boolean): Vec3 => {
    const tx = i / xSteps;
    const x = lerp(-1.38, 0.64, tx);
    // Keep mucosa surface cleanly 0.025 below the bone cutaway so zero Z-fighting ever occurs
    const centerY = palateCeiling3D(x, 0) - 0.025;
    const halfW = lerp(0.46, 0.94, Math.pow(tx, 0.52));

    // Gentle palatal rugae ripples behind the alveolar ridge
    const rugae =
      !isTop && x > -1.24 && x < -0.58
        ? Math.sin((x + 1.24) * 26) * 0.014 * Math.sin(((x + 1.24) / 0.66) * Math.PI)
        : 0;

    const tz = j / zSteps;
    const zFrac = lerp(-1, zFractionMax, tz);
    const z = zFrac * halfW - (zFractionMax === 0 ? 0.03 : 0);
    const archDrop = 0.44 * zFrac * zFrac;
    const y = centerY - archDrop + (isTop ? thickness : 0) + rugae * (1 - zFrac * zFrac * 0.7);
    return { x, y, z };
  };

  // Bottom (oral roof mucosa) vertices: 0 .. count-1
  for (let i = 0; i <= xSteps; i++) {
    for (let j = 0; j <= zSteps; j++) {
      const p = evalSurface(i, j, false);
      positions.push(p.x, p.y, p.z);
    }
  }
  // Top (nasal floor bone side) vertices: count .. 2*count-1
  const count = (xSteps + 1) * (zSteps + 1);
  for (let i = 0; i <= xSteps; i++) {
    for (let j = 0; j <= zSteps; j++) {
      const p = evalSurface(i, j, true);
      positions.push(p.x, p.y, p.z);
    }
  }

  const stride = zSteps + 1;
  // Oral ceiling faces downward (-Y): (dP/dx = +X) x (dP/dz = +Z) = -Y => (a, b, d, b, c, d)
  for (let i = 0; i < xSteps; i++) {
    for (let j = 0; j < zSteps; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);

      // Top faces upward (+Y): flipped winding
      const ta = count + a;
      const tb = count + b;
      const tc = count + c;
      const td = count + d;
      indices.push(ta, td, tb, tb, td, tc);
    }
  }

  // Seal sagittal cutaway rim along j = zSteps (faces +Z)
  for (let i = 0; i < xSteps; i++) {
    const b0 = i * stride + zSteps;
    const b1 = (i + 1) * stride + zSteps;
    const t0 = count + b0;
    const t1 = count + b1;
    indices.push(b0, t0, b1, b1, t0, t1);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build an extruded anatomical profile slab extending cleanly from z = zFront backward into -Z.
 */
function createProfileSlab(
  shape: THREE.Shape,
  depth: number,
  zBack: number,
  bevel = 0.035
): THREE.BufferGeometry {
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 3,
    curveSegments: 28
  });
  geo.translate(0, 0, zBack);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Build the sculptural sagittal cutaway upper head (forehead, nose, philtrum, nasal cavity,
 * posterior pharyngeal throat wall), cleanly aligned with its front face at z = -0.02.
 */
function createUpperHeadCutaway(): {
  headGeo: THREE.BufferGeometry;
  nasalChamberGeo: THREE.BufferGeometry;
} {
  const head = new THREE.Shape();
  // Forehead -> nose bridge -> rounded nose tip -> nostril underside -> philtrum -> upper lip top
  head.moveTo(-1.12, 2.18);
  head.bezierCurveTo(-1.26, 1.82, -1.5, 1.48, -1.74, 1.18);
  head.lineTo(-2.06, 0.88);
  head.quadraticCurveTo(-2.14, 0.76, -1.94, 0.7);
  head.lineTo(-1.66, 0.68);
  // Philtrum curving cleanly into top of upper lip & upper gum
  head.quadraticCurveTo(-1.72, 0.54, -1.66, 0.4);
  head.lineTo(-1.42, 0.42);
  // Oral hard palate ceiling contour
  head.bezierCurveTo(-1.18, 0.54, -0.94, 0.9, -0.2, 1.1);
  head.bezierCurveTo(0.2, 1.1, 0.44, 1.02, 0.64, 0.94);
  // Top of hard palate (nasal floor)
  head.lineTo(0.76, 1.16);
  head.lineTo(-1.3, 1.12);
  head.quadraticCurveTo(-1.58, 1.08, -1.72, 0.9);
  // Nasal cavity ceiling arch -> nasopharynx -> posterior throat wall
  head.bezierCurveTo(-1.5, 1.44, -0.94, 1.88, -0.16, 1.92);
  head.bezierCurveTo(0.66, 1.96, 1.2, 1.58, 1.46, 1.04);
  head.bezierCurveTo(1.56, 0.68, 1.6, 0.04, 1.58, -0.78);
  head.lineTo(1.58, -1.88);
  // Clean back edge of anatomical frame
  head.lineTo(2.02, -1.88);
  head.lineTo(1.98, 2.18);
  head.closePath();

  const nasal = new THREE.Shape();
  nasal.moveTo(-1.72, 0.9);
  nasal.bezierCurveTo(-1.5, 1.44, -0.94, 1.88, -0.16, 1.92);
  nasal.bezierCurveTo(0.66, 1.96, 1.2, 1.58, 1.46, 1.04);
  nasal.lineTo(1.52, 0.62);
  nasal.lineTo(1.04, 0.66);
  nasal.bezierCurveTo(0.94, 0.92, 0.86, 1.1, 0.76, 1.16);
  nasal.lineTo(-1.3, 1.12);
  nasal.quadraticCurveTo(-1.58, 1.08, -1.72, 0.9);
  nasal.closePath();

  // Front sagittal cut face sits flush at z ≈ -0.02 (zBack + depth + bevel)
  return {
    headGeo: createProfileSlab(head, 1.06, -1.12, 0.035),
    nasalChamberGeo: createProfileSlab(nasal, 0.86, -0.94, 0.01)
  };
}

/**
 * Build the sculptural lower chin / mandible profile shell (attached to jawGroup so it rotates!).
 * Meets the lower lip smoothly and sits flush at the sagittal cut plane z ≈ -0.02.
 */
function createLowerJawCutaway(): THREE.BufferGeometry {
  const chin = new THREE.Shape();
  chin.moveTo(-1.36, -0.32);
  chin.lineTo(-1.62, -0.26);
  // Smooth mentolabial sulcus curving out to the rounded chin
  chin.quadraticCurveTo(-1.76, -0.44, -1.82, -0.68);
  chin.quadraticCurveTo(-1.84, -1.04, -1.44, -1.14);
  // Under-jaw contour back to anterior neck
  chin.bezierCurveTo(-0.82, -1.24, -0.1, -1.26, 0.46, -1.18);
  chin.quadraticCurveTo(0.74, -1.24, 0.76, -1.84);
  chin.lineTo(1.0, -1.84);
  chin.lineTo(0.98, -1.04);
  // Floor of mouth interior cradling the tongue base
  chin.bezierCurveTo(0.32, -0.96, -0.68, -0.88, -1.22, -0.56);
  chin.closePath();

  return createProfileSlab(chin, 1.06, -1.12, 0.035);
}

/**
 * Build the curved 3D velum (soft palate) & uvula flap hinged at (velumHinge).
 */
function createVelumGroup(velumMat: THREE.Material): THREE.Group {
  const group = new THREE.Group();
  group.position.set(MOUTH_3D.velumHinge.x, MOUTH_3D.velumHinge.y, 0);

  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.04, 0.0, 0),
    new THREE.Vector3(0.3, -0.04, 0),
    new THREE.Vector3(0.6, -0.2, 0),
    new THREE.Vector3(0.74, -0.44, 0)
  ]);

  const sSteps = 16;
  const zSteps = 12;
  const positions: number[] = [];
  const indices: number[] = [];

  for (let isBottom = 0; isBottom < 2; isBottom++) {
    for (let i = 0; i <= sSteps; i++) {
      const t = i / sSteps;
      const p = curve.getPoint(t);
      const halfW = lerp(0.84, 0.28, t * t);
      const halfThick = lerp(0.06, 0.035, t);

      for (let j = 0; j <= zSteps; j++) {
        const tz = j / zSteps;
        const zFrac = lerp(-1, 0.02, tz);
        const z = zFrac * halfW;
        const archDrop = 0.22 * zFrac * zFrac * (1 - t * 0.45);
        const yOff = isBottom ? -halfThick : halfThick;
        positions.push(p.x, p.y - archDrop + yOff, z);
      }
    }
  }

  const layerCount = (sSteps + 1) * (zSteps + 1);
  const stride = zSteps + 1;
  for (let i = 0; i < sSteps; i++) {
    for (let j = 0; j < zSteps; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      // Top layer (+Y normal)
      indices.push(a, d, b, b, d, c);
      // Bottom layer (-Y normal)
      const ba = layerCount + a;
      const bb = layerCount + b;
      const bc = layerCount + c;
      const bd = layerCount + d;
      indices.push(ba, bb, bd, bb, bc, bd);
    }
  }
  // Seal sagittal cutaway rim at j = zSteps (+Z normal)
  for (let i = 0; i < sSteps; i++) {
    const t0 = i * stride + zSteps;
    const t1 = (i + 1) * stride + zSteps;
    const b0 = layerCount + t0;
    const b1 = layerCount + t1;
    indices.push(b0, t0, b1, b1, t0, t1);
  }

  const velumGeo = new THREE.BufferGeometry();
  velumGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  velumGeo.setIndex(indices);
  velumGeo.computeVertexNormals();
  group.add(new THREE.Mesh(velumGeo, velumMat));

  // Rounded teardrop uvula hanging at the back midline
  const uvulaGeo = new THREE.CapsuleGeometry(0.075, 0.14, 8, 12);
  const uvula = new THREE.Mesh(uvulaGeo, velumMat);
  uvula.position.set(0.73, -0.52, -0.02);
  uvula.rotation.z = 0.18;
  group.add(uvula);

  return group;
}

// ── Dynamic Parametric 3D Tongue (Verified Outward Normals, Smooth Blunt Tip) ─

const TONGUE_RINGS = 36;
const TONGUE_SEGS = 28;

function createDynamicTongueGeometry(): THREE.BufferGeometry {
  const vertCount = (TONGUE_RINGS + 1) * (TONGUE_SEGS + 1);
  const positions = new Float32Array(vertCount * 3);
  const colors = new Float32Array(vertCount * 3);
  const indices: number[] = [];

  // Verified outward winding: (dP/dtheta = +Y) x (dP/ds = -X) = +Z (OUTWARD!) => (a, d, b), (b, d, c)
  const stride = TONGUE_SEGS + 1;
  for (let i = 0; i < TONGUE_RINGS; i++) {
    for (let j = 0; j < TONGUE_SEGS; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, d, b, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.setIndex(indices);
  return geo;
}

function updateDynamicTongueGeometry(
  geo: THREE.BufferGeometry,
  kin: Mouth3DSpine,
  pose: ArticulationPose
): void {
  const pts = kin.spine.map((v) => new THREE.Vector3(v.x, v.y, v.z));
  const curve = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);

  // Uniform arc-length sampling prevents rings from bunching or folding in tight curls!
  const sampledCenters = curve.getSpacedPoints(TONGUE_RINGS);

  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const colAttr = geo.attributes.color as THREE.BufferAttribute;
  const lateralNarrow = pose.airflow === 'lateral' ? 0.72 : 1.0;

  const rootColor = new THREE.Color('#B44B34');
  const bodyColor = new THREE.Color('#D9664A');
  const tipColor = new THREE.Color('#EB866C');
  const underColor = new THREE.Color('#A33E28');
  const tmpColor = new THREE.Color();

  const floorBaseY = -0.78 - kin.effectiveJaw * 0.36;

  // Compute smoothed tangent & upward normal per ring to guarantee zero kinks or ring-crossing
  const upNormals: { x: number; y: number }[] = [];
  for (let i = 0; i <= TONGUE_RINGS; i++) {
    const prev = sampledCenters[Math.max(0, i - 1)];
    const next = sampledCenters[Math.min(TONGUE_RINGS, i + 1)];
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const tLen = Math.hypot(tx, ty) || 1;
    // Perpendicular pointing toward palate/front
    let nx = ty / tLen;
    let ny = -tx / tLen;
    // Gently blend toward global +Y along the body/tip so high-curvature retroflex curls stay plump
    const s = i / TONGUE_RINGS;
    const yBlend = s > 0.25 ? 0.32 : 0.12;
    nx = lerp(nx, 0, yBlend);
    ny = lerp(ny, 1, yBlend);
    const nLen = Math.hypot(nx, ny) || 1;
    upNormals.push({ x: nx / nLen, y: ny / nLen });
  }

  let idx = 0;
  for (let i = 0; i <= TONGUE_RINGS; i++) {
    const s = i / TONGUE_RINGS; // 0 = root base, 1 = very front tip pole
    const center = sampledCenters[i];
    const up = upNormals[i];

    // Smooth rounded hemisphere tip cap (s -> 1) and rounded root cap (s -> 0)
    const tipEnd = s > 0.76 ? (s - 0.76) / 0.24 : 0;
    const tipCap = Math.sqrt(Math.max(0, 1 - tipEnd * tipEnd)); // real circular ellipse cap!
    const rootEnd = s < 0.14 ? 1 - s / 0.14 : 0;
    const rootCap = Math.sqrt(Math.max(0, 1 - rootEnd * rootEnd));

    const cap = tipCap * rootCap;
    const halfWidth = lerp(0.72, 0.56, s * 0.75) * cap * lateralNarrow;
    const topThick = lerp(0.26, 0.14, s) * cap;
    const bottomThick = lerp(0.38, 0.13, Math.pow(s, 0.65)) * cap;

    for (let j = 0; j <= TONGUE_SEGS; j++) {
      const theta = (j / TONGUE_SEGS) * Math.PI * 2;
      const cosT = Math.cos(theta); // left-right (-1..+1)
      const sinT = Math.sin(theta); // bottom (-1) to top (+1)

      const z = cosT * halfWidth;

      // Subtle anatomical median sulcus (central longitudinal groove on upper tongue surface)
      const groove =
        sinT > 0.1
          ? -0.048 * Math.exp(-cosT * cosT * 9) * sinT * (1 - s * 0.45) * Math.sin(s * Math.PI)
          : 0;

      let radialY = sinT >= 0 ? sinT * topThick + groove : sinT * bottomThick;

      // For lateral /l/, slightly lower lateral margins to reveal side airflow channels
      if (pose.airflow === 'lateral' && s > 0.35 && s < 0.88) {
        radialY -= Math.abs(cosT) * 0.045;
      }

      const x = center.x + up.x * radialY;
      let y = center.y + up.y * radialY;

      // Smoothly anchor underside of tongue body toward the mouth floor (zero hard crease!)
      if (sinT < 0 && s > 0.15 && s < 0.72) {
        const bottomWeight = sinT * sinT * Math.sin(((s - 0.15) / 0.57) * Math.PI);
        const targetFloor = lerp(floorBaseY - 0.06, floorBaseY + 0.14, s);
        y = lerp(y, Math.min(y, targetFloor), bottomWeight * 0.38);
      }

      // Clamp strictly below hard palate / velum ceiling so tongue never clips into bone
      const maxAllowedY =
        palateCeiling3D(x, kin.velumOpenFactor) - 0.025 - 0.28 * Math.pow(z / 0.92, 2);
      if (y > maxAllowedY && x < 0.88) {
        y = maxAllowedY;
      }

      posAttr.setXYZ(idx, x, y, z);

      // Natural organic coral-rose vertex shading
      if (sinT < 0) {
        tmpColor.copy(bodyColor).lerp(underColor, -sinT * 0.55);
      } else {
        tmpColor
          .copy(rootColor)
          .lerp(bodyColor, clamp(s * 1.45, 0, 1))
          .lerp(tipColor, Math.pow(s, 1.9) * 0.58);
        if (groove < -0.008) {
          tmpColor.multiplyScalar(0.92);
        }
      }
      colAttr.setXYZ(idx, tmpColor.r, tmpColor.g, tmpColor.b);
      idx++;
    }
  }

  posAttr.needsUpdate = true;
  colAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

// ── Dynamic Sculpted 3D Lips (Verified Outward Normals + Watertight Caps) ─────

const LIP_U_STEPS = 32;
const LIP_R_STEPS = 16;

function createDynamicLipGeometry(): THREE.BufferGeometry {
  // Extra 2 vertices at the end for watertight start/end cap centers
  const ringVerts = (LIP_U_STEPS + 1) * (LIP_R_STEPS + 1);
  const positions = new Float32Array((ringVerts + 2) * 3);
  const indices: number[] = [];

  // Verified outward winding: (dP/du = +Z) x (dP/dphi = +Y) = -X (OUTWARD!) => (a, b, d), (b, c, d)
  const stride = LIP_R_STEPS + 1;
  for (let i = 0; i < LIP_U_STEPS; i++) {
    for (let j = 0; j < LIP_R_STEPS; j++) {
      const a = i * stride + j;
      const b = a + stride;
      const c = b + 1;
      const d = a + 1;
      indices.push(a, b, d, b, c, d);
    }
  }

  // Start cap (i = 0, facing -Z)
  const startCapIdx = ringVerts;
  for (let j = 0; j < LIP_R_STEPS; j++) {
    indices.push(startCapIdx, j, j + 1);
  }
  // End cap (i = LIP_U_STEPS, facing +Z — crisp sagittal cut face when uMax = 0!)
  const endCapIdx = ringVerts + 1;
  const lastRing = LIP_U_STEPS * stride;
  for (let j = 0; j < LIP_R_STEPS; j++) {
    indices.push(endCapIdx, lastRing + j + 1, lastRing + j);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setIndex(indices);
  return geo;
}

function updateDynamicLipGeometry(
  geo: THREE.BufferGeometry,
  kin: Mouth3DSpine,
  pose: ArticulationPose,
  isUpper: boolean,
  uMax = 1.0
): void {
  const posAttr = geo.attributes.position as THREE.BufferAttribute;
  const rounding = clamp(pose.lipRounding, -1, 1);
  const halfW = kin.lipHalfWidth;
  const protrude = kin.lipProtrude;

  // Anchor lower lip smoothly to the rotating mandibular jaw and blend closure continuously!
  const rotatedLowerAnchor = rotateAroundJawPivot({ x: -1.62, y: -0.14, z: 0 }, kin.jawAngle);
  const bi = kin.bilabialWeight;
  const labio = kin.labiodentalWeight;

  const upperMidY = lerp(0.24, 0.12, bi);
  const openLowerMidY = Math.min(-0.08, rotatedLowerAnchor.y + 0.08);
  const lowerMidY = lerp(lerp(openLowerMidY, 0.02, labio), -0.02, bi);
  const cornerY = lerp(upperMidY, lowerMidY, 0.48) + lerp(0.04, -0.02, (rounding + 1) / 2);

  // Plump anatomical vermilion fullness
  const fullness = lerp(0.92, 1.28, (rounding + 1) / 2);

  // Front-most X of lip midline smoothly blended across open / bilabial / labiodental
  const baseFrontX = isUpper ? -1.64 - protrude : Math.min(rotatedLowerAnchor.x, -1.56) - protrude;
  const bilabialFrontX = -1.63 - protrude * 0.6;
  const centerFrontX = isUpper
    ? lerp(baseFrontX, bilabialFrontX, bi)
    : lerp(lerp(baseFrontX, -1.42, labio), bilabialFrontX, bi);

  // Mouth corners hug smoothly back around the dental arch
  const cornerBackX = lerp(-1.08, -1.28, (rounding + 1) / 2);

  let idx = 0;
  let startCenter: Vec3 = { x: 0, y: 0, z: 0 };
  let endCenter: Vec3 = { x: 0, y: 0, z: 0 };

  for (let i = 0; i <= LIP_U_STEPS; i++) {
    const t = i / LIP_U_STEPS;
    const u = lerp(-1, uMax, t); // -1 = far corner (-Z), 0 = midline, +1 = near corner (+Z)
    const absU = Math.abs(u);
    const cosShape = Math.cos((u * Math.PI) / 2);

    const z = u * halfW;
    const xCenter = lerp(cornerBackX, centerFrontX, Math.pow(Math.max(0, cosShape), 0.72));

    let yCenter: number;
    if (isUpper) {
      // Classic Cupid's bow silhouette: twin gentle peaks at |u|=0.24 & soft central philtral dip
      const cupidsBow =
        (Math.exp(-Math.pow((absU - 0.24) / 0.16, 2)) * 0.052 -
          Math.exp(-Math.pow(absU / 0.14, 2)) * 0.025) *
        lerp(1, 0.32, Math.max(0, rounding));
      yCenter = lerp(cornerY, upperMidY, Math.pow(Math.max(0, cosShape), 0.75)) + cupidsBow;
    } else {
      yCenter = lerp(cornerY, lowerMidY, Math.pow(Math.max(0, cosShape), 0.72));
    }

    if (i === 0) startCenter = { x: xCenter, y: yCenter, z };
    if (i === LIP_U_STEPS) endCenter = { x: xCenter, y: yCenter, z };

    // Smooth plump tapering into rounded mouth corners (never needle-sharp!)
    const cornerTaper = lerp(
      0.28,
      1.0,
      Math.pow(Math.max(0, Math.cos((absU * Math.PI) / 2)), 0.55)
    );
    const pillow = isUpper
      ? 1 + Math.exp(-Math.pow(absU / 0.22, 2)) * 0.15
      : 1 + Math.exp(-Math.pow((absU - 0.2) / 0.28, 2)) * 0.18;

    const rV = (isUpper ? 0.11 : 0.122) * fullness * cornerTaper * pillow;
    const rX = (isUpper ? 0.118 : 0.126) * fullness * cornerTaper * pillow;

    const angle = u * (Math.PI * 0.44);
    const outX = -Math.cos(angle);
    const outZ = Math.sin(angle);

    for (let j = 0; j <= LIP_R_STEPS; j++) {
      const phi = (j / LIP_R_STEPS) * Math.PI * 2;
      const cosP = Math.cos(phi);
      const sinP = Math.sin(phi);

      const flare =
        Math.max(0, rounding) * 0.04 * (isUpper ? Math.max(0, sinP) : Math.max(0, -sinP));

      const radOut = cosP * rX + flare;
      const x = xCenter + outX * radOut;
      const y = yCenter + sinP * rV;
      const zp = z + outZ * radOut;

      posAttr.setXYZ(idx, x, y, zp);
      idx++;
    }
  }

  // Update watertight cap centers
  const ringVerts = (LIP_U_STEPS + 1) * (LIP_R_STEPS + 1);
  posAttr.setXYZ(ringVerts, startCenter.x, startCenter.y, startCenter.z);
  posAttr.setXYZ(ringVerts + 1, endCenter.x, endCenter.y, endCenter.z);

  posAttr.needsUpdate = true;
  geo.computeVertexNormals();
}

// ── Airflow Curve & Particle Builders ─────────────────────────────────────────

export interface AirflowPaths3D {
  oralCurves: THREE.CatmullRomCurve3[];
  nasalCurve: THREE.CatmullRomCurve3 | null;
  turbulenceCurve: THREE.CatmullRomCurve3 | null;
  burstCurves: THREE.CatmullRomCurve3[];
  stopPoint: THREE.Vector3 | null;
}

function buildWavyCurve3D(
  from: THREE.Vector3,
  to: THREE.Vector3,
  waves = 5,
  amp = 0.075
): THREE.CatmullRomCurve3 {
  const pts: THREE.Vector3[] = [];
  const total = waves * 4;
  for (let i = 0; i <= total; i++) {
    const t = i / total;
    const p = new THREE.Vector3().lerpVectors(from, to, t);
    const envelope = Math.sin(t * Math.PI);
    p.y += Math.sin(t * Math.PI * 2 * waves) * amp * envelope;
    p.z += Math.cos(t * Math.PI * 2 * waves) * amp * 0.4 * envelope;
    pts.push(p);
  }
  return new THREE.CatmullRomCurve3(pts);
}

export function computeAirflow3D(pose: ArticulationPose, kin: Mouth3DSpine): AirflowPaths3D {
  const mouthExitY = 0.08 - kin.effectiveJaw * 0.2;
  const mouthExitX = -1.92 - kin.lipProtrude;

  const bodyGapY = Math.min(
    (palateCeiling3D(kin.body.x, kin.velumOpenFactor) + kin.body.y + 0.14) / 2,
    palateCeiling3D(kin.body.x, kin.velumOpenFactor) - 0.07
  );
  const tipGapY = Math.min(
    (palateCeiling3D(kin.tip.x, kin.velumOpenFactor) + kin.tip.y + 0.11) / 2,
    palateCeiling3D(kin.tip.x, kin.velumOpenFactor) - 0.06
  );

  const oralCurves: THREE.CatmullRomCurve3[] = [];
  let nasalCurve: THREE.CatmullRomCurve3 | null = null;
  let turbulenceCurve: THREE.CatmullRomCurve3 | null = null;
  const burstCurves: THREE.CatmullRomCurve3[] = [];
  let stopPoint: THREE.Vector3 | null = null;

  if (pose.velumOpen || pose.airflow === 'nasal') {
    // Arches cleanly inside the nasal chamber and exits through the nostril
    nasalCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.24, -1.58, 0.02),
      new THREE.Vector3(1.34, -0.62, 0.02),
      new THREE.Vector3(1.32, 0.52, 0.02),
      new THREE.Vector3(0.9, 1.42, 0.02),
      new THREE.Vector3(-0.2, 1.54, 0.02),
      new THREE.Vector3(-1.28, 1.24, 0.02),
      new THREE.Vector3(-2.12, 0.64, 0.02)
    ]);
  }

  if (pose.airflow === 'smooth') {
    oralCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.22, -1.58, 0.02),
        new THREE.Vector3(1.28, -0.58, 0.02),
        new THREE.Vector3(1.04, 0.24, 0.02),
        new THREE.Vector3(kin.body.x, bodyGapY, 0.02),
        new THREE.Vector3(kin.tip.x, tipGapY, 0.02),
        new THREE.Vector3(mouthExitX, mouthExitY, 0.02)
      ])
    );
  } else if (pose.airflow === 'turbulent') {
    let pinch: THREE.Vector3;
    if (pose.lipClosure === 'labiodental') {
      pinch = new THREE.Vector3(-1.48, 0.14, 0.02);
    } else if (pose.tongueBodyY >= pose.tongueTipY) {
      pinch = new THREE.Vector3(kin.body.x, bodyGapY, 0.02);
    } else {
      pinch = new THREE.Vector3(kin.tip.x, tipGapY, 0.02);
    }

    oralCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.22, -1.58, 0.02),
        new THREE.Vector3(1.26, -0.56, 0.02),
        new THREE.Vector3(1.02, 0.26, 0.02),
        new THREE.Vector3(pinch.x + 0.26, pinch.y, 0.02)
      ])
    );

    turbulenceCurve = buildWavyCurve3D(
      new THREE.Vector3(pinch.x + 0.22, pinch.y, 0.02),
      new THREE.Vector3(Math.min(pinch.x - 0.56, mouthExitX - 0.12), mouthExitY, 0.02),
      5,
      0.075
    );
  } else if (pose.airflow === 'stop' || pose.airflow === 'aspirated') {
    const c = kin.contactPoint ?? { x: kin.tip.x, y: tipGapY, z: 0 };
    stopPoint = new THREE.Vector3(c.x, c.y, c.z + 0.02);

    oralCurves.push(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.22, -1.58, 0.02),
        new THREE.Vector3(1.26, -0.56, 0.02),
        new THREE.Vector3(1.02, 0.24, 0.02),
        new THREE.Vector3(c.x + 0.2, c.y - 0.04, 0.02)
      ])
    );

    if (pose.airflow === 'aspirated') {
      const bx = mouthExitX + 0.08;
      const by = mouthExitY;
      burstCurves.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, by + 0.1, 0.02),
          new THREE.Vector3(bx - 0.38, by + 0.22, 0.08),
          new THREE.Vector3(bx - 0.74, by + 0.34, 0.12)
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, by, 0.02),
          new THREE.Vector3(bx - 0.44, by, 0.02),
          new THREE.Vector3(bx - 0.86, by, 0.02)
        ]),
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(bx, by - 0.1, 0.02),
          new THREE.Vector3(bx - 0.38, by - 0.22, -0.06),
          new THREE.Vector3(bx - 0.74, by - 0.34, -0.1)
        ])
      );
    }
  } else if (pose.airflow === 'lateral') {
    // Twin symmetric streams curving around BOTH sides of the tongue!
    for (const side of [-1, 1]) {
      oralCurves.push(
        new THREE.CatmullRomCurve3([
          new THREE.Vector3(1.22, -1.58, 0),
          new THREE.Vector3(1.24, -0.52, side * 0.14),
          new THREE.Vector3(0.52, 0.12, side * 0.56),
          new THREE.Vector3(kin.tip.x + 0.1, kin.tip.y - 0.14, side * 0.62),
          new THREE.Vector3(-1.38, mouthExitY, side * 0.42),
          new THREE.Vector3(mouthExitX, mouthExitY, side * 0.2)
        ])
      );
    }
  }

  return { oralCurves, nasalCurve, turbulenceCurve, burstCurves, stopPoint };
}

// ── Camera Presets ────────────────────────────────────────────────────────────

export type CameraPresetId = 'threeQuarter' | 'side' | 'front';

export const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; position: Vec3; target: Vec3 }
> = {
  threeQuarter: {
    label: '3/4 Cutaway',
    position: { x: -3.75, y: 0.55, z: 5.75 },
    target: { x: -0.05, y: 0.05, z: -0.1 }
  },
  side: {
    label: 'Side',
    position: { x: -0.05, y: 0.15, z: 6.85 },
    target: { x: -0.05, y: 0.05, z: 0 }
  },
  front: {
    label: 'Front',
    position: { x: -5.4, y: 0.08, z: 0.18 },
    target: { x: -0.65, y: 0.0, z: 0 }
  }
};

export interface AnatomyLabelAnchor {
  id: string;
  text: string;
  subtext?: string;
  accent?: 'teal' | 'coral' | 'muted';
  worldPos: THREE.Vector3;
}

// ── Complete Scene Rig Controller ─────────────────────────────────────────────

interface AnimatedParticle {
  mesh: THREE.Mesh;
  curve: THREE.CatmullRomCurve3;
  offset: number;
  speed: number;
}

export class Mouth3DRig {
  readonly root = new THREE.Group();

  private jawGroup = new THREE.Group();
  private velumGroup: THREE.Group;
  private tongueGeo: THREE.BufferGeometry;
  private upperLipGeo: THREE.BufferGeometry;
  private lowerLipGeo: THREE.BufferGeometry;

  // Cutaway vs Full toggleable meshes
  private palateCutawayMesh: THREE.Mesh;
  private palateFullMesh: THREE.Mesh;
  private headCutawayMesh: THREE.Mesh;
  private nasalChamberMesh: THREE.Mesh;
  private lowerJawCutawayMesh: THREE.Mesh;
  private oralBackdropMesh: THREE.Mesh;
  private nearHalfTeeth: THREE.Mesh[] = [];
  private cutawayGums: THREE.Mesh[] = [];
  private fullGums: THREE.Mesh[] = [];

  private vocalFoldMeshes: THREE.Mesh[] = [];
  private vocalGlowMesh: THREE.Mesh;
  private contactRingMesh: THREE.Mesh;
  private contactDotMesh: THREE.Mesh;

  private airflowGroup = new THREE.Group();
  private particles: AnimatedParticle[] = [];

  private enamelMat: THREE.MeshPhysicalMaterial;
  private gumMat: THREE.MeshPhysicalMaterial;
  private nasalChamberMat: THREE.MeshStandardMaterial;
  private vocalFoldMat: THREE.MeshStandardMaterial;
  private vocalGlowMat: THREE.MeshBasicMaterial;
  private airTealMat: THREE.MeshStandardMaterial;
  private airOrangeMat: THREE.MeshStandardMaterial;
  private particleTealMat: THREE.MeshBasicMaterial;
  private particleOrangeMat: THREE.MeshBasicMaterial;

  private cutaway = true;
  private lastKin: Mouth3DSpine | null = null;
  private lastPose: ArticulationPose | null = null;
  private lastElapsed = 0;

  constructor() {
    // ── Shared Warm Editorial Palette Materials ───────────────────────────────
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xe7dfce,
      roughness: 0.84,
      metalness: 0.01
    });

    this.nasalChamberMat = new THREE.MeshStandardMaterial({
      color: 0x2e6b66,
      transparent: true,
      opacity: 0.14,
      roughness: 0.9,
      depthWrite: false
    });

    // Crisp bright ivory enamel with tiny warm self-illumination so lower teeth never look muddy grey
    this.enamelMat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      emissive: 0x1c1812,
      emissiveIntensity: 0.45,
      roughness: 0.2,
      metalness: 0.0,
      clearcoat: 0.55,
      clearcoatRoughness: 0.22
    });

    this.gumMat = new THREE.MeshPhysicalMaterial({
      color: 0xde8f82,
      emissive: 0x1c0b08,
      emissiveIntensity: 0.25,
      roughness: 0.44,
      metalness: 0.0,
      clearcoat: 0.16,
      clearcoatRoughness: 0.48
    });

    const palateMat = new THREE.MeshPhysicalMaterial({
      color: 0xd98f82,
      roughness: 0.48,
      clearcoat: 0.14,
      clearcoatRoughness: 0.5
    });

    const velumMat = new THREE.MeshPhysicalMaterial({
      color: 0xd87f71,
      roughness: 0.44,
      clearcoat: 0.18,
      clearcoatRoughness: 0.45
    });

    const tongueMat = new THREE.MeshPhysicalMaterial({
      vertexColors: true,
      roughness: 0.36,
      metalness: 0.0,
      clearcoat: 0.22,
      clearcoatRoughness: 0.44
    });

    const lipMat = new THREE.MeshPhysicalMaterial({
      color: 0xdc7b67,
      emissive: 0x1e0906,
      emissiveIntensity: 0.2,
      roughness: 0.38,
      metalness: 0.0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.42
    });

    // Dark warm oral cavity interior dome shown in Full/Front view so the mouth has natural depth
    const oralBackdropMat = new THREE.MeshBasicMaterial({
      color: 0x4b2420,
      side: THREE.BackSide
    });

    this.vocalFoldMat = new THREE.MeshStandardMaterial({
      color: 0x706a60,
      roughness: 0.5,
      emissive: 0x000000,
      emissiveIntensity: 0
    });

    this.vocalGlowMat = new THREE.MeshBasicMaterial({
      color: 0xe4572e,
      transparent: true,
      opacity: 0,
      depthWrite: false
    });

    this.airTealMat = new THREE.MeshStandardMaterial({
      color: 0x2e6b66,
      roughness: 0.35,
      transparent: true,
      opacity: 0.68
    });

    this.airOrangeMat = new THREE.MeshStandardMaterial({
      color: 0xe4572e,
      roughness: 0.3,
      transparent: true,
      opacity: 0.82
    });

    this.particleTealMat = new THREE.MeshBasicMaterial({ color: 0x1e5c57 });
    this.particleOrangeMat = new THREE.MeshBasicMaterial({ color: 0xe4572e });

    // ── 1. Sculptural Cutaway Head + Nasal Chamber ────────────────────────────
    const { headGeo, nasalChamberGeo } = createUpperHeadCutaway();
    this.headCutawayMesh = new THREE.Mesh(headGeo, headMat);
    this.headCutawayMesh.receiveShadow = true;
    this.root.add(this.headCutawayMesh);

    this.nasalChamberMesh = new THREE.Mesh(nasalChamberGeo, this.nasalChamberMat);
    this.root.add(this.nasalChamberMesh);

    // Oral cavity interior dome (visible only when cutaway is OFF / Front view)
    const backdropGeo = new THREE.SphereGeometry(1.06, 24, 18);
    backdropGeo.scale(1.16, 0.76, 0.84);
    this.oralBackdropMesh = new THREE.Mesh(backdropGeo, oralBackdropMat);
    this.oralBackdropMesh.position.set(-0.1, -0.02, 0);
    this.oralBackdropMesh.visible = false;
    this.root.add(this.oralBackdropMesh);

    // ── 2. Thickened Vaulted Hard Palate Dome ─────────────────────────────────
    this.palateCutawayMesh = new THREE.Mesh(createPalateDomeGeometry(0.0), palateMat);
    this.palateCutawayMesh.receiveShadow = true;
    this.root.add(this.palateCutawayMesh);

    this.palateFullMesh = new THREE.Mesh(createPalateDomeGeometry(1.0), palateMat);
    this.palateFullMesh.visible = false;
    this.root.add(this.palateFullMesh);

    // ── 3. Articulated Soft Palate (Velum) & Uvula ────────────────────────────
    this.velumGroup = createVelumGroup(velumMat);
    this.root.add(this.velumGroup);

    // ── 4. Upper Gums & Individual Upper Teeth ────────────────────────────────
    const upperGumCutaway = new THREE.Mesh(
      createGumArchGeometry(
        -0.98,
        0.0,
        MOUTH_3D.upperArchDepth,
        MOUTH_3D.upperArchHalfW,
        0.39,
        true
      ),
      this.gumMat
    );
    upperGumCutaway.receiveShadow = true;
    this.cutawayGums.push(upperGumCutaway);
    this.root.add(upperGumCutaway);

    const upperGumFull = new THREE.Mesh(
      createGumArchGeometry(
        -0.98,
        0.98,
        MOUTH_3D.upperArchDepth,
        MOUTH_3D.upperArchHalfW,
        0.39,
        true,
        48
      ),
      this.gumMat
    );
    upperGumFull.receiveShadow = true;
    this.fullGums.push(upperGumFull);
    this.root.add(upperGumFull);

    for (const spec of UPPER_TEETH_SPECS) {
      const geo = createToothGeometry(
        spec.width,
        spec.height,
        spec.thickness,
        spec.pointed ?? 0,
        false
      );
      const mesh = new THREE.Mesh(geo, this.enamelMat);
      const pt = dentalArchPoint(spec.u, MOUTH_3D.upperArchDepth, MOUTH_3D.upperArchHalfW);
      mesh.position.set(pt.x, 0.255, pt.z);
      mesh.rotation.y = Math.atan2(-pt.tangentX, pt.tangentZ);
      if (Math.abs(spec.u) < 0.35) {
        mesh.rotation.z = -0.07;
      }
      mesh.receiveShadow = true;
      if (spec.isNearHalf) this.nearHalfTeeth.push(mesh);
      this.root.add(mesh);
    }

    // ── 5. Lower Jaw Group (Pivots at TMJ) ────────────────────────────────────
    this.jawGroup.position.set(MOUTH_3D.jawPivot.x, MOUTH_3D.jawPivot.y, 0);
    const jawInner = new THREE.Group();
    jawInner.position.set(-MOUTH_3D.jawPivot.x, -MOUTH_3D.jawPivot.y, 0);
    this.jawGroup.add(jawInner);

    this.lowerJawCutawayMesh = new THREE.Mesh(createLowerJawCutaway(), headMat);
    this.lowerJawCutawayMesh.receiveShadow = true;
    jawInner.add(this.lowerJawCutawayMesh);

    const lowerGumCutaway = new THREE.Mesh(
      createGumArchGeometry(
        -0.97,
        0.0,
        MOUTH_3D.lowerArchDepth,
        MOUTH_3D.lowerArchHalfW,
        -0.21,
        false
      ),
      this.gumMat
    );
    lowerGumCutaway.receiveShadow = true;
    this.cutawayGums.push(lowerGumCutaway);
    jawInner.add(lowerGumCutaway);

    const lowerGumFull = new THREE.Mesh(
      createGumArchGeometry(
        -0.97,
        0.97,
        MOUTH_3D.lowerArchDepth,
        MOUTH_3D.lowerArchHalfW,
        -0.21,
        false,
        48
      ),
      this.gumMat
    );
    lowerGumFull.receiveShadow = true;
    this.fullGums.push(lowerGumFull);
    jawInner.add(lowerGumFull);

    for (const spec of LOWER_TEETH_SPECS) {
      const geo = createToothGeometry(
        spec.width,
        spec.height,
        spec.thickness,
        spec.pointed ?? 0,
        true
      );
      const mesh = new THREE.Mesh(geo, this.enamelMat);
      const pt = dentalArchPoint(spec.u, MOUTH_3D.lowerArchDepth, MOUTH_3D.lowerArchHalfW);
      mesh.position.set(pt.x, -0.08, pt.z);
      mesh.rotation.y = Math.atan2(-pt.tangentX, pt.tangentZ);
      if (Math.abs(spec.u) < 0.35) {
        mesh.rotation.z = 0.06;
      }
      mesh.receiveShadow = true;
      if (spec.isNearHalf) this.nearHalfTeeth.push(mesh);
      jawInner.add(mesh);
    }

    this.root.add(this.jawGroup);

    // ── 6. Dynamic Parametric 3D Tongue (Always Full 3D!) ─────────────────────
    this.tongueGeo = createDynamicTongueGeometry();
    const tongueMesh = new THREE.Mesh(this.tongueGeo, tongueMat);
    tongueMesh.castShadow = true;
    tongueMesh.receiveShadow = true;
    this.root.add(tongueMesh);

    // ── 7. Dynamic Sculpted 3D Upper & Lower Lips ─────────────────────────────
    this.upperLipGeo = createDynamicLipGeometry();
    const upperLipMesh = new THREE.Mesh(this.upperLipGeo, lipMat);
    upperLipMesh.castShadow = true;
    upperLipMesh.receiveShadow = true;
    this.root.add(upperLipMesh);

    this.lowerLipGeo = createDynamicLipGeometry();
    const lowerLipMesh = new THREE.Mesh(this.lowerLipGeo, lipMat);
    lowerLipMesh.castShadow = true;
    lowerLipMesh.receiveShadow = true;
    this.root.add(lowerLipMesh);

    // ── 8. Larynx / Vocal Folds ───────────────────────────────────────────────
    const foldGeo = new THREE.CapsuleGeometry(0.055, 0.32, 6, 12);
    for (const dy of [-0.08, 0.08]) {
      const fold = new THREE.Mesh(foldGeo, this.vocalFoldMat);
      fold.rotation.z = Math.PI / 2;
      fold.position.set(MOUTH_3D.larynxPos.x, MOUTH_3D.larynxPos.y + dy, -0.04);
      this.vocalFoldMeshes.push(fold);
      this.root.add(fold);
    }

    this.vocalGlowMesh = new THREE.Mesh(new THREE.SphereGeometry(0.3, 18, 16), this.vocalGlowMat);
    this.vocalGlowMesh.position.set(MOUTH_3D.larynxPos.x, MOUTH_3D.larynxPos.y, -0.02);
    this.root.add(this.vocalGlowMesh);

    // ── 9. Active Contact Point Highlight ─────────────────────────────────────
    this.contactRingMesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.115, 0.02, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0xe4572e, transparent: true, opacity: 0.88 })
    );
    this.contactRingMesh.visible = false;
    this.root.add(this.contactRingMesh);

    this.contactDotMesh = new THREE.Mesh(
      new THREE.SphereGeometry(0.05, 12, 12),
      new THREE.MeshBasicMaterial({ color: 0xe4572e })
    );
    this.contactDotMesh.visible = false;
    this.root.add(this.contactDotMesh);

    // ── 10. Dynamic Airflow Layer ─────────────────────────────────────────────
    this.root.add(this.airflowGroup);

    // Apply initial cutaway visibility state cleanly
    this.applyCutawayVisibility();
  }

  private applyCutawayVisibility(): void {
    const enabled = this.cutaway;
    this.palateCutawayMesh.visible = enabled;
    this.palateFullMesh.visible = !enabled;
    this.headCutawayMesh.visible = enabled;
    this.nasalChamberMesh.visible = enabled;
    this.lowerJawCutawayMesh.visible = enabled;
    this.oralBackdropMesh.visible = !enabled;

    for (const mesh of this.nearHalfTeeth) {
      mesh.visible = !enabled;
    }
    for (const mesh of this.cutawayGums) {
      mesh.visible = enabled;
    }
    for (const mesh of this.fullGums) {
      mesh.visible = !enabled;
    }
    for (const fold of this.vocalFoldMeshes) {
      fold.visible = enabled;
    }
    this.vocalGlowMesh.visible = enabled;
  }

  setCutaway(enabled: boolean): void {
    this.cutaway = enabled;
    this.applyCutawayVisibility();

    if (this.lastPose && this.lastKin) {
      const lipUMax = enabled ? 0.0 : 1.0;
      updateDynamicLipGeometry(this.upperLipGeo, this.lastKin, this.lastPose, true, lipUMax);
      updateDynamicLipGeometry(this.lowerLipGeo, this.lastKin, this.lastPose, false, lipUMax);
    }
  }

  update(
    pose: ArticulationPose,
    blendOrVelum?: number | PoseBlendChannels,
    showAirflow = true
  ): Mouth3DSpine {
    const kin = computeMouth3DSpine(pose, blendOrVelum);
    this.lastKin = kin;
    this.lastPose = pose;

    // 1. Jaw rotation around TMJ
    this.jawGroup.rotation.z = kin.jawAngle;

    // 2. Soft palate (velum) pivot: closed = +0.24 rad (sealed against pharynx), open = -0.34 rad
    this.velumGroup.rotation.z = lerp(0.24, -0.34, kin.velumOpenFactor);

    // 3. Nasal cavity tint
    const nasalActive = pose.velumOpen || pose.airflow === 'nasal';
    this.nasalChamberMat.opacity = nasalActive ? 0.26 : 0.08;

    // 4. Parametric 3D tongue mesh
    updateDynamicTongueGeometry(this.tongueGeo, kin, pose);

    // 5. Parametric 3D upper & lower lips (cleanly aligned at sagittal plane z=0 in Cutaway mode!)
    const lipUMax = this.cutaway ? 0.0 : 1.0;
    updateDynamicLipGeometry(this.upperLipGeo, kin, pose, true, lipUMax);
    updateDynamicLipGeometry(this.lowerLipGeo, kin, pose, false, lipUMax);

    // 6. Vocal folds appearance
    if (pose.voiced) {
      this.vocalFoldMat.color.setHex(0xe4572e);
      this.vocalFoldMat.emissive.setHex(0xc94721);
      this.vocalFoldMat.emissiveIntensity = 0.5;
      this.vocalGlowMat.opacity = 0.26;
    } else {
      this.vocalFoldMat.color.setHex(0x6d675d);
      this.vocalFoldMat.emissive.setHex(0x000000);
      this.vocalFoldMat.emissiveIntensity = 0;
      this.vocalGlowMat.opacity = 0;
    }

    // 7. Contact highlight beacon
    if (kin.contactPoint) {
      this.contactRingMesh.position.set(
        kin.contactPoint.x,
        kin.contactPoint.y,
        kin.contactPoint.z + 0.05
      );
      this.contactDotMesh.position.set(
        kin.contactPoint.x,
        kin.contactPoint.y,
        kin.contactPoint.z + 0.05
      );
      this.contactRingMesh.visible = true;
      this.contactDotMesh.visible = true;
    } else {
      this.contactRingMesh.visible = false;
      this.contactDotMesh.visible = false;
    }

    // 8. Rebuild airflow tubes & moving particles
    this.rebuildAirflow(pose, kin, showAirflow);

    return kin;
  }

  private rebuildAirflow(pose: ArticulationPose, kin: Mouth3DSpine, showAirflow: boolean): void {
    for (const child of [...this.airflowGroup.children]) {
      if (child instanceof THREE.Mesh) {
        child.geometry.dispose();
      }
      this.airflowGroup.remove(child);
    }
    this.particles = [];

    if (!showAirflow) return;

    const paths = computeAirflow3D(pose, kin);

    const addStream = (
      curve: THREE.CatmullRomCurve3,
      tubeMat: THREE.Material,
      particleMat: THREE.Material,
      radius: number,
      particleCount: number,
      speed: number,
      withConeTip = true
    ) => {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, radius, 8, false), tubeMat);
      this.airflowGroup.add(tube);

      if (withConeTip) {
        const endPt = curve.getPoint(1);
        const endTan = curve.getTangent(1).normalize();
        const cone = new THREE.Mesh(
          new THREE.ConeGeometry(radius * 2.3, radius * 5.8, 10),
          particleMat
        );
        cone.position.copy(endPt);
        cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), endTan);
        this.airflowGroup.add(cone);
      }

      for (let i = 0; i < particleCount; i++) {
        const bead = new THREE.Mesh(new THREE.SphereGeometry(radius * 1.75, 8, 8), particleMat);
        const offset = i / particleCount;
        // Preserve continuous animation phase across 60fps geometry updates!
        const phase = (offset + this.lastElapsed * speed) % 1;
        bead.position.copy(curve.getPoint(phase));
        this.airflowGroup.add(bead);
        this.particles.push({ mesh: bead, curve, offset, speed });
      }
    };

    if (paths.nasalCurve) {
      addStream(paths.nasalCurve, this.airTealMat, this.particleTealMat, 0.028, 5, 0.34, true);
    }

    for (const oral of paths.oralCurves) {
      const hasArrow = !paths.turbulenceCurve && !paths.stopPoint;
      addStream(oral, this.airTealMat, this.particleTealMat, 0.027, 5, 0.36, hasArrow);
    }

    if (paths.turbulenceCurve) {
      addStream(paths.turbulenceCurve, this.airTealMat, this.particleTealMat, 0.03, 4, 0.55, true);
    }

    if (paths.stopPoint) {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.18), this.airOrangeMat);
      bar.position.copy(paths.stopPoint);
      bar.rotation.z = 0.45;
      this.airflowGroup.add(bar);
    }

    for (const burst of paths.burstCurves) {
      addStream(burst, this.airOrangeMat, this.particleOrangeMat, 0.025, 2, 0.65, true);
    }
  }

  /**
   * Animate airflow beads, vocal fold pulse (modulated by live tone pitch when active),
   * and contact ring at 60fps.
   */
  tick(elapsedSeconds: number, reducedMotion: boolean, pitchLevel?: number | null): void {
    this.lastElapsed = elapsedSeconds;
    if (reducedMotion) return;

    for (const p of this.particles) {
      const t = (p.offset + elapsedSeconds * p.speed) % 1;
      p.mesh.position.copy(p.curve.getPoint(t));
    }

    if (this.lastPose?.voiced || (pitchLevel !== null && pitchLevel !== undefined)) {
      // Scale vocal-fold vibration rate & tension subtly with Chao pitch height (1 = low, 5 = high)
      const normPitch =
        pitchLevel !== null && pitchLevel !== undefined ? clamp((pitchLevel - 1) / 4, 0, 1) : 0.5;
      const pulseFreq = lerp(5.5, 11.5, normPitch);
      const vibFreq = lerp(22, 54, normPitch);
      const pulse = 1 + Math.sin(elapsedSeconds * pulseFreq) * lerp(0.11, 0.22, normPitch);
      this.vocalGlowMesh.scale.setScalar(pulse);

      const jitter = Math.sin(elapsedSeconds * vibFreq) * lerp(0.018, 0.011, normPitch);
      const gap = lerp(0.095, 0.068, normPitch); // tighter glottis at higher pitch!
      if (this.vocalFoldMeshes[0]) {
        this.vocalFoldMeshes[0].position.y = MOUTH_3D.larynxPos.y - gap + jitter;
      }
      if (this.vocalFoldMeshes[1]) {
        this.vocalFoldMeshes[1].position.y = MOUTH_3D.larynxPos.y + gap - jitter;
      }
    }

    if (this.contactRingMesh.visible) {
      const s = 1 + Math.sin(elapsedSeconds * 5.2) * 0.13;
      this.contactRingMesh.scale.setScalar(s);
    }
  }

  getLabelAnchors(pose: ArticulationPose): AnatomyLabelAnchor[] {
    const kin = this.lastKin ?? computeMouth3DSpine(pose);
    const nasalActive = pose.velumOpen || pose.airflow === 'nasal';
    return [
      {
        id: 'nasal',
        text: 'Nasal cavity',
        accent: nasalActive ? 'teal' : 'muted',
        worldPos: new THREE.Vector3(-0.22, 1.56, -0.3)
      },
      {
        id: 'palate',
        text: 'Roof of mouth',
        worldPos: new THREE.Vector3(-0.26, 1.06, -0.1)
      },
      {
        id: 'ridge',
        text: 'Gum ridge',
        worldPos: new THREE.Vector3(-1.14, 0.56, -0.05)
      },
      {
        id: 'teeth',
        text: 'Teeth',
        worldPos: new THREE.Vector3(-1.52, 0.22, -0.12)
      },
      {
        id: 'velum',
        text: 'Soft palate',
        subtext: nasalActive ? 'open' : 'closed',
        accent: nasalActive ? 'teal' : 'muted',
        worldPos: new THREE.Vector3(1.16, 0.72, 0.0)
      },
      {
        id: 'tongue',
        text: 'Tongue',
        accent: 'coral',
        worldPos: new THREE.Vector3(kin.body.x, kin.body.y - 0.06, 0.2)
      },
      {
        id: 'vocal',
        text: 'Vocal cords',
        subtext: pose.voiced ? 'vibrating' : 'quiet',
        accent: pose.voiced ? 'coral' : 'muted',
        worldPos: new THREE.Vector3(MOUTH_3D.larynxPos.x + 0.14, MOUTH_3D.larynxPos.y, 0.05)
      }
    ];
  }

  dispose(): void {
    this.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
      }
    });
    for (const mat of [
      this.enamelMat,
      this.gumMat,
      this.nasalChamberMat,
      this.vocalFoldMat,
      this.vocalGlowMat,
      this.airTealMat,
      this.airOrangeMat,
      this.particleTealMat,
      this.particleOrangeMat
    ]) {
      mat.dispose();
    }
  }
}

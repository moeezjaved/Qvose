import type { Landmark, Landmarks } from "../types";
import { IDX, CHEEK_SAMPLE, FOREHEAD_SAMPLE } from "../data/landmark-indices";
import { dist, tiltDeg } from "./geometry";

// Result of one computation. `ideal` (when present) lets the runner score it.
export interface ComputeResult {
  value: number;
  unit: "ratio" | "deg" | "pct" | "px";
  ideal?: [number, number];
  note?: string;
}

// Everything a compute function needs. Works in PIXEL space (aspect-correct),
// not normalized space, so x/y distances are comparable.
export interface ComputeCtx {
  lm: Landmarks;
  W: number;
  H: number;
  px: (i: number) => Landmark;
  faceWidth: number;
  faceHeight: number;
  planeZ: number;   // reference depth of the face plane (cheeks/brow/chin avg)
  imgData?: ImageData;
}

export function makeCtx(lm: Landmarks, W: number, H: number, imgData?: ImageData): ComputeCtx {
  const px = (i: number): Landmark => ({ x: lm[i].x * W, y: lm[i].y * H, z: lm[i].z * W });
  const faceWidth = dist(px(IDX.cheekLeft), px(IDX.cheekRight));
  const faceHeight = dist(px(IDX.hairlineApprox), px(IDX.chinBottom));
  const planeZ =
    (px(IDX.cheekLeft).z + px(IDX.cheekRight).z + px(IDX.hairlineApprox).z + px(IDX.chinBottom).z) / 4;
  return { lm, W, H, px, faceWidth, faceHeight, planeZ, imgData };
}

// Linear map of v in [lo,hi] -> [0,100], clamped.
function lin(v: number, lo: number, hi: number): number {
  return Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100));
}
// Depth projection of a landmark forward of the face plane, normalized.
function projection(c: ComputeCtx, i: number): number {
  return ((c.planeZ - c.px(i).z) / c.faceWidth) * 100;
}

// Average RGB over small boxes around the given landmark indices.
function sample(c: ComputeCtx, indices: number[], box = 0.012): { r: number; g: number; b: number } | null {
  if (!c.imgData) return null;
  const { data, width, height } = c.imgData;
  let r = 0, g = 0, b = 0, n = 0;
  const half = Math.round(box * width);
  for (const i of indices) {
    const cx = Math.round(c.lm[i].x * width);
    const cy = Math.round(c.lm[i].y * height);
    for (let y = cy - half; y <= cy + half; y++) {
      for (let x = cx - half; x <= cx + half; x++) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const o = (y * width + x) * 4;
        r += data[o]; g += data[o + 1]; b += data[o + 2]; n++;
      }
    }
  }
  return n ? { r: r / n, g: g / n, b: b / n } : null;
}

// Symmetry helper: compare a left/right landmark pair's distance to the midline.
function pairAsym(c: ComputeCtx, l: number, r: number, midX: number): number {
  return Math.abs(Math.abs(c.px(l).x - midX) - Math.abs(c.px(r).x - midX));
}

// ---------------------------------------------------------------------------
// The compute table: test id -> measurement. Only frontal-computable tests are
// here; everything else in the catalog is rendered as "advanced" (needs a
// profile photo, a classifier, or skin CV).
// ---------------------------------------------------------------------------
export const COMPUTE: Record<string, (c: ComputeCtx) => ComputeResult> = {
  // ---- General -----------------------------------------------------------
  facial_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const pairs: [number, number][] = [
      [IDX.leftEyeOuter, IDX.rightEyeOuter],
      [IDX.leftEyeInner, IDX.rightEyeInner],
      [IDX.noseLeft, IDX.noseRight],
      [IDX.mouthLeft, IDX.mouthRight],
      [IDX.jawLeft, IDX.jawRight],
      [IDX.leftBrowPeak, IDX.rightBrowPeak],
    ];
    const dev = pairs.reduce((s, [l, r]) => s + pairAsym(c, l, r, midX), 0) / pairs.length;
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 400), unit: "pct", ideal: [90, 100] };
  },
  facial_proportions: (c) => {
    const t1 = dist(c.px(IDX.hairlineApprox), c.px(IDX.browCenter));
    const t2 = dist(c.px(IDX.browCenter), c.px(IDX.subnasale));
    const t3 = dist(c.px(IDX.subnasale), c.px(IDX.chinBottom));
    const mean = (t1 + t2 + t3) / 3;
    const sd = Math.sqrt(((t1 - mean) ** 2 + (t2 - mean) ** 2 + (t3 - mean) ** 2) / 3);
    return { value: (1 - sd / mean) * 100, unit: "pct", ideal: [85, 100] };
  },
  face_shape: (c) => {
    const whr = c.faceWidth / c.faceHeight;
    const note = whr > 0.95 ? "Round / square" : whr > 0.8 ? "Oval (balanced)" : "Oblong / long";
    return { value: whr, unit: "ratio", ideal: [0.8, 0.95], note };
  },

  // ---- Eyebrows ----------------------------------------------------------
  brow_tilt: (c) => {
    const l = tiltDeg(c.px(IDX.leftBrowInner), c.px(IDX.leftBrowOuter));
    const r = -tiltDeg(c.px(IDX.rightBrowInner), c.px(IDX.rightBrowOuter));
    return { value: (l + r) / 2, unit: "deg", ideal: [3, 12] };
  },
  brow_eye_distance: (c) => {
    const d = (dist(c.px(IDX.leftBrowPeak), c.px(IDX.leftEyeTop)) +
      dist(c.px(IDX.rightBrowPeak), c.px(IDX.rightEyeTop))) / 2;
    return { value: (d / c.faceHeight) * 100, unit: "pct", ideal: [6, 11] };
  },
  brow_length: (c) => {
    const len = (dist(c.px(IDX.leftBrowInner), c.px(IDX.leftBrowOuter)) +
      dist(c.px(IDX.rightBrowInner), c.px(IDX.rightBrowOuter))) / 2;
    const eye = (dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter)) +
      dist(c.px(IDX.rightEyeInner), c.px(IDX.rightEyeOuter))) / 2;
    return { value: len / eye, unit: "ratio", ideal: [1.0, 1.3] };
  },
  brow_arch_height: (c) => {
    const l = c.px(IDX.leftBrowInner).y - c.px(IDX.leftBrowPeak).y;
    const r = c.px(IDX.rightBrowInner).y - c.px(IDX.rightBrowPeak).y;
    return { value: ((l + r) / 2 / c.faceHeight) * 100, unit: "pct", ideal: [1, 5] };
  },
  brow_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const dev = (pairAsym(c, IDX.leftBrowInner, IDX.rightBrowInner, midX) +
      pairAsym(c, IDX.leftBrowPeak, IDX.rightBrowPeak, midX)) / 2;
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 400), unit: "pct", ideal: [90, 100] };
  },
  inter_brow_spacing: (c) => {
    const gap = dist(c.px(IDX.leftBrowInner), c.px(IDX.rightBrowInner));
    const eye = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    return { value: gap / eye, unit: "ratio", ideal: [0.9, 1.1] };
  },

  // ---- Eyes --------------------------------------------------------------
  canthal_tilt: (c) => {
    const l = tiltDeg(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    const r = -tiltDeg(c.px(IDX.rightEyeInner), c.px(IDX.rightEyeOuter));
    const v = (l + r) / 2;
    return { value: v, unit: "deg", ideal: [4, 9], note: v >= 0 ? "Positive tilt" : "Negative tilt" };
  },
  palpebral_fissure_length: (c) => {
    const w = (dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter)) +
      dist(c.px(IDX.rightEyeInner), c.px(IDX.rightEyeOuter))) / 2;
    return { value: (w / c.faceWidth) * 100, unit: "pct", ideal: [18, 24] };
  },
  palpebral_fissure_height: (c) => {
    const h = (dist(c.px(IDX.leftEyeTop), c.px(IDX.leftEyeBottom)) +
      dist(c.px(IDX.rightEyeTop), c.px(IDX.rightEyeBottom))) / 2;
    return { value: (h / c.faceHeight) * 100, unit: "pct", ideal: [3, 6] };
  },
  eye_aspect_ratio: (c) => {
    const w = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    const h = dist(c.px(IDX.leftEyeTop), c.px(IDX.leftEyeBottom));
    return { value: w / h, unit: "ratio", ideal: [2.8, 3.6] };
  },
  intercanthal_distance: (c) => {
    const icd = dist(c.px(IDX.leftEyeInner), c.px(IDX.rightEyeInner));
    const eye = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    return { value: icd / eye, unit: "ratio", ideal: [0.9, 1.1], note: "Ideal ≈ one eye-width apart" };
  },
  interpupillary_distance: (c) => {
    const ipd = dist(c.px(IDX.leftIris), c.px(IDX.rightIris));
    return { value: (ipd / c.faceWidth) * 100, unit: "pct", ideal: [44, 49] };
  },
  eye_spacing_ratio: (c) => {
    const fifths = c.faceWidth / 5;
    const icd = dist(c.px(IDX.leftEyeInner), c.px(IDX.rightEyeInner));
    return { value: icd / fifths, unit: "ratio", ideal: [0.9, 1.1], note: "Rule of fifths" };
  },
  eye_symmetry: (c) => {
    const lw = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    const rw = dist(c.px(IDX.rightEyeInner), c.px(IDX.rightEyeOuter));
    return { value: (1 - Math.abs(lw - rw) / Math.max(lw, rw)) * 100, unit: "pct", ideal: [92, 100] };
  },
  eye_size_face_ratio: (c) => {
    const area = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter)) *
      dist(c.px(IDX.leftEyeTop), c.px(IDX.leftEyeBottom));
    return { value: (area / (c.faceWidth * c.faceHeight)) * 1000, unit: "ratio", ideal: [6, 12] };
  },

  // ---- Nose --------------------------------------------------------------
  nasal_width: (c) => {
    const w = dist(c.px(IDX.noseLeft), c.px(IDX.noseRight));
    return { value: (w / c.faceWidth) * 100, unit: "pct", ideal: [18, 24] };
  },
  nasal_length: (c) => {
    const len = dist(c.px(IDX.radix), c.px(IDX.subnasale));
    return { value: (len / c.faceHeight) * 100, unit: "pct", ideal: [30, 38] };
  },
  nasal_index: (c) => {
    const w = dist(c.px(IDX.noseLeft), c.px(IDX.noseRight));
    const len = dist(c.px(IDX.radix), c.px(IDX.subnasale));
    return { value: w / len, unit: "ratio", ideal: [0.55, 0.75] };
  },
  alar_intercanthal: (c) => {
    const alar = dist(c.px(IDX.noseLeft), c.px(IDX.noseRight));
    const icd = dist(c.px(IDX.leftEyeInner), c.px(IDX.rightEyeInner));
    return { value: alar / icd, unit: "ratio", ideal: [0.9, 1.1], note: "Alae ≈ inner-eye width" };
  },
  nasal_bridge_width: (c) => {
    const w = dist(c.px(IDX.bridgeLeft), c.px(IDX.bridgeRight));
    return { value: (w / c.faceWidth) * 100, unit: "pct", ideal: [8, 14] };
  },
  nasal_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const dev = pairAsym(c, IDX.noseLeft, IDX.noseRight, midX);
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 600), unit: "pct", ideal: [92, 100] };
  },

  // ---- Lips --------------------------------------------------------------
  lip_ratio: (c) => {
    const up = dist(c.px(IDX.lipTop), c.px(IDX.lipInner));
    const lo = dist(c.px(IDX.lipInnerLower), c.px(IDX.lipBottom));
    return { value: lo === 0 ? 0 : up / lo, unit: "ratio", ideal: [0.5, 0.8], note: "Upper : lower" };
  },
  lip_width: (c) => {
    const w = dist(c.px(IDX.mouthLeft), c.px(IDX.mouthRight));
    return { value: (w / c.faceWidth) * 100, unit: "pct", ideal: [38, 48] };
  },
  mouth_nose_width_ratio: (c) => {
    const mouth = dist(c.px(IDX.mouthLeft), c.px(IDX.mouthRight));
    const nose = dist(c.px(IDX.noseLeft), c.px(IDX.noseRight));
    return { value: mouth / nose, unit: "ratio", ideal: [1.4, 1.7] };
  },
  upper_lip_height: (c) => {
    const h = dist(c.px(IDX.lipTop), c.px(IDX.lipBottom));
    return { value: (h / c.faceHeight) * 100, unit: "pct", ideal: [7, 12] };
  },
  philtrum_length: (c) => {
    const ph = dist(c.px(IDX.subnasale), c.px(IDX.lipTop));
    const chin = dist(c.px(IDX.lipBottom), c.px(IDX.chinBottom));
    return { value: ph / chin, unit: "ratio", ideal: [0.4, 0.55] };
  },
  lip_chin_distance: (c) => {
    const d = dist(c.px(IDX.lipBottom), c.px(IDX.chinBottom));
    return { value: (d / c.faceHeight) * 100, unit: "pct", ideal: [13, 19] };
  },
  lip_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const dev = pairAsym(c, IDX.mouthLeft, IDX.mouthRight, midX);
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 500), unit: "pct", ideal: [92, 100] };
  },

  // ---- Cheeks ------------------------------------------------------------
  cheekbone_width: (c) => {
    return { value: (c.faceWidth / c.faceHeight) * 100, unit: "pct", ideal: [78, 92], note: "Bizygomatic : height" };
  },
  midface_ratio: (c) => {
    const mid = dist(c.px(IDX.browCenter), c.px(IDX.subnasale));
    return { value: (mid / c.faceHeight) * 100, unit: "pct", ideal: [30, 38] };
  },
  cheek_jaw_taper: (c) => {
    const jaw = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight));
    return { value: jaw / c.faceWidth, unit: "ratio", ideal: [0.7, 0.85], note: "Jaw narrower than cheeks" };
  },
  cheek_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const dev = pairAsym(c, IDX.malarLeft, IDX.malarRight, midX);
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 400), unit: "pct", ideal: [90, 100] };
  },

  // ---- Jaw ---------------------------------------------------------------
  bigonial_width: (c) => {
    const jaw = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight));
    return { value: (jaw / c.faceWidth) * 100, unit: "pct", ideal: [70, 85] };
  },
  jaw_cheek_ratio: (c) => {
    const jaw = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight));
    return { value: jaw / c.faceWidth, unit: "ratio", ideal: [0.7, 0.85] };
  },
  jaw_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const dev = (pairAsym(c, IDX.jawLeft, IDX.jawRight, midX) +
      pairAsym(c, IDX.jawMidLeft, IDX.jawMidRight, midX)) / 2;
    return { value: Math.max(0, 100 - (dev / c.faceWidth) * 400), unit: "pct", ideal: [90, 100] };
  },
  jawline_length: (c) => {
    const len = dist(c.px(IDX.jawLeft), c.px(IDX.chinBottom));
    return { value: (len / c.faceWidth) * 100, unit: "pct", ideal: [55, 70] };
  },

  // ---- Chin --------------------------------------------------------------
  chin_height: (c) => {
    const h = dist(c.px(IDX.lipBottom), c.px(IDX.chinBottom));
    const lower = dist(c.px(IDX.subnasale), c.px(IDX.chinBottom));
    return { value: (h / lower) * 100, unit: "pct", ideal: [33, 45] };
  },
  chin_width: (c) => {
    const w = dist(c.px(IDX.jawMidLeft), c.px(IDX.jawMidRight));
    return { value: (w / c.faceWidth) * 100, unit: "pct", ideal: [28, 40] };
  },
  lower_third_proportion: (c) => {
    const lower = dist(c.px(IDX.subnasale), c.px(IDX.chinBottom));
    return { value: (lower / c.faceHeight) * 100, unit: "pct", ideal: [33, 38] };
  },
  chin_philtrum_ratio: (c) => {
    const chin = dist(c.px(IDX.lipBottom), c.px(IDX.chinBottom));
    const ph = dist(c.px(IDX.subnasale), c.px(IDX.lipTop));
    return { value: chin / ph, unit: "ratio", ideal: [1.8, 2.4] };
  },
  chin_symmetry: (c) => {
    const midX = (c.px(IDX.cheekLeft).x + c.px(IDX.cheekRight).x) / 2;
    const off = Math.abs(c.px(IDX.chinBottom).x - midX);
    return { value: Math.max(0, 100 - (off / c.faceWidth) * 400), unit: "pct", ideal: [92, 100] };
  },

  // ---- Skin (CV-lite color sampling) -------------------------------------
  skin_tone: (c) => {
    const s = sample(c, CHEEK_SAMPLE);
    if (!s) return { value: 0, unit: "pct", note: "No pixel data" };
    const lum = (0.299 * s.r + 0.587 * s.g + 0.114 * s.b) / 255 * 100;
    return { value: lum, unit: "pct", note: `Brightness ${Math.round(lum)} / 100` };
  },
  skin_evenness: (c) => {
    const cheek = sample(c, CHEEK_SAMPLE);
    const fore = sample(c, FOREHEAD_SAMPLE);
    if (!cheek || !fore) return { value: 0, unit: "pct", note: "No pixel data" };
    const diff = (Math.abs(cheek.r - fore.r) + Math.abs(cheek.g - fore.g) + Math.abs(cheek.b - fore.b)) / 3;
    return { value: Math.max(0, 100 - (diff / 255) * 300), unit: "pct", ideal: [80, 100] };
  },
  skin_redness: (c) => {
    const s = sample(c, CHEEK_SAMPLE);
    if (!s) return { value: 0, unit: "pct", note: "No pixel data" };
    const redness = (s.r - (s.g + s.b) / 2) / 255 * 100;
    return { value: Math.max(0, redness), unit: "pct", ideal: [0, 8], note: "Lower is calmer" };
  },
  skin_undertone: (c) => {
    const s = sample(c, CHEEK_SAMPLE);
    if (!s) return { value: 0, unit: "ratio", note: "No pixel data" };
    const wc = (s.r - s.b) / 255;
    return { value: wc, unit: "ratio", note: wc > 0.06 ? "Warm" : wc < 0.0 ? "Cool" : "Neutral" };
  },

  // ---- Geometry heuristics for "perception" tests ------------------------
  // Honest estimates from proportions/dimorphism — NOT trained models.
  facial_masculinity: (c) => {
    const jaw = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight)) / c.faceWidth;     // wider = masc
    const browLow = 1 - lin(
      (dist(c.px(IDX.leftBrowPeak), c.px(IDX.leftEyeTop)) / c.faceHeight) * 100, 5, 12) / 100; // lower brow = masc
    const fwhr = c.faceWidth / dist(c.px(IDX.browCenter), c.px(IDX.lipTop));    // higher = masc
    const masc = (lin(jaw, 0.7, 0.9) + browLow * 100 + lin(fwhr, 1.7, 2.2)) / 3;
    return { value: masc, unit: "pct", note: "Geometry estimate (not a trained model)" };
  },
  facial_femininity: (c) => {
    const jaw = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight)) / c.faceWidth;
    const fwhr = c.faceWidth / dist(c.px(IDX.browCenter), c.px(IDX.lipTop));
    const masc = (lin(jaw, 0.7, 0.9) + lin(fwhr, 1.7, 2.2)) / 2;
    return { value: 100 - masc, unit: "pct", note: "Geometry estimate (not a trained model)" };
  },
  facial_averageness: (c) => {
    // Closeness of core ratios to their aesthetic centers.
    const checks: [number, number, number][] = [
      [c.faceWidth / c.faceHeight, 0.875, 0.1],                                   // WHR
      [dist(c.px(IDX.noseLeft), c.px(IDX.noseRight)) /
        dist(c.px(IDX.radix), c.px(IDX.subnasale)), 0.65, 0.15],                  // nasal index
      [dist(c.px(IDX.leftEyeInner), c.px(IDX.rightEyeInner)) /
        dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter)), 1.0, 0.2],          // eye spacing
    ];
    const closeness = checks.reduce((s, [v, mid, tol]) =>
      s + Math.max(0, 1 - Math.abs(v - mid) / tol), 0) / checks.length;
    return { value: closeness * 100, unit: "pct", ideal: [70, 100], note: "Proportion-based estimate" };
  },

  canthal_tilt_class: (c) => {
    const l = tiltDeg(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
    const r = -tiltDeg(c.px(IDX.rightEyeInner), c.px(IDX.rightEyeOuter));
    const v = (l + r) / 2;
    return { value: v, unit: "deg", note: v > 2 ? "Positive (upturned)" : v < -1 ? "Negative (downturned)" : "Neutral" };
  },
  eye_shape: (c) => {
    const ar = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter)) /
      dist(c.px(IDX.leftEyeTop), c.px(IDX.leftEyeBottom));
    const note = ar > 3.6 ? "Narrow / almond" : ar < 2.8 ? "Round" : "Almond";
    return { value: ar, unit: "ratio", note };
  },
  lip_fullness: (c) => {
    const h = (dist(c.px(IDX.lipTop), c.px(IDX.lipBottom)) / c.faceHeight) * 100;
    const note = h > 11 ? "Full" : h < 7 ? "Thin" : "Medium";
    return { value: h, unit: "pct", note };
  },
  lip_corner_angle: (c) => {
    const center = (c.px(IDX.lipTop).y + c.px(IDX.lipBottom).y) / 2;
    const corner = (c.px(IDX.mouthLeft).y + c.px(IDX.mouthRight).y) / 2;
    return { value: ((center - corner) / c.faceHeight) * 100, unit: "pct", ideal: [-1, 4], note: "Positive = upturned" };
  },
  chin_shape: (c) => {
    const w = dist(c.px(IDX.jawMidLeft), c.px(IDX.jawMidRight));
    const h = dist(c.px(IDX.lipBottom), c.px(IDX.chinBottom));
    const r = w / h;
    return { value: r, unit: "ratio", note: r > 1.6 ? "Square / round" : r < 1.0 ? "Pointed" : "Balanced" };
  },

  // ---- Depth-based projection (from MediaPipe 3D z-axis, frontal) ---------
  tip_projection: (c) => ({ value: projection(c, IDX.noseTip), unit: "pct", note: "Relative depth estimate" }),
  malar_projection: (c) => ({
    value: (projection(c, IDX.malarLeft) + projection(c, IDX.malarRight)) / 2,
    unit: "pct", note: "Relative depth estimate",
  }),
  chin_projection: (c) => ({ value: projection(c, IDX.chinBottom), unit: "pct", note: "Relative depth estimate" }),
};

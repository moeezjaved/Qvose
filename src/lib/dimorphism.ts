import type { Landmarks } from "../types";
import { IDX } from "../data/landmark-indices";
import { dist } from "./geometry";
import { makeCtx, type ComputeCtx } from "./compute";

// Per-feature sexual-dimorphism estimate. masc is 0..100 where 0 = hyper
// feminine, 50 = neutral, 100 = hyper masculine. These are GEOMETRY HEURISTICS,
// not trained models — they read structure (jaw width, brow height, lip fullness,
// eye openness) the way the aesthetics literature associates with dimorphism.

export interface FeatureDimorphism {
  feature: string;
  cropIndices: number[];   // landmarks bounding the region to crop from the photo
  padX: number;            // crop padding (fraction of region width)
  padY: number;
  masc: number;            // 0..100
  label: "Feminine" | "Masculine" | "Balanced";
  explanation: string;
}

export interface DimorphismReport {
  overallMasc: number;
  overallLabel: "Feminine" | "Masculine" | "Balanced";
  features: FeatureDimorphism[];
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const lin = (v: number, lo: number, hi: number) => clamp(((v - lo) / (hi - lo)) * 100);
function label(masc: number): "Feminine" | "Masculine" | "Balanced" {
  return masc < 45 ? "Feminine" : masc > 55 ? "Masculine" : "Balanced";
}

function eyebrows(c: ComputeCtx): { masc: number; explanation: string } {
  const browEye = ((dist(c.px(IDX.leftBrowPeak), c.px(IDX.leftEyeTop)) +
    dist(c.px(IDX.rightBrowPeak), c.px(IDX.rightEyeTop))) / 2 / c.faceHeight) * 100;
  // lower brows (small gap) read more masculine
  const masc = lin(11 - browEye, 0, 7);
  return {
    masc,
    explanation: browEye > 8
      ? "Higher-set brows with a soft arch read gently feminine, keeping the upper third open and delicate."
      : "Lower-set, flatter brows give the upper third a stronger, more masculine frame.",
  };
}

function eyes(c: ComputeCtx): { masc: number; explanation: string } {
  const open = ((dist(c.px(IDX.leftEyeTop), c.px(IDX.leftEyeBottom)) +
    dist(c.px(IDX.rightEyeTop), c.px(IDX.rightEyeBottom))) / 2 / c.faceHeight) * 100;
  const masc = lin(5.5 - open, -1, 3); // smaller openness → masculine
  return {
    masc,
    explanation: open > 4
      ? "Open, rounded eyes with clear vertical exposure create a soft, youthful and feminine gaze."
      : "Narrower, hunter-set eyes give a more focused, masculine expression.",
  };
}

function nose(c: ComputeCtx): { masc: number; explanation: string } {
  const width = (dist(c.px(IDX.noseLeft), c.px(IDX.noseRight)) / c.faceWidth) * 100;
  const masc = lin(width, 17, 26); // wider → masculine
  return {
    masc,
    explanation: width < 22
      ? "A narrow base and straight dorsum keep the nose delicate and feminine."
      : "A wider base and stronger dorsum give the nose a more masculine presence.",
  };
}

function lips(c: ComputeCtx): { masc: number; explanation: string } {
  const fullness = (dist(c.px(IDX.lipTop), c.px(IDX.lipBottom)) / c.faceHeight) * 100;
  const masc = lin(11 - fullness, 0, 6); // fuller → feminine
  return {
    masc,
    explanation: fullness > 9
      ? "Fuller lips with a defined Cupid's bow add a feminine softness to the mid-face."
      : "Thinner, flatter lips read more neutral-to-masculine.",
  };
}

function cheeks(c: ComputeCtx): { masc: number; explanation: string } {
  const fwhr = c.faceWidth / dist(c.px(IDX.browCenter), c.px(IDX.lipTop));
  const masc = lin(fwhr, 1.7, 2.2); // higher width-to-height → masculine
  return {
    masc,
    explanation: fwhr < 1.95
      ? "Moderate cheek width with smooth contours keeps the mid-face soft and feminine."
      : "A wider, higher cheek structure adds a stronger, more masculine mid-face.",
  };
}

function jaw(c: ComputeCtx): { masc: number; explanation: string } {
  const ratio = dist(c.px(IDX.jawLeft), c.px(IDX.jawRight)) / c.faceWidth;
  const masc = lin(ratio, 0.7, 0.9); // wider jaw → masculine
  return {
    masc,
    explanation: ratio < 0.8
      ? "A U-shaped jawline with standard width and a lean contour reads feminine and delicate."
      : "A broad, square jaw gives the lower face a defined, masculine structure.",
  };
}

function chin(c: ComputeCtx): { masc: number; explanation: string } {
  const w = (dist(c.px(IDX.jawMidLeft), c.px(IDX.jawMidRight)) / c.faceWidth) * 100;
  const masc = lin(w, 28, 42); // wider chin → masculine
  return {
    masc,
    explanation: w < 35
      ? "A narrow, centered chin keeps the lower third tapered and feminine."
      : "A broader chin gives the lower face a stronger, more masculine base.",
  };
}

// Per-feature crop padding tuned so each card shows JUST that feature (tight),
// the way Qoves isolates the brows / lips / nose etc.
const FEATURES: { feature: string; cropIndices: number[]; padX: number; padY: number; fn: (c: ComputeCtx) => { masc: number; explanation: string } }[] = [
  { feature: "Eyebrows", cropIndices: [IDX.leftBrowOuter, IDX.leftBrowInner, IDX.rightBrowInner, IDX.rightBrowOuter, IDX.leftBrowPeak, IDX.rightBrowPeak], padX: 0.12, padY: 1.1, fn: eyebrows },
  { feature: "Eyes", cropIndices: [IDX.leftEyeOuter, IDX.rightEyeOuter, IDX.leftEyeTop, IDX.leftEyeBottom, IDX.rightEyeTop, IDX.rightEyeBottom], padX: 0.1, padY: 0.7, fn: eyes },
  { feature: "Nose", cropIndices: [IDX.radix, IDX.noseLeft, IDX.noseRight, IDX.subnasale, IDX.noseTip], padX: 0.45, padY: 0.12, fn: nose },
  { feature: "Lips", cropIndices: [IDX.mouthLeft, IDX.mouthRight, IDX.lipTop, IDX.lipBottom], padX: 0.22, padY: 0.55, fn: lips },
  { feature: "Cheeks", cropIndices: [IDX.cheekLeft, IDX.cheekRight, IDX.malarLeft, IDX.malarRight], padX: 0.06, padY: 0.35, fn: cheeks },
  { feature: "Jaw", cropIndices: [IDX.jawLeft, IDX.jawRight, IDX.jawMidLeft, IDX.jawMidRight, IDX.chinBottom], padX: 0.08, padY: 0.18, fn: jaw },
  { feature: "Chin", cropIndices: [IDX.lipBottom, IDX.chinBottom, IDX.jawMidLeft, IDX.jawMidRight], padX: 0.4, padY: 0.3, fn: chin },
];

// Gender prior: without a trained dimorphism model, the questionnaire's gender
// answer is the strongest signal (Qoves uses it too). Geometry then nudges each
// feature around that baseline so features still vary.
function genderPrior(gender?: string): number {
  return gender === "male" ? 72 : gender === "female" ? 28 : 50;
}

// Explanations keyed by feature + final label, so the copy always agrees with
// the slider (no "feminine" text under a Masculine reading).
const EXPLAIN: Record<string, Record<"Feminine" | "Masculine" | "Balanced", string>> = {
  Eyebrows: {
    Feminine: "Higher-set brows with a soft arch keep the upper third open and delicate.",
    Masculine: "Lower, flatter, fuller brows give the upper third a stronger, more masculine frame.",
    Balanced: "Your brow height and shape sit between masculine and feminine.",
  },
  Eyes: {
    Feminine: "Open, rounded eyes with clear vertical exposure read soft and feminine.",
    Masculine: "Deeper-set, narrower eyes give a more focused, masculine expression.",
    Balanced: "Eye openness sits near the middle of the range.",
  },
  Nose: {
    Feminine: "A narrow base and straight dorsum keep the nose delicate.",
    Masculine: "A wider base and stronger dorsum give the nose a masculine presence.",
    Balanced: "Nasal width is around average for the range.",
  },
  Lips: {
    Feminine: "Fuller lips with a defined Cupid's bow add a feminine softness.",
    Masculine: "Thinner, flatter lips read more neutral-to-masculine.",
    Balanced: "Lip fullness is mid-range.",
  },
  Cheeks: {
    Feminine: "Smooth cheek contours keep the mid-face soft and feminine.",
    Masculine: "A wider, higher cheek structure adds a stronger mid-face.",
    Balanced: "Cheek structure is balanced.",
  },
  Jaw: {
    Feminine: "A U-shaped jawline with a lean contour reads feminine.",
    Masculine: "A broad, defined jaw gives the lower face a masculine structure.",
    Balanced: "Jaw width sits mid-range.",
  },
  Chin: {
    Feminine: "A narrow, centered chin keeps the lower third tapered and feminine.",
    Masculine: "A broader, stronger chin gives the lower face a masculine base.",
    Balanced: "Chin width is balanced.",
  },
};

export function buildDimorphism(lm: Landmarks, W: number, H: number, gender?: string, priorOverride?: number): DimorphismReport {
  const c = makeCtx(lm, W, H);
  // A model-derived prior (from the Face++ gender read) overrides the
  // self-reported gender prior when available.
  const prior = priorOverride ?? genderPrior(gender);
  const features: FeatureDimorphism[] = FEATURES.map(({ feature, cropIndices, padX, padY, fn }) => {
    const { masc } = fn(c);
    // blend: prior baseline + geometry deviation from neutral
    const blended = Math.round(clamp(prior + (masc - 50) * 0.8));
    const lab = label(blended);
    return { feature, cropIndices, padX, padY, masc: blended, label: lab, explanation: EXPLAIN[feature][lab] };
  });
  const overallMasc = Math.round(features.reduce((s, f) => s + f.masc, 0) / features.length);
  return { overallMasc, overallLabel: label(overallMasc), features };
}

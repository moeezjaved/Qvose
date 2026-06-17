// Named MediaPipe Face Mesh landmark indices (468/478-point topology).
// Reference: google/mediapipe Face Mesh canonical model. "left"/"right" are in
// IMAGE space (left = viewer's left). The face_landmarker.task model outputs
// 478 points including iris centers (468 = left iris, 473 = right iris).

export const IDX = {
  // Eyes — corners (canthi)
  leftEyeOuter: 33,
  leftEyeInner: 133,
  rightEyeInner: 362,
  rightEyeOuter: 263,
  // Eyes — vertical extremes (openness)
  leftEyeTop: 159,
  leftEyeBottom: 145,
  rightEyeTop: 386,
  rightEyeBottom: 374,
  // Iris centers (478-pt model)
  leftIris: 468,
  rightIris: 473,

  // Eyebrows — inner head, arch peak, outer tail
  leftBrowInner: 55,
  leftBrowPeak: 105,
  leftBrowOuter: 46,
  rightBrowInner: 285,
  rightBrowPeak: 334,
  rightBrowOuter: 276,

  // Face width (zygomatic / cheekbone extremes)
  cheekLeft: 234,
  cheekRight: 454,
  // Mid-cheek (malar) points
  malarLeft: 50,
  malarRight: 280,

  // Jaw width (gonial points) + mid jaw
  jawLeft: 172,
  jawRight: 397,
  jawMidLeft: 150,
  jawMidRight: 379,

  // Vertical reference points
  hairlineApprox: 10, // top of forehead (approx — true hairline isn't landmarked)
  glabella: 9,
  browCenter: 9,
  noseTip: 1,
  noseBottom: 2,
  subnasale: 94,      // base of nose / top of philtrum
  radix: 168,         // nasal bridge top (between eyes)
  chinBottom: 152,

  // Nose width (alae) + bridge
  noseLeft: 129,
  noseRight: 358,
  bridgeLeft: 196,
  bridgeRight: 419,

  // Lips
  lipTop: 0,          // cupid's bow center (upper vermilion top)
  lipInner: 13,       // inner upper lip
  lipInnerLower: 14,  // inner lower lip
  lipBottom: 17,      // lower vermilion bottom
  mouthLeft: 61,
  mouthRight: 291,
  cupidLeft: 37,
  cupidRight: 267,
} as const;

// MediaPipe face-oval ring (ordered) — the outer face silhouette.
export const FACE_OVAL = [
  10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378,
  400, 377, 152, 148, 176, 149, 150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109,
];

// Paired left/right landmarks for the symmetry-midline dot overlay.
export const SYMMETRY_PAIRS: [number, number][] = [
  [33, 263], [133, 362], [105, 334], [129, 358], [61, 291], [172, 397], [234, 454],
];

// Cheek skin-sampling anchors (used by skin-cv color tests).
export const CHEEK_SAMPLE = [50, 280, 425, 205];
export const FOREHEAD_SAMPLE = [10, 67, 297, 9];

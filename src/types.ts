// A single MediaPipe landmark (normalized 0..1 coords, z relative depth).
export interface Landmark {
  x: number;
  y: number;
  z: number;
}

export type Landmarks = Landmark[];

// One computed measurement from the face.
export interface Metric {
  key: string;
  label: string;
  value: number;        // raw measured value (ratio, degrees, or %)
  unit: "ratio" | "deg" | "pct";
}

// A metric after it's been scored against its ideal range.
export interface ScoredMetric extends Metric {
  score: number;        // 0..100
  ideal: [number, number];
  weight: number;
  flagged: boolean;     // below the "needs attention" threshold
}

export interface Recommendation {
  metricKey: string;
  title: string;
  detail: string;
}

export interface AnalysisResult {
  overall: number;            // 0..100 weighted
  metrics: ScoredMetric[];
  recommendations: Recommendation[];
}

// ---------------------------------------------------------------------------
// Test registry (Qoves-style 160+ test catalog)
// ---------------------------------------------------------------------------

// How a given test is computed. Drives what we can run today vs. what needs
// an extra model / different photo before it can produce a number.
export type TestMethod =
  | "geometry"          // frontal landmark math — runs now
  | "geometry-profile"  // needs a side-profile photo
  | "skin-cv"           // needs skin texture/color analysis
  | "model"             // needs a trained classifier (perception, shape, etc.)
  | "manual";           // best judged by a human reviewer

export interface FaceTest {
  id: string;
  category: string;
  name: string;
  description: string;
  method: TestMethod;
}

// Result of running one test against a face.
export interface TestOutcome {
  test: FaceTest;
  status: "scored" | "measured" | "unavailable";
  value?: number;
  unit?: "ratio" | "deg" | "pct" | "px";
  score?: number;       // 0..100 when an ideal range exists
  note?: string;        // classification label or "why unavailable"
}

export interface CategoryResult {
  category: string;
  total: number;
  scored: number;       // how many produced a score
  avgScore: number | null;
  outcomes: TestOutcome[];
}

export interface FullReport {
  overall: number | null;
  totalTests: number;
  scoredTests: number;
  categories: CategoryResult[];
}

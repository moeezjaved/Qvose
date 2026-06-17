import type { Tensor } from "onnxruntime-web";
import type { ResultValue } from "../merge";

// A pluggable ONNX model: where to load it, how to preprocess the face crop,
// and how to turn its output into a FaceLab test result. Add a model here and
// it lights up automatically once the .onnx file is dropped in public/models/.
export interface MlModel {
  id: string;
  testId: string;          // which FaceLab test this fills
  url: string;             // served from /models/ (see public/models/README.md)
  inputSize: number;       // square crop size the model expects
  mean: [number, number, number];
  scale: number;           // multiply after mean subtraction (1 for Caffe-style)
  bgr: boolean;            // channel order
  toResult: (out: Tensor) => ResultValue;
}

function softmax(a: number[]): number[] {
  const m = Math.max(...a);
  const ex = a.map((v) => Math.exp(v - m));
  const s = ex.reduce((x, y) => x + y, 0);
  return ex.map((v) => v / s);
}

export const MODELS: MlModel[] = [
  {
    // Adience age model (age_googlenet.onnx) — 8 age buckets, 224×224, BGR,
    // Caffe mean subtraction. Widely available; see public/models/README.md.
    id: "age_googlenet",
    testId: "perceived_youthfulness",
    url: "/models/age_googlenet.onnx",
    inputSize: 224,
    mean: [104, 117, 123],
    scale: 1,
    bgr: true,
    toResult: (out) => {
      const logits = Array.from(out.data as Float32Array);
      const probs = softmax(logits);
      const mids = [1, 5, 10, 17.5, 28.5, 40.5, 50.5, 70]; // Adience bucket centers
      const age = probs.reduce((s, p, i) => s + p * (mids[i] ?? 0), 0);
      const youth = Math.max(0, Math.min(100, 100 - (age - 16) * 1.6));
      return { value: youth, unit: "pct", score: Math.round(youth), note: `Est. age ~${Math.round(age)} (AI)` };
    },
  },
  // Next models plug in the same way, e.g.:
  // { id: "beauty_scut", testId: "first_impression", url: "/models/scut_fbp.onnx", ... }
];

import type { Landmarks } from "../../types";
import type { Results } from "../merge";
import { MODELS } from "./models";
import { loadModel, makeTensor } from "./session";

// Crop a square face region from the image using the landmark bounding box,
// padded, and return ImageData at the model's input size.
function cropFace(img: HTMLImageElement, lm: Landmarks, size: number): ImageData {
  let minX = 1, minY = 1, maxX = 0, maxY = 0;
  for (const p of lm) {
    minX = Math.min(minX, p.x); minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x); maxY = Math.max(maxY, p.y);
  }
  const W = img.naturalWidth, H = img.naturalHeight;
  const pad = 0.18;
  const x = Math.max(0, (minX - pad) * W);
  const y = Math.max(0, (minY - pad) * H);
  const w = Math.min(W - x, (maxX - minX + pad * 2) * W);
  const h = Math.min(H - y, (maxY - minY + pad * 2) * H);

  const canvas = document.createElement("canvas");
  canvas.width = size; canvas.height = size;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, x, y, w, h, 0, 0, size, size);
  return ctx.getImageData(0, 0, size, size);
}

// RGBA ImageData -> NCHW Float32 tensor data with mean subtraction.
function toTensorData(d: ImageData, size: number, mean: [number, number, number], scale: number, bgr: boolean): Float32Array {
  const n = size * size;
  const f = new Float32Array(3 * n);
  for (let i = 0; i < n; i++) {
    const r = d.data[i * 4], g = d.data[i * 4 + 1], b = d.data[i * 4 + 2];
    const ch = bgr ? [b, g, r] : [r, g, b];
    for (let c = 0; c < 3; c++) f[c * n + i] = (ch[c] - mean[c]) * scale;
  }
  return f;
}

// Run every installed model and collect results keyed by FaceLab test id.
// Models whose .onnx file isn't present are silently skipped.
export async function runMlModels(img: HTMLImageElement, lm: Landmarks): Promise<Results> {
  const results: Results = {};
  await Promise.all(
    MODELS.map(async (m) => {
      const session = await loadModel(m.url);
      if (!session) return;
      const data = toTensorData(cropFace(img, lm, m.inputSize), m.inputSize, m.mean, m.scale, m.bgr);
      const tensor = await makeTensor(data, [1, 3, m.inputSize, m.inputSize]);
      const feeds = { [session.inputNames[0]]: tensor };
      const out = await session.run(feeds);
      results[m.testId] = m.toResult(out[session.outputNames[0]]);
    })
  );
  return results;
}

// How many models actually loaded (for UI messaging).
export async function countInstalledModels(): Promise<number> {
  const loaded = await Promise.all(MODELS.map((m) => loadModel(m.url)));
  return loaded.filter(Boolean).length;
}

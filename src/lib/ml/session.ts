// Thin wrapper around onnxruntime-web. Dynamically imported so the ~3MB runtime
// only loads when the user actually runs the AI models, and caches one session
// per model URL. Returns null on failure (e.g. model file not installed) so the
// caller degrades gracefully instead of crashing.
import type { InferenceSession, Tensor } from "onnxruntime-web";

const cache = new Map<string, Promise<InferenceSession | null>>();
let ortPromise: Promise<typeof import("onnxruntime-web")> | null = null;

async function ort() {
  if (!ortPromise) {
    ortPromise = import("onnxruntime-web").then((mod) => {
      mod.env.wasm.wasmPaths = "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.19.2/dist/";
      return mod;
    });
  }
  return ortPromise;
}

export async function loadModel(url: string): Promise<InferenceSession | null> {
  if (!cache.has(url)) {
    cache.set(
      url,
      (async () => {
        try {
          const head = await fetch(url, { method: "HEAD" });
          if (!head.ok) return null; // model file not present
          const mod = await ort();
          return await mod.InferenceSession.create(url, { executionProviders: ["wasm"] });
        } catch {
          return null;
        }
      })()
    );
  }
  return cache.get(url)!;
}

export async function makeTensor(data: Float32Array, dims: number[]): Promise<Tensor> {
  const mod = await ort();
  return new mod.Tensor("float32", data, dims);
}

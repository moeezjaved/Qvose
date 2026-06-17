import {
  FaceLandmarker,
  FilesetResolver,
  type FaceLandmarkerResult,
} from "@mediapipe/tasks-vision";
import type { Landmarks } from "../types";

// Lazily-initialized singleton so we load the WASM + model once.
let landmarkerPromise: Promise<FaceLandmarker> | null = null;

async function getLandmarker(): Promise<FaceLandmarker> {
  if (!landmarkerPromise) {
    landmarkerPromise = (async () => {
      const fileset = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );
      return FaceLandmarker.createFromOptions(fileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
        numFaces: 1,
        // refineLandmarks adds iris points (indices 468-477) used by some metrics.
        outputFaceBlendshapes: false,
      });
    })();
  }
  return landmarkerPromise;
}

// Detect landmarks for a single image element. Returns null if no face found.
export async function detectFace(
  img: HTMLImageElement
): Promise<Landmarks | null> {
  const landmarker = await getLandmarker();
  const result: FaceLandmarkerResult = landmarker.detect(img);
  if (!result.faceLandmarks?.length) return null;
  return result.faceLandmarks[0] as Landmarks;
}

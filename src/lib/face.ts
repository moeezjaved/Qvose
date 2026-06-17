import type { Results } from "./merge";
import { imageToDataURL } from "./image";
import { apiUrl } from "./api";

// Result of the cloud face-attribute model (Face++). `gender`/`age` drive the
// dimorphism reading; `results` are scored tests merged into the report.
export interface FaceModel {
  gender: string | null;          // "Male" | "Female"
  genderConfidence: number;
  age: number | null;
  results: Results;
}

export async function analyzeFace(img: HTMLImageElement): Promise<FaceModel> {
  const res = await fetch(apiUrl("/api/face/analyze"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: imageToDataURL(img) }),
  });
  if (!res.ok) throw new Error(`Face API ${res.status}`);
  const j = await res.json();
  return { gender: j.gender ?? null, genderConfidence: j.genderConfidence ?? 0, age: j.age ?? null, results: j.results ?? {} };
}

import type { FullReport, CategoryResult } from "../types";
import { apiUrl } from "./api";

export interface SkinValue {
  value: number;
  unit?: "pct";
  score?: number;
  note?: string;
}
export type SkinResults = Record<string, SkinValue>;

function toDataURL(img: HTMLImageElement): string {
  const canvas = document.createElement("canvas");
  // Downscale large photos — the skin API doesn't need full resolution.
  const max = 1024;
  const scale = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
  canvas.width = Math.round(img.naturalWidth * scale);
  canvas.height = Math.round(img.naturalHeight * scale);
  canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.9);
}

// Sends the photo to our backend proxy (which holds the Haut.ai key).
export async function analyzeSkin(img: HTMLImageElement): Promise<SkinResults> {
  const res = await fetch(apiUrl("/api/skin/analyze"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ image: toDataURL(img) }),
  });
  if (!res.ok) throw new Error(`Skin API ${res.status}`);
  return (await res.json()).results as SkinResults;
}

// Merge skin results into the report's Skin category and recompute scores.
export function applySkin(report: FullReport, results: SkinResults): FullReport {
  const categories = report.categories.map((cat): CategoryResult => {
    if (cat.category !== "Skin") return cat;
    const outcomes = cat.outcomes.map((o) => {
      const r = results[o.test.id];
      if (!r) return o;
      return r.score !== undefined
        ? { test: o.test, status: "scored" as const, value: r.value, unit: r.unit, score: r.score, note: r.note }
        : { test: o.test, status: "measured" as const, value: r.value, note: r.note };
    });
    const scoredOnes = outcomes.filter((o) => o.status === "scored");
    const avg = scoredOnes.length
      ? Math.round(scoredOnes.reduce((s, o) => s + (o.score ?? 0), 0) / scoredOnes.length)
      : null;
    return { ...cat, outcomes, scored: scoredOnes.length, avgScore: avg };
  });

  const scoredTests = categories.reduce((s, c) => s + c.scored, 0);
  const avgs = categories.filter((c) => c.avgScore !== null).map((c) => c.avgScore!);
  const overall = avgs.length ? Math.round(avgs.reduce((a, b) => a + b, 0) / avgs.length) : null;
  return { ...report, categories, scoredTests, overall };
}

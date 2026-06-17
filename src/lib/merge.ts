import type { FullReport, CategoryResult, TestOutcome } from "../types";

export interface ResultValue {
  value: number;
  unit?: "pct";
  score?: number;
  note?: string;
}
export type Results = Record<string, ResultValue>;

// Patch any test outcomes (across all categories) with new results from an
// external source — a cloud API, an ML model — then recompute scores. Shared
// by the skin (Haut.ai) and ML (ONNX) layers.
export function applyResults(report: FullReport, results: Results): FullReport {
  const categories = report.categories.map((cat): CategoryResult => {
    let changed = false;
    const outcomes = cat.outcomes.map((o): TestOutcome => {
      const r = results[o.test.id];
      if (!r) return o;
      changed = true;
      return r.score !== undefined
        ? { test: o.test, status: "scored", value: r.value, unit: r.unit, score: r.score, note: r.note }
        : { test: o.test, status: "measured", value: r.value, note: r.note };
    });
    if (!changed) return cat;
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

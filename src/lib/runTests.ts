import type { Landmarks, FullReport, CategoryResult, TestOutcome } from "../types";
import { CATEGORIES } from "../data/tests";
import { COMPUTE, makeCtx } from "./compute";
import { PROFILE_COMPUTE } from "./computeProfile";

// Score a measured value against an ideal [lo, hi] range.
// Inside the range => 100; outside falls off relative to the range width.
function scoreValue(value: number, ideal: [number, number]): number {
  const [lo, hi] = ideal;
  if (value >= lo && value <= hi) return 100;
  const width = hi - lo || 1;
  const dev = value < lo ? lo - value : value - hi;
  return Math.max(0, Math.round(100 - (dev / width) * 100));
}

// Pull pixel data once so skin-cv tests can sample color.
function getImageData(img: HTMLImageElement): ImageData | undefined {
  try {
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return undefined;
    ctx.drawImage(img, 0, 0);
    return ctx.getImageData(0, 0, canvas.width, canvas.height);
  } catch {
    return undefined; // tainted canvas etc.
  }
}

const METHOD_NOTE: Record<string, string> = {
  "geometry-profile": "Needs a side-profile photo",
  model: "Needs the perception model (coming soon)",
  "skin-cv": "Needs skin analysis (coming soon)",
  manual: "Best reviewed manually",
};

export function runAllTests(
  lm: Landmarks,
  img: HTMLImageElement,
  profileLm?: Landmarks | null,
  profileImg?: HTMLImageElement | null
): FullReport {
  const ctx = makeCtx(lm, img.naturalWidth, img.naturalHeight, getImageData(img));
  const profileCtx =
    profileLm && profileImg ? makeCtx(profileLm, profileImg.naturalWidth, profileImg.naturalHeight) : null;

  let totalTests = 0;
  let scoredTests = 0;
  const categories: CategoryResult[] = [];

  for (const cat of CATEGORIES) {
    const outcomes: TestOutcome[] = [];
    let scoreSum = 0;
    let scoredInCat = 0;

    for (const test of cat.tests) {
      totalTests++;
      // Prefer a profile-accurate measurement when a side photo is available.
      const profileFn = profileCtx ? PROFILE_COMPUTE[test.id] : undefined;
      const fn = profileFn ?? COMPUTE[test.id];
      const useCtx = profileFn ? profileCtx! : ctx;
      if (!fn) {
        outcomes.push({ test, status: "unavailable", note: METHOD_NOTE[test.method] });
        continue;
      }
      try {
        const r = fn(useCtx);
        if (r.ideal) {
          const score = scoreValue(r.value, r.ideal);
          outcomes.push({ test, status: "scored", value: r.value, unit: r.unit, score, note: r.note });
          scoreSum += score;
          scoredInCat++;
          scoredTests++;
        } else {
          // measured but not scored (e.g. classification, undertone)
          outcomes.push({ test, status: "measured", value: r.value, unit: r.unit, note: r.note });
        }
      } catch {
        outcomes.push({ test, status: "unavailable", note: "Could not compute from this photo" });
      }
    }

    categories.push({
      category: cat.name,
      total: cat.tests.length,
      scored: scoredInCat,
      avgScore: scoredInCat ? Math.round(scoreSum / scoredInCat) : null,
      outcomes,
    });
  }

  const overallVals = categories.filter((c) => c.avgScore !== null).map((c) => c.avgScore!);
  const overall = overallVals.length
    ? Math.round(overallVals.reduce((a, b) => a + b, 0) / overallVals.length)
    : null;

  return { overall, totalTests, scoredTests, categories };
}

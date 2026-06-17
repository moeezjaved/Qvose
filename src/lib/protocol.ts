import type { FullReport } from "../types";
import { ADVICE } from "../data/recommendations";

export interface CategoryPotential {
  category: string;
  current: number;       // 0..100 (avg of measured tests, or 50 if none)
  potential: number;     // projected non-surgical ceiling
  hasData: boolean;
}

export interface ProtocolRec {
  category: string;
  summary: string;
  tips: string[];
  gap: number;
}

export interface ProtocolData {
  currentOverall: number;
  potentialOverall: number;
  potentialPct: number;  // current as % of potential — Qoves's "X% of your potential"
  categories: CategoryPotential[];
  recommendations: ProtocolRec[];
}

// Derive the "protocol": where you are now vs. your realistic non-surgical
// ceiling per feature, plus prioritized recommendations for the biggest gaps.
export function buildProtocol(report: FullReport): ProtocolData {
  const categories: CategoryPotential[] = report.categories
    .filter((c) => c.category !== "General Analysis")
    .map((c) => {
      const hasData = c.avgScore !== null;
      const current = c.avgScore ?? 50;
      const ceiling = ADVICE[c.category]?.ceiling ?? 10;
      const potential = Math.min(100, current + Math.round((ceiling * (100 - current)) / 100));
      return { category: c.category, current, potential, hasData };
    });

  const withData = categories.filter((c) => c.hasData);
  const currentOverall = withData.length
    ? Math.round(withData.reduce((s, c) => s + c.current, 0) / withData.length)
    : 50;
  const potentialOverall = withData.length
    ? Math.round(withData.reduce((s, c) => s + c.potential, 0) / withData.length)
    : 50;
  const potentialPct = potentialOverall ? Math.round((currentOverall / potentialOverall) * 100) : 0;

  const recommendations: ProtocolRec[] = withData
    .map((c) => ({ ...c, gap: c.potential - c.current }))
    .filter((c) => c.gap > 1 && ADVICE[c.category])
    .sort((a, b) => b.gap - a.gap)
    .map((c) => ({ category: c.category, summary: ADVICE[c.category].summary, tips: ADVICE[c.category].tips, gap: c.gap }));

  return { currentOverall, potentialOverall, potentialPct, categories, recommendations };
}

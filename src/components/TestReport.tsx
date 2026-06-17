import { useState } from "react";
import type { FullReport, CategoryResult, TestOutcome } from "../types";

function barColor(score: number) {
  if (score >= 80) return "var(--good)";
  if (score >= 60) return "var(--warn)";
  return "var(--bad)";
}

function unitSymbol(u?: string) {
  return u === "deg" ? "°" : u === "pct" ? "%" : "";
}

function methodBadge(method: string): string {
  switch (method) {
    case "geometry-profile": return "Profile photo";
    case "model": return "AI model";
    case "skin-cv": return "Skin scan";
    case "manual": return "Manual";
    default: return "";
  }
}

function Row({ o }: { o: TestOutcome }) {
  if (o.status === "scored" && o.score !== undefined) {
    return (
      <div className="metric">
        <div className="metric-top">
          <span className="metric-label">{o.test.name}</span>
          <span className="metric-val">
            {o.value!.toFixed(o.unit === "ratio" ? 2 : 1)}{unitSymbol(o.unit)} · {o.score}/100
          </span>
        </div>
        <div className="bar"><i style={{ width: `${o.score}%`, background: barColor(o.score) }} /></div>
        {o.note && <div className="metric-note">{o.note}</div>}
      </div>
    );
  }
  if (o.status === "measured") {
    return (
      <div className="metric">
        <div className="metric-top">
          <span className="metric-label">{o.test.name}</span>
          <span className="metric-val">
            {o.note ?? `${o.value?.toFixed(2)}${unitSymbol(o.unit)}`}
          </span>
        </div>
      </div>
    );
  }
  // unavailable
  return (
    <div className="metric metric-locked">
      <div className="metric-top">
        <span className="metric-label">{o.test.name}</span>
        <span className="badge">{methodBadge(o.test.method)}</span>
      </div>
      <div className="metric-note">{o.note}</div>
    </div>
  );
}

function Category({ cat, open, onToggle }: { cat: CategoryResult; open: boolean; onToggle: () => void }) {
  return (
    <div className="cat">
      <button className="cat-head" onClick={onToggle}>
        <div>
          <span className="cat-name">{cat.category}</span>
          <span className="cat-count">{cat.scored}/{cat.total} measured</span>
        </div>
        <div className="cat-right">
          {cat.avgScore !== null && (
            <span className="cat-score" style={{ color: barColor(cat.avgScore) }}>{cat.avgScore}</span>
          )}
          <span className="chevron">{open ? "−" : "+"}</span>
        </div>
      </button>
      {open && <div className="cat-body">{cat.outcomes.map((o) => <Row key={o.test.id} o={o} />)}</div>}
    </div>
  );
}

export function TestReport({
  report,
  filter,
  showHero = true,
}: {
  report: FullReport;
  filter?: string[];      // only render these categories
  showHero?: boolean;
}) {
  const cats = filter ? report.categories.filter((c) => filter.includes(c.category)) : report.categories;
  const [open, setOpen] = useState<string | null>(cats[0]?.category ?? null);
  return (
    <div>
      {showHero && (
        <div className="score-hero">
          <div className="eyebrow">Overall harmony</div>
          <div className="score-num">{report.overall ?? "—"}<small>/100</small></div>
          <div className="muted" style={{ fontSize: 13 }}>
            {report.scoredTests} of {report.totalTests} tests measured
          </div>
        </div>
      )}
      {cats.map((cat) => (
        <Category
          key={cat.category}
          cat={cat}
          open={open === cat.category}
          onToggle={() => setOpen(open === cat.category ? null : cat.category)}
        />
      ))}
    </div>
  );
}

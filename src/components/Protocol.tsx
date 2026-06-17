import type { FullReport } from "../types";
import { buildProtocol } from "../lib/protocol";

function color(score: number) {
  if (score >= 80) return "var(--good)";
  if (score >= 60) return "var(--warn)";
  return "var(--bad)";
}

export function Protocol({ report, frontImage }: { report: FullReport; frontImage: HTMLImageElement | null }) {
  const p = buildProtocol(report);

  return (
    <div>
      {/* Headline: where you are vs your potential */}
      <div className="protocol-hero">
        <div className="eyebrow">Your protocol</div>
        <div className="score-num" style={{ color: color(p.potentialPct) }}>
          {p.potentialPct}<small>% of your potential</small>
        </div>
        <p className="muted" style={{ maxWidth: 520, margin: "8px auto 0", fontSize: 14 }}>
          You're currently at <strong>{p.currentOverall}/100</strong>. Following the non-surgical
          protocol below projects you toward <strong>{p.potentialOverall}/100</strong>.
        </p>
      </div>

      {/* Before / After */}
      <div className="ba-grid">
        <figure className="ba">
          {frontImage ? <img src={frontImage.src} alt="before" /> : <div className="ba-empty" />}
          <figcaption>Before — today</figcaption>
        </figure>
        <figure className="ba">
          <div className="ba-empty ba-after">
            <span>AI visualization</span>
            <small>generative module — not yet enabled</small>
          </div>
          <figcaption>After — your potential</figcaption>
        </figure>
      </div>

      {/* Current vs potential per feature */}
      <h3 style={{ margin: "8px 0 14px" }}>Current vs. projected potential</h3>
      {p.categories.map((c) => (
        <div className="pot" key={c.category}>
          <div className="metric-top">
            <span className="metric-label">{c.category}</span>
            <span className="metric-val">
              {c.hasData ? `${c.current} → ${c.potential}` : "no data yet"}
            </span>
          </div>
          <div className="bar pot-bar">
            <i className="pot-current" style={{ width: `${c.current}%`, background: color(c.current) }} />
            <i className="pot-potential" style={{ left: `${c.current}%`, width: `${Math.max(0, c.potential - c.current)}%` }} />
          </div>
        </div>
      ))}

      {/* Recommendations */}
      <h3 style={{ margin: "28px 0 14px" }}>Your improvement plan</h3>
      {p.recommendations.length === 0 && <p className="muted">No major gaps — you're near your potential.</p>}
      {p.recommendations.map((r) => (
        <div className="rec" key={r.category}>
          <h4>{r.category} <span className="muted" style={{ fontWeight: 400 }}>· +{r.gap} potential</span></h4>
          <p>{r.summary}</p>
          <ul className="rec-tips">
            {r.tips.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      ))}

      <p className="disclaimer" style={{ textAlign: "left", margin: "24px 0 0" }}>
        Projections are non-surgical estimates based on how much each feature can typically change
        without procedures. For entertainment & self-improvement only — not medical advice.
      </p>
    </div>
  );
}

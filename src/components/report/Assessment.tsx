import { useMemo, useState } from "react";
import type { FullReport, Landmarks, TestOutcome } from "../../types";
import { IDX } from "../../data/landmark-indices";
import { makeCtx } from "../../lib/compute";
import { dist } from "../../lib/geometry";
import { Range } from "./Range";
import { FaceLines } from "./FaceLines";
import { SymmetryOverlay } from "./SymmetryOverlay";

function find(report: FullReport, id: string): TestOutcome | undefined {
  for (const c of report.categories) for (const o of c.outcomes) if (o.test.id === id) return o;
  return undefined;
}
function band(score: number, hi = "High", mid = "Moderate", lo = "Low") {
  return score >= 80 ? hi : score >= 60 ? mid : lo;
}

// Shared two-column layout: visual on the left, scored panel on the right.
function AssessLayout({ visual, children }: { visual: React.ReactNode; children: React.ReactNode }) {
  return <div className="q-overview">{visual}<div className="q-panel">{children}</div></div>;
}

export function Averageness({ report, landmarks }: { report: FullReport; landmarks: Landmarks }) {
  const o = find(report, "facial_averageness");
  const score = o?.score ?? Math.round(o?.value ?? 0);
  return (
    <div className="q-section">
      <h1 className="q-display">An overview of your <em>averageness</em></h1>
      <p className="q-lead">How closely your features match the statistical norm for your demographic. More average faces are often rated more attractive.</p>
      <AssessLayout visual={<FaceLines landmarks={landmarks} />}>
        <div className="q-panel-label">Averageness</div>
        <div className="q-bignum">{score}<small>/100</small></div>
        <div className="q-panel-label">{band(score, "Highly typical", "Quite typical", "Distinctive")}</div>
        <div className="q-panel-label" style={{ marginTop: 22 }}>Explanation</div>
        <p className="q-fine">{score >= 70
          ? "Your face sits close to the average outline — the gold line (you) tracks the dashed template closely, which reads as familiar and harmonious."
          : "Your contour deviates from the average template in places, giving you a more distinctive, less typical outline."}</p>
      </AssessLayout>
    </div>
  );
}

export function Proportions({ report, landmarks, image }: { report: FullReport; landmarks: Landmarks; image: HTMLImageElement }) {
  const o = find(report, "facial_proportions");
  const score = o?.score ?? Math.round(o?.value ?? 0);
  const c = useMemo(() => makeCtx(landmarks, image.naturalWidth, image.naturalHeight), [landmarks, image]);

  const t1 = dist(c.px(IDX.hairlineApprox), c.px(IDX.browCenter));
  const t2 = dist(c.px(IDX.browCenter), c.px(IDX.subnasale));
  const t3 = dist(c.px(IDX.subnasale), c.px(IDX.chinBottom));
  const tot = t1 + t2 + t3 || 1;
  const f = (v: number) => (v / tot).toFixed(2);
  const thirds = [
    { tag: "C", name: "Lower third", val: t3 },
    { tag: "B", name: "Middle third", val: t2 },
    { tag: "A", name: "Upper third", val: t1 },
  ];

  // per-feature alignment ratios (each normalised so ideal = 1.00)
  const icd = dist(c.px(IDX.leftEyeInner), c.px(IDX.rightEyeInner));
  const eyeW = dist(c.px(IDX.leftEyeInner), c.px(IDX.leftEyeOuter));
  const alar = dist(c.px(IDX.noseLeft), c.px(IDX.noseRight));
  const mouthW = dist(c.px(IDX.mouthLeft), c.px(IDX.mouthRight));
  const features = [
    { key: "Nose", title: "Orbito-nasal ratio", your: alar / icd, ideal: 1, note: "Generally, the outer edges of the nostrils are expected to align with the inner corners of the eyes." },
    { key: "Eye", title: "Orbital proportion", your: icd / eyeW, ideal: 1, note: "The space between your eyes is ideally about one eye-width — a 1:1 relationship." },
    { key: "Mouth", title: "Naso-oral proportion", your: mouthW / (alar * 1.5), ideal: 1, note: "Mouth width is classically about 1.5× the nose width." },
  ];
  const [sel, setSel] = useState(0);
  const fcur = features[sel];

  return (
    <div className="q-section">
      <h1 className="q-display">An overview of your <em>proportions</em></h1>
      <p className="q-lead">How the size of each feature relates to the rest of the face — a key driver of how harmonious a face looks.</p>

      <AssessLayout visual={<div className="q-photo"><img src={image.src} alt="you" /></div>}>
        <div className="q-panel-label" style={{ textAlign: "center" }}>Proportionality</div>
        <div className="q-bignum center">{score}<small>/100</small></div>
        <div className="q-panel-label" style={{ textAlign: "center" }}>{band(score)}</div>
        <div className="q-panel-label" style={{ marginTop: 20 }}>Facial thirds</div>
        <div className="q-thirds-bar">
          {thirds.map((t) => (
            <div className="q-third-seg" key={t.tag}>
              <div className="q-third-label">{t.name} [{t.tag}]</div>
              <div className="q-third-val">{f(t.val)}</div>
            </div>
          ))}
        </div>
        <div className="q-panel-label" style={{ marginTop: 18 }}>Explanation</div>
        <p className="q-fine">Your {t1 < t2 ? "shorter forehead" : "taller forehead"} with a {t2 >= t1 && t2 >= t3 ? "taller midface" : "balanced midface"} gives your features a vertical emphasis while keeping the chin region structurally supportive.</p>
      </AssessLayout>

      <h3 className="q-h3" style={{ marginTop: 40 }}>Your proportions <em>per feature</em></h3>
      <p className="q-fine">We compared your facial proportionality with reference ratios for your demographic.</p>
      <div className="q-ratio-cards">
        {features.map((ft, i) => (
          <button key={ft.key} className={`q-ratio-card ${i === sel ? "on" : ""}`} onClick={() => setSel(i)}>
            <div className="q-panel-label">{ft.title}</div>
            <div className="q-ratio-key">{ft.key}</div>
          </button>
        ))}
      </div>

      <div className="q-ratio-detail">
        <div className="q-panel-label">{fcur.title}</div>
        <p className="q-fine" style={{ margin: "6px 0 18px" }}>{fcur.note}</p>
        <div className="q-ratio-bars">
          <div className="q-ratio-col">
            <div className="q-ratio-pair">
              <i style={{ height: `${Math.min(140, fcur.your * 90)}px` }} />
              <i style={{ height: "90px" }} />
            </div>
            <div className="q-panel-label">Your proportion</div>
            <div className="q-mono">{fcur.your.toFixed(2)} : 1.00</div>
          </div>
          <div className="q-ratio-col">
            <div className="q-ratio-pair ideal">
              <i style={{ height: "90px" }} />
              <i style={{ height: "90px" }} />
            </div>
            <div className="q-panel-label">Ideal proportion</div>
            <div className="q-mono">1.00 : 1.00</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function Symmetry({ report, landmarks, image }: { report: FullReport; landmarks: Landmarks; image: HTMLImageElement }) {
  const o = find(report, "facial_symmetry");
  const score = o?.score ?? Math.round(o?.value ?? 0);
  return (
    <div className="q-section">
      <h1 className="q-display">Your facial <em>symmetry</em></h1>
      <p className="q-lead">We assessed your facial symmetry as a whole, accounting for natural deviations and facial pose.</p>
      <AssessLayout visual={<SymmetryOverlay image={image} landmarks={landmarks} />}>
        <div className="q-panel-label" style={{ textAlign: "center" }}>Symmetry</div>
        <div className="q-bignum center">{score}<small>/100</small></div>
        <div className="q-panel-label" style={{ textAlign: "center" }}>{band(score, "High", "Moderate", "Low")}</div>
        <div className="q-panel-label" style={{ marginTop: 20 }}>Symmetry range</div>
        <div className="q-panel-value">{score >= 85 ? "Highly Symmetric" : score >= 65 ? "Fairly Symmetric" : "Asymmetric"}</div>
        <Range value={score} left="Asymmetric" right="Symmetric" />
        <div className="q-panel-label" style={{ marginTop: 18 }}>Explanation</div>
        <p className="q-fine">A symmetry score of {score} indicates {score >= 85 ? "highly balanced left-right proportions, with only minimal asymmetries" : "some visible left-right differences"} across key features such as the eyes, nose, lips, and jawline.</p>
      </AssessLayout>
    </div>
  );
}

export function FaceShape({ report }: { report: FullReport }) {
  const o = find(report, "face_shape");
  const shape = o?.note ?? "—";
  return (
    <div className="q-section">
      <h1 className="q-display">Your <em>face shape</em></h1>
      <p className="q-lead">The overall outline of your face. Knowing it helps you pick flattering hairstyles and framing.</p>
      <div className="q-shape-badge">{shape}</div>
      <p className="q-fine" style={{ marginTop: 16 }}>Width-to-height ratio: <span className="q-mono">{o?.value?.toFixed(2) ?? "—"}</span>. Use this to search styles suited to a {shape.toLowerCase()} face.</p>
    </div>
  );
}

import { useMemo } from "react";
import type { Landmarks } from "../../types";
import type { Answers } from "../Onboarding";
import type { FaceModel } from "../../lib/face";
import { buildDimorphism } from "../../lib/dimorphism";
import { cropFeature } from "../../lib/crop";

// Slider: 0 = Hyper Feminine (left), 100 = Hyper Masculine (right).
function DimSlider({ masc }: { masc: number }) {
  return (
    <div className="q-slider">
      <div className="q-slider-track">
        <div className="q-slider-dot" style={{ left: `${masc}%` }} />
      </div>
      <div className="q-slider-labels">
        <span>Hyper Feminine</span>
        <span>Hyper Masculine</span>
      </div>
    </div>
  );
}

export function Dimorphism({
  image,
  landmarks,
  answers,
  faceModel,
}: {
  image: HTMLImageElement;
  landmarks: Landmarks;
  answers: Answers | null;
  faceModel: FaceModel | null;
}) {
  // Prefer the model's gender read over the self-reported one.
  const modelGender = faceModel?.gender ? faceModel.gender.toLowerCase() : null;
  const priorOverride = useMemo(() => {
    if (!faceModel?.gender) return undefined;
    const conf = faceModel.genderConfidence || 85;
    return faceModel.gender === "Male" ? 50 + conf * 0.42 : 50 - conf * 0.42;
  }, [faceModel]);

  const dim = useMemo(
    () => buildDimorphism(landmarks, image.naturalWidth, image.naturalHeight, modelGender ?? answers?.gender, priorOverride),
    [landmarks, image, answers, modelGender, priorOverride]
  );
  const crops = useMemo(
    () => dim.features.map((f) => cropFeature(image, landmarks, f.cropIndices, f.padX, f.padY)),
    [dim, image, landmarks]
  );

  // Title axis follows the (model or self-reported) gender; goal as fallback.
  const g = modelGender ?? answers?.gender;
  const axisWord = g === "male" ? "masculinity" : g === "female" ? "femininity"
    : answers?.goal === "masculine" ? "masculinity" : answers?.goal === "balanced" ? "dimorphism" : "femininity";

  return (
    <div className="q-section">
      <h1 className="q-display">
        An overview of your <em>facial {axisWord}</em>
      </h1>
      <p className="q-lead">
        We're exploring how each of your facial features leans more masculine or feminine.
      </p>

      {/* Overview: photo + range panel */}
      <div className="q-overview">
        <div className="q-photo">
          <img src={image.src} alt="you" />
        </div>
        <div className="q-panel">
          <div className="q-panel-label">Dimorphism range</div>
          <div className="q-panel-value">
            {dim.overallLabel}
            {faceModel?.gender && <span className="q-verified">✓ model-verified</span>}
          </div>
          <DimSlider masc={dim.overallMasc} />
          <div className="q-panel-label" style={{ marginTop: 22 }}>Explanation</div>
          <p className="q-fine">
            Your structure and soft tissue read {dim.overallLabel.toLowerCase()} overall, with no single
            feature extremely exaggerated. The reading blends each feature below into one balance.
          </p>
        </div>
      </div>

      {/* Per-feature dimorphism */}
      <h3 className="q-h3" style={{ marginTop: 40 }}>Your dimorphism <em>per feature</em></h3>
      <p className="q-fine">These measurements highlight the differences between your masculine and feminine features.</p>

      <div className="q-feat-grid">
        {dim.features.map((f, i) => (
          <div className="q-feat" key={f.feature}>
            <div className="q-feat-head">
              <span className="q-feat-name">{f.feature}</span>
              <span className={`q-tag q-tag-${f.label.toLowerCase()}`}>{f.label}</span>
            </div>
            <div className="q-feat-img"><img src={crops[i]} alt={f.feature} /></div>
            <DimSlider masc={f.masc} />
            <div className="q-panel-label" style={{ marginTop: 14 }}>Explanation</div>
            <p className="q-fine">{f.explanation}</p>
          </div>
        ))}
      </div>

      {/* ±10% morphs */}
      <h3 className="q-h3" style={{ marginTop: 40 }}>Small changes to your <em>{axisWord}</em></h3>
      <p className="q-fine">These visualizations illustrate how shifting your dimorphism would influence your overall look.</p>
      <div className="q-morphs">
        {[
          { label: "More Feminine", pct: "10%", side: true },
          { label: "You Currently", pct: "0%", side: false },
          { label: "More Masculine", pct: "10%", side: true },
        ].map((m) => (
          <figure className="q-morph" key={m.label}>
            <div className={`q-morph-img ${m.side ? "q-morph-pending" : ""}`}>
              <img src={image.src} alt={m.label} />
              {m.side && <span className="q-morph-badge">AI morph pending</span>}
            </div>
            <figcaption>{m.pct} · {m.label}</figcaption>
          </figure>
        ))}
      </div>
      <p className="q-fine" style={{ marginTop: 10 }}>
        The ±10% morphs need the generative face module (a GPU/image-API step). For now the centre
        tile is your real photo; the side tiles are placeholders.
      </p>
    </div>
  );
}

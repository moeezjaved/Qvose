import { useState } from "react";
import { loadImageFromFile } from "../lib/image";

export interface Answers {
  age: string;
  gender: "female" | "male" | "other" | "";
  goal: "feminine" | "masculine" | "balanced" | "";
}

export interface OnboardingResult {
  answers: Answers;
  front: HTMLImageElement;
  profile: HTMLImageElement | null;
}

export function Onboarding({ onComplete, onCancel }: { onComplete: (r: OnboardingResult) => void; onCancel: () => void }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({ age: "", gender: "", goal: "" });
  const [front, setFront] = useState<HTMLImageElement | null>(null);
  const [profile, setProfile] = useState<HTMLImageElement | null>(null);

  async function pick(setter: (i: HTMLImageElement) => void, e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    if (f) setter(await loadImageFromFile(f));
  }

  const canStep0 = answers.age && answers.gender && answers.goal;

  return (
    <section className="block">
      <div className="container" style={{ maxWidth: 720 }}>
        <button className="link-btn" onClick={onCancel}>← Back to home</button>

        <div className="steps-bar">
          {["About you", "Your photos", "Checkout"].map((s, i) => (
            <div key={s} className={`step-pill ${i === step ? "active" : i < step ? "done" : ""}`}>
              <span>{i + 1}</span> {s}
            </div>
          ))}
        </div>

        {step === 0 && (
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ marginBottom: 6 }}>Tell us about you</h2>
            <p className="muted" style={{ marginTop: 0 }}>This personalizes your assessment and protocol.</p>

            <label className="field">Age
              <input type="number" min={13} max={99} value={answers.age}
                onChange={(e) => setAnswers({ ...answers, age: e.target.value })} placeholder="e.g. 28" />
            </label>

            <div className="field">Gender
              <div className="choices">
                {(["female", "male", "other"] as const).map((g) => (
                  <button key={g} className={`choice ${answers.gender === g ? "on" : ""}`}
                    onClick={() => setAnswers({ ...answers, gender: g })}>{g}</button>
                ))}
              </div>
            </div>

            <div className="field">Are you aiming to look more…
              <div className="choices">
                {(["feminine", "balanced", "masculine"] as const).map((g) => (
                  <button key={g} className={`choice ${answers.goal === g ? "on" : ""}`}
                    onClick={() => setAnswers({ ...answers, goal: g })}>{g}</button>
                ))}
              </div>
            </div>

            <button className="btn btn-primary" disabled={!canStep0} onClick={() => setStep(1)}
              style={{ marginTop: 18 }}>Continue</button>
          </div>
        )}

        {step === 1 && (
          <div className="card" style={{ padding: 28 }}>
            <h2 style={{ marginBottom: 6 }}>Upload your photos</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Front photo is required. Add a side profile to unlock the angle tests.
              Everything is analyzed on your device.
            </p>

            <div className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: 16 }}>
              <label className="dropzone" style={{ padding: 22 }}>
                <input type="file" accept="image/*" onChange={(e) => pick(setFront, e)} />
                {front ? <img className="thumb" src={front.src} alt="front" /> : <div style={{ fontWeight: 600 }}>Front photo *</div>}
                <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>neutral expression</div>
              </label>
              <label className="dropzone" style={{ padding: 22 }}>
                <input type="file" accept="image/*" onChange={(e) => pick(setProfile, e)} />
                {profile ? <img className="thumb" src={profile.src} alt="profile" /> : <div style={{ fontWeight: 600 }}>Side profile</div>}
                <div className="muted" style={{ fontSize: 12, marginTop: 6 }}>90° side view (optional)</div>
              </label>
            </div>

            <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
              <button className="btn btn-ghost" onClick={() => setStep(0)}>Back</button>
              <button className="btn btn-primary" disabled={!front} onClick={() => setStep(2)}>Continue</button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="card price-card" style={{ padding: 28 }}>
            <div className="eyebrow">Full assessment + protocol</div>
            <div className="price">$0<small> / report</small></div>
            <ul className="price-list">
              <li>169-test facial analysis</li>
              <li>Facial assessment, every feature, and your protocol</li>
              <li>Current vs. projected potential</li>
              <li>Private — geometry runs on your device</li>
            </ul>
            <button className="btn btn-primary" style={{ width: "100%" }}
              onClick={() => front && onComplete({ answers, front, profile })}>
              Start my plan & generate report
            </button>
            <p className="muted" style={{ fontSize: 11, marginTop: 12 }}>
              (Demo checkout — no payment taken. Swap in Stripe here for production.)
            </p>
            <button className="btn btn-ghost" style={{ marginTop: 10 }} onClick={() => setStep(1)}>Back</button>
          </div>
        )}
      </div>
    </section>
  );
}

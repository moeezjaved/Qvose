import { useState } from "react";
import { detectFace } from "./lib/landmarks";
import { runAllTests } from "./lib/runTests";
import { analyzeSkin } from "./lib/skin";
import { analyzeFace, type FaceModel } from "./lib/face";
import { applyResults } from "./lib/merge";
import { runMlModels } from "./lib/ml/runMl";
import { supabase } from "./lib/supabase";
import { saveReport } from "./lib/db";
import { Onboarding, type OnboardingResult, type Answers } from "./components/Onboarding";
import { ReportShell } from "./components/report/ReportShell";
import { ALL_TESTS } from "./data/tests";
import type { FullReport, Landmarks } from "./types";
import "./styles.css";

type Screen = "home" | "plan" | "report";

const STEPS = [
  { t: "Start your plan", d: "Answer a few questions about your age, gender, and goals, then upload your photos." },
  { t: "AI maps your face", d: "468 facial landmarks are detected on-device and 169 tests are computed across every feature." },
  { t: "Get your report & protocol", d: "A full facial assessment, every feature scored, and a non-surgical protocol toward your potential." },
];

const FEATURES = [
  { t: "Facial assessment", d: "Dimorphism, averageness, proportions, symmetry, and face shape — the Qoves-style overview." },
  { t: "Every feature scored", d: "Eyebrows, eyes, nose, lips, cheeks, jaw, chin, smile, neck, ears, and skin — 169 tests." },
  { t: "Your protocol", d: "Current vs. projected potential per feature, with concrete non-surgical recommendations." },
  { t: "Profile angles", d: "Add a side photo to unlock nasofrontal, nasolabial, and projection measurements." },
  { t: "Clinical skin scan", d: "Optional cloud skin analysis (acne, pores, wrinkles, pigmentation) via Haut.ai." },
  { t: "Privacy-first", d: "All geometry runs in your browser. Only the optional skin scan ever leaves your device." },
];

export function App() {
  const [screen, setScreen] = useState<Screen>("home");
  const [status, setStatus] = useState<string | null>(null);

  const [answers, setAnswers] = useState<Answers | null>(null);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [landmarks, setLandmarks] = useState<Landmarks | null>(null);
  const [profileImg, setProfileImg] = useState<HTMLImageElement | null>(null);
  const [report, setReport] = useState<FullReport | null>(null);
  const [skinState, setSkinState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [mlState, setMlState] = useState<"idle" | "running" | "done" | "none" | "error">("idle");
  const [faceState, setFaceState] = useState<"idle" | "running" | "done" | "error">("idle");
  const [faceModel, setFaceModel] = useState<FaceModel | null>(null);
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "error">("idle");

  async function onComplete(r: OnboardingResult) {
    setAnswers(r.answers);
    setImage(r.front);
    const lms = await detectFace(r.front);
    if (!lms) {
      alert("No face detected in the front photo — please use a clearer, front-facing image.");
      return;
    }
    setLandmarks(lms);

    let pLm: Landmarks | null = null;
    if (r.profile) {
      pLm = await detectFace(r.profile);
      setProfileImg(r.profile);
    }
    setReport(runAllTests(lms, r.front, pLm, r.profile));
    setScreen("report");
  }

  async function onAddProfile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !landmarks || !image) return;
    setStatus("Analyzing side profile…");
    const { loadImageFromFile } = await import("./lib/image");
    const img = await loadImageFromFile(file);
    const lms = await detectFace(img);
    if (!lms) { setStatus(null); alert("Couldn't read the profile — use a clear 90° side view."); return; }
    setProfileImg(img);
    setReport(runAllTests(landmarks, image, lms, img));
    setStatus(null);
  }

  async function onRunSkin() {
    if (!image || !report) return;
    setSkinState("running");
    try {
      setReport(applyResults(report, await analyzeSkin(image)));
      setSkinState("done");
    } catch { setSkinState("error"); }
  }

  async function onRunMl() {
    if (!image || !landmarks || !report) return;
    setMlState("running");
    try {
      const results = await runMlModels(image, landmarks);
      if (Object.keys(results).length === 0) { setMlState("none"); return; }
      setReport(applyResults(report, results));
      setMlState("done");
    } catch { setMlState("error"); }
  }

  async function onRunFace() {
    if (!image || !report) return;
    setFaceState("running");
    try {
      const fm = await analyzeFace(image);
      setFaceModel(fm);
      setReport(applyResults(report, fm.results));
      setFaceState("done");
    } catch { setFaceState("error"); }
  }

  async function onSaveReport() {
    if (!supabase || !report || !image) return;
    setSaveState("saving");
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) { setSaveState("error"); return; }
      await saveReport(data.user.id, answers, report, image, Date.now());
      setSaveState("saved");
    } catch { setSaveState("error"); }
  }

  function reset() {
    setScreen("home");
    setAnswers(null); setImage(null); setLandmarks(null);
    setProfileImg(null); setReport(null);
    setSkinState("idle"); setMlState("idle"); setStatus(null);
    setFaceState("idle"); setFaceModel(null); setSaveState("idle");
  }

  if (screen === "plan") {
    return <Onboarding onComplete={onComplete} onCancel={() => setScreen("home")} />;
  }

  if (screen === "report" && report && image && landmarks) {
    return (
      <ReportShell
        report={report}
        frontImage={image}
        frontLm={landmarks}
        answers={answers}
        faceModel={faceModel}
        profileImage={profileImg}
        onAddProfile={onAddProfile}
        status={status}
        skinState={skinState}
        onRunSkin={onRunSkin}
        mlState={mlState}
        onRunMl={onRunMl}
        faceState={faceState}
        onRunFace={onRunFace}
        saveState={saveState}
        onSaveReport={onSaveReport}
        onReset={reset}
      />
    );
  }

  // Home / landing
  void answers;
  return (
    <>
      <nav className="nav">
        <div className="container nav-inner">
          <div className="brand">Face<span>Lab</span></div>
          <div>
            <a className="link" href="#how">How it works</a>
            <a className="link" href="#features">Features</a>
            <button className="btn btn-primary" style={{ padding: "9px 18px", marginLeft: 24 }} onClick={() => setScreen("plan")}>
              Start your plan
            </button>
          </div>
        </div>
      </nav>

      <header className="hero container">
        <div className="eyebrow">AI Facial Analysis · {ALL_TESTS.length} tests</div>
        <h1>Understand your face.<br />Then improve it.</h1>
        <p className="sub">
          A science-backed assessment of every feature — dimorphism, proportions, symmetry,
          skin — with a personalized non-surgical protocol toward your potential.
        </p>
        <div className="hero-cta">
          <button className="btn btn-primary" onClick={() => setScreen("plan")}>Start your plan</button>
          <a className="btn btn-ghost" href="#how">See how it works</a>
        </div>
        <div className="trust">Geometry runs in your browser · {ALL_TESTS.length} tests across 12 categories</div>
      </header>

      <section className="block" id="how">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">How it works</div>
            <h2>Three steps to your report</h2>
          </div>
          <div className="grid grid-3">
            {STEPS.map((s, i) => (
              <div className="card" key={s.t}>
                <div className="num">{i + 1}</div>
                <h3>{s.t}</h3>
                <p>{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block" id="features">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">What you get</div>
            <h2>A complete facial breakdown</h2>
          </div>
          <div className="grid grid-3">
            {FEATURES.map((f) => (
              <div className="card" key={f.t}>
                <h3>{f.t}</h3>
                <p>{f.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="block" id="pricing">
        <div className="container">
          <div className="section-head">
            <div className="eyebrow">Pricing</div>
            <h2>Start free</h2>
          </div>
          <div className="card price-card">
            <div className="eyebrow">Full assessment + protocol</div>
            <div className="price">$0<small> / report</small></div>
            <ul className="price-list">
              <li>169-test facial analysis</li>
              <li>Assessment, features, and protocol</li>
              <li>Current vs. projected potential</li>
              <li>Private — geometry runs on your device</li>
            </ul>
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={() => setScreen("plan")}>
              Start your plan
            </button>
          </div>
        </div>
      </section>

      <footer>
        <div className="container">
          <div className="brand" style={{ fontSize: 16 }}>Face<span>Lab</span></div>
          <p className="disclaimer">
            FaceLab is for entertainment and self-improvement purposes only and does
            not provide medical advice. Beauty standards are subjective and culturally
            variable; scores reflect one set of aesthetic conventions, not your worth.
          </p>
        </div>
      </footer>
    </>
  );
}

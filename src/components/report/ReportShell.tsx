import { useState } from "react";
import type { FullReport, Landmarks } from "../../types";
import type { Answers } from "../Onboarding";
import type { FaceModel } from "../../lib/face";
import { Introduction } from "./Introduction";
import { Dimorphism } from "./Dimorphism";
import { Averageness, Proportions, Symmetry, FaceShape } from "./Assessment";
import { TestReport } from "../TestReport";
import { Protocol } from "../Protocol";
import { AccountPanel } from "./AccountPanel";

const FEATURE_CATS = ["Eyebrows", "Eyes", "Nose", "Lips", "Cheeks", "Jaw", "Chin", "Smile", "Neck", "Ear", "Skin"];

type SectionId =
  | "intro" | "dimorphism" | "averageness" | "proportions" | "symmetry" | "faceshape"
  | "features" | "protocol";

const NAV: { group: string; items: { id: SectionId; label: string }[] }[] = [
  { group: "Introduction", items: [{ id: "intro", label: "Introduction" }] },
  {
    group: "Facial Assessment",
    items: [
      { id: "dimorphism", label: "Dimorphism" },
      { id: "averageness", label: "Averageness" },
      { id: "proportions", label: "Proportions" },
      { id: "symmetry", label: "Symmetry" },
      { id: "faceshape", label: "Face Shape" },
    ],
  },
  { group: "Features Analysis", items: [{ id: "features", label: "All features" }] },
  { group: "Protocol", items: [{ id: "protocol", label: "Your protocol" }] },
];

export interface ReportShellProps {
  report: FullReport;
  frontImage: HTMLImageElement;
  frontLm: Landmarks;
  answers: Answers | null;
  faceModel: FaceModel | null;
  status: string | null;
  profileImage: HTMLImageElement | null;
  onAddProfile: (e: React.ChangeEvent<HTMLInputElement>) => void;
  skinState: string;
  onRunSkin: () => void;
  mlState: string;
  onRunMl: () => void;
  faceState: string;
  onRunFace: () => void;
  saveState: string;
  onSaveReport: () => void;
  onReset: () => void;
}

export function ReportShell(p: ReportShellProps) {
  const [active, setActive] = useState<SectionId>("intro");

  return (
    <div className="qoves">
      <aside className="q-side">
        <div className="q-brand">Face<span>Lab</span> <em>Report</em></div>

        <nav className="q-nav">
          {NAV.map((g) => (
            <div className="q-nav-group" key={g.group}>
              <div className="q-nav-title">{g.group}</div>
              {g.items.map((it) => (
                <button key={it.id} className={`q-nav-item ${active === it.id ? "on" : ""}`} onClick={() => setActive(it.id)}>
                  {it.label}
                </button>
              ))}
            </div>
          ))}
        </nav>

        <div className="q-side-foot">
          <div className="q-overall">Overall <strong>{p.report.overall ?? "—"}/100</strong></div>
          {!p.profileImage && (
            <label className="q-mini-btn">
              + Side profile
              <input type="file" accept="image/*" onChange={p.onAddProfile} hidden />
            </label>
          )}
          {p.faceState !== "done" && (
            <button className="q-mini-btn" onClick={p.onRunFace} disabled={p.faceState === "running"}>
              {p.faceState === "running" ? "Reading face…" : "Run face model"}
            </button>
          )}
          {p.skinState !== "done" && (
            <button className="q-mini-btn" onClick={p.onRunSkin} disabled={p.skinState === "running"}>
              {p.skinState === "running" ? "Scanning skin…" : "Run skin scan"}
            </button>
          )}
          {p.mlState !== "done" && (
            <button className="q-mini-btn" onClick={p.onRunMl} disabled={p.mlState === "running"}>
              {p.mlState === "running" ? "Running AI…" : "Run AI models"}
            </button>
          )}
          <button className="q-mini-btn ghost" onClick={p.onReset}>Start over</button>
          <AccountPanel onSave={p.onSaveReport} saveState={p.saveState} />
        </div>
      </aside>

      <main className="q-content">
        {active === "intro" && <Introduction />}
        {active === "dimorphism" && <Dimorphism image={p.frontImage} landmarks={p.frontLm} answers={p.answers} faceModel={p.faceModel} />}
        {active === "averageness" && <Averageness report={p.report} landmarks={p.frontLm} />}
        {active === "proportions" && <Proportions report={p.report} landmarks={p.frontLm} image={p.frontImage} />}
        {active === "symmetry" && <Symmetry report={p.report} landmarks={p.frontLm} image={p.frontImage} />}
        {active === "faceshape" && <FaceShape report={p.report} />}
        {active === "features" && (
          <div className="q-section">
            <h1 className="q-display">Your <em>features</em></h1>
            <p className="q-lead">Every feature, scored test by test.</p>
            <TestReport report={p.report} filter={FEATURE_CATS} showHero={false} />
          </div>
        )}
        {active === "protocol" && (
          <div className="q-section">
            <Protocol report={p.report} frontImage={p.frontImage} />
          </div>
        )}
      </main>
    </div>
  );
}

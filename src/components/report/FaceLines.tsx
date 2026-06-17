import { useEffect, useRef } from "react";
import type { Landmarks } from "../../types";
import { FACE_OVAL } from "../../data/landmark-indices";

// Draws your actual face contour vs. an average-face template (a fitted ellipse)
// on a clean background — the "two lines" averageness visual.
export function FaceLines({ landmarks }: { landmarks: Landmarks }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = (canvas.width = 460);
    const H = (canvas.height = 560);
    ctx.clearRect(0, 0, W, H);

    // bounding box of the face oval in normalized coords
    let minX = 1, minY = 1, maxX = 0, maxY = 0;
    for (const i of FACE_OVAL) {
      minX = Math.min(minX, landmarks[i].x); minY = Math.min(minY, landmarks[i].y);
      maxX = Math.max(maxX, landmarks[i].x); maxY = Math.max(maxY, landmarks[i].y);
    }
    const bw = maxX - minX, bh = maxY - minY;
    const pad = 60;
    const sx = (W - pad * 2) / bw;
    const sy = (H - pad * 2) / bh;
    const map = (i: number) => ({
      x: pad + (landmarks[i].x - minX) * sx,
      y: pad + (landmarks[i].y - minY) * sy,
    });

    // your contour
    ctx.beginPath();
    FACE_OVAL.forEach((idx, k) => {
      const p = map(idx);
      k === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y);
    });
    ctx.closePath();
    ctx.strokeStyle = "#b08d57";
    ctx.lineWidth = 2.5;
    ctx.stroke();

    // average template: ellipse fitted to the same box
    ctx.beginPath();
    ctx.ellipse(W / 2, H / 2, (W - pad * 2) / 2, (H - pad * 2) / 2, 0, 0, Math.PI * 2);
    ctx.strokeStyle = "#9b9890";
    ctx.setLineDash([6, 6]);
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.setLineDash([]);
  }, [landmarks]);

  return (
    <div className="q-lines">
      <canvas ref={ref} />
      <div className="q-legend">
        <span><i style={{ background: "#b08d57" }} /> Your face</span>
        <span><i className="dash" /> Average face</span>
      </div>
    </div>
  );
}

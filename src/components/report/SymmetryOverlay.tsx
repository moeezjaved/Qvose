import { useEffect, useRef } from "react";
import type { Landmarks } from "../../types";
import { SYMMETRY_PAIRS } from "../../data/landmark-indices";

// Photo with a vertical midline + paired landmark dots — the symmetry visual.
export function SymmetryOverlay({ image, landmarks }: { image: HTMLImageElement; landmarks: Landmarks }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = (canvas.width = image.naturalWidth);
    const H = (canvas.height = image.naturalHeight);
    ctx.drawImage(image, 0, 0, W, H);

    // midline through the face center (nose bridge x)
    const midX = landmarks[168].x * W;
    ctx.beginPath();
    ctx.moveTo(midX, 0);
    ctx.lineTo(midX, H);
    ctx.strokeStyle = "rgba(255,255,255,0.8)";
    ctx.lineWidth = Math.max(1, W * 0.0025);
    ctx.stroke();

    // paired dots
    ctx.fillStyle = "rgba(176,141,87,0.95)";
    for (const [l, r] of SYMMETRY_PAIRS) {
      for (const i of [l, r]) {
        ctx.beginPath();
        ctx.arc(landmarks[i].x * W, landmarks[i].y * H, Math.max(2, W * 0.006), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }, [image, landmarks]);

  return <div className="q-photo"><canvas ref={ref} style={{ width: "100%", display: "block", borderRadius: 12 }} /></div>;
}

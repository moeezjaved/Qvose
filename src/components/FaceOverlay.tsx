import { useEffect, useRef } from "react";
import type { Landmarks } from "../types";
import { IDX } from "../data/landmark-indices";

interface Props {
  image: HTMLImageElement;
  landmarks: Landmarks;
}

// Draws the photo with the landmark cloud + a few key measurement lines on top.
// This is the "credibility" visual — it makes the analysis feel real.
export function FaceOverlay({ image, landmarks }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const W = (canvas.width = image.naturalWidth);
    const H = (canvas.height = image.naturalHeight);
    ctx.drawImage(image, 0, 0, W, H);

    // dim slightly so overlay reads
    ctx.fillStyle = "rgba(10,10,11,0.18)";
    ctx.fillRect(0, 0, W, H);

    const p = (i: number) => ({ x: landmarks[i].x * W, y: landmarks[i].y * H });

    // landmark cloud
    ctx.fillStyle = "rgba(201,169,106,0.55)";
    for (const lm of landmarks) {
      ctx.beginPath();
      ctx.arc(lm.x * W, lm.y * H, Math.max(1, W * 0.0016), 0, Math.PI * 2);
      ctx.fill();
    }

    // key measurement lines
    const line = (a: number, b: number) => {
      const A = p(a);
      const B = p(b);
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    };
    ctx.strokeStyle = "rgba(232,213,168,0.9)";
    ctx.lineWidth = Math.max(1, W * 0.002);
    line(IDX.cheekLeft, IDX.cheekRight); // bizygomatic width
    line(IDX.jawLeft, IDX.jawRight); // bigonial width
    line(IDX.hairlineApprox, IDX.chinBottom); // facial height
    line(IDX.leftEyeOuter, IDX.leftEyeInner); // canthal tilt L
    line(IDX.rightEyeInner, IDX.rightEyeOuter); // canthal tilt R
  }, [image, landmarks]);

  return (
    <div className="canvas-wrap">
      <canvas ref={canvasRef} />
    </div>
  );
}

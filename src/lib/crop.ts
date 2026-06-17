import type { Landmarks } from "../types";

// Crop a feature region (by landmark indices) from the photo and return a data
// URL. Used for the per-feature thumbnails in the dimorphism section.
export function cropFeature(
  img: HTMLImageElement,
  lm: Landmarks,
  indices: number[],
  padX = 0.6,
  padY = 0.6
): string {
  const W = img.naturalWidth, H = img.naturalHeight;
  let minX = 1, minY = 1, maxX = 0, maxY = 0;
  for (const i of indices) {
    minX = Math.min(minX, lm[i].x); minY = Math.min(minY, lm[i].y);
    maxX = Math.max(maxX, lm[i].x); maxY = Math.max(maxY, lm[i].y);
  }
  const bw = maxX - minX, bh = maxY - minY;
  const x = Math.max(0, (minX - bw * padX) * W);
  const y = Math.max(0, (minY - bh * padY) * H);
  const w = Math.min(W - x, (bw * (1 + padX * 2)) * W);
  const h = Math.min(H - y, (bh * (1 + padY * 2)) * H);

  const canvas = document.createElement("canvas");
  const out = 360;
  const ar = w / h;
  canvas.width = out;
  canvas.height = Math.round(out / ar);
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL("image/jpeg", 0.88);
}

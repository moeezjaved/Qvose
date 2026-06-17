import type { Landmark } from "../types";

// Pure 2D geometry helpers. We work in normalized landmark space (0..1);
// ratios and angles are scale-invariant so that's fine. For pixel-accurate
// overlays the caller multiplies by image width/height.

export function dist(a: Landmark, b: Landmark): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function midpoint(a: Landmark, b: Landmark): Landmark {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2 };
}

// Angle (degrees) at vertex b formed by points a-b-c.
export function angleAt(a: Landmark, b: Landmark, c: Landmark): number {
  const v1 = { x: a.x - b.x, y: a.y - b.y };
  const v2 = { x: c.x - b.x, y: c.y - b.y };
  const dot = v1.x * v2.x + v1.y * v2.y;
  const m1 = Math.hypot(v1.x, v1.y);
  const m2 = Math.hypot(v2.x, v2.y);
  return Math.acos(dot / (m1 * m2)) * (180 / Math.PI);
}

// Signed tilt (degrees) of the line a->b relative to horizontal.
// Positive = b is higher on screen than a (canthal "uptilt").
export function tiltDeg(a: Landmark, b: Landmark): number {
  return Math.atan2(a.y - b.y, b.x - a.x) * (180 / Math.PI);
}

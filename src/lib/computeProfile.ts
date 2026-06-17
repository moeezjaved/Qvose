import type { ComputeCtx, ComputeResult } from "./compute";
import { IDX } from "../data/landmark-indices";
import { dist, angleAt } from "./geometry";

// Profile-only measurements, run against landmarks from a SIDE photo.
// MediaPipe is frontal-tuned, so these are reliable for the well-defined nose
// and chin angles and approximate elsewhere — every result says so.
// Test ids here override the frontal estimate when a profile photo is present.
export const PROFILE_COMPUTE: Record<string, (c: ComputeCtx) => ComputeResult> = {
  nasofrontal_angle: (c) => ({
    value: angleAt(c.px(IDX.glabella), c.px(IDX.radix), c.px(IDX.noseTip)),
    unit: "deg",
    ideal: [115, 135],
    note: "From side profile",
  }),
  nasolabial_angle: (c) => ({
    value: angleAt(c.px(IDX.noseTip), c.px(IDX.subnasale), c.px(IDX.lipTop)),
    unit: "deg",
    ideal: [90, 110],
    note: "From side profile",
  }),
  tip_projection: (c) => {
    const nasalLen = dist(c.px(IDX.radix), c.px(IDX.subnasale));
    const proj = Math.abs(c.px(IDX.noseTip).x - c.px(IDX.subnasale).x);
    return { value: nasalLen ? proj / nasalLen : 0, unit: "ratio", ideal: [0.55, 0.65], note: "Goode ratio (profile)" };
  },
  chin_projection: (c) => ({
    value: (Math.abs(c.px(IDX.chinBottom).x - c.px(IDX.subnasale).x) / c.faceHeight) * 100,
    unit: "pct",
    note: "Horizontal advancement (profile)",
  }),
  radix_height: (c) => {
    const nasalLen = dist(c.px(IDX.radix), c.px(IDX.subnasale));
    const depth = Math.abs(c.px(IDX.radix).x - c.px(IDX.glabella).x);
    return { value: nasalLen ? depth / nasalLen : 0, unit: "ratio", note: "Bridge-start depth (profile)" };
  },
};

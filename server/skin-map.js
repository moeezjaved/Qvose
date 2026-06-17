// Maps Haut.ai skin metrics -> FaceLab skin test ids, with direction.
//
// Haut.ai returns per-metric scores. Some are "concern" scores (higher = worse
// skin, e.g. acne) and some are "quality" scores (higher = better, e.g.
// translucency). We normalise everything to a FaceLab score where HIGHER = BETTER.
//
// NOTE: the exact Haut.ai metric `key` strings must be confirmed against your
// account's API reference — they version their metric set. Update `hautKey`
// here once you see the real response; the rest of the pipeline is agnostic.
export const SKIN_MAP = [
  { id: "blemishes",         hautKey: "acne",          kind: "concern", label: "Acne / Blemishes" },
  { id: "pore_visibility",   hautKey: "pores",         kind: "concern", label: "Pores" },
  { id: "skin_texture",      hautKey: "uniformness",   kind: "quality", label: "Texture" },
  { id: "hyperpigmentation", hautKey: "pigmentation",  kind: "concern", label: "Pigmentation" },
  { id: "dark_spots",        hautKey: "pigmentation",  kind: "concern", label: "Dark spots" },
  { id: "under_eye_circles", hautKey: "dark_circles",  kind: "concern", label: "Dark circles" },
  { id: "fine_lines",        hautKey: "lines",         kind: "concern", label: "Fine lines" },
  { id: "wrinkles",          hautKey: "lines",         kind: "concern", label: "Wrinkles" },
  { id: "radiance",          hautKey: "translucency",  kind: "quality", label: "Radiance" },
  { id: "oiliness",          hautKey: "oiliness",      kind: "concern", label: "Oiliness" },
  { id: "dryness",           hautKey: "hydration",     kind: "concern", label: "Dryness", invert: true },
  { id: "firmness",          hautKey: "sagging",       kind: "concern", label: "Firmness" },
  { id: "sun_damage",        hautKey: "uv_damage",     kind: "concern", label: "Sun damage" },
  { id: "scarring",          hautKey: "acne_scars",    kind: "concern", label: "Scarring" },
  { id: "vascularity",       hautKey: "redness",       kind: "concern", label: "Vascularity" },
  { id: "skin_redness",      hautKey: "redness",       kind: "concern", label: "Redness" },
  { id: "skin_evenness",     hautKey: "uniformness",   kind: "quality", label: "Evenness" },
  { id: "melanin_index",     hautKey: "melanin",       kind: "raw",     label: "Melanin index" },
  { id: "skin_tone",         hautKey: "skin_tone",     kind: "raw",     label: "Skin tone" },
];

// Turn a raw Haut metric value (0..100) into a FaceLab "higher = better" score.
export function normalizeScore(raw, kind, invert) {
  const v = Math.max(0, Math.min(100, raw));
  if (kind === "raw") return v;        // not a quality judgement, just a reading
  const concern = invert ? 100 - v : v;
  return kind === "concern" ? 100 - concern : v;
}

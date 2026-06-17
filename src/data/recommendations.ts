// Per-category protocol guidance + a realistic non-surgical "ceiling" (how many
// points a category can plausibly gain without surgery — soft tissue & skin move
// a lot, bone structure barely moves). Used to project potential and to write the
// protocol. All advice is non-surgical and general-wellness oriented.
export interface CategoryAdvice {
  summary: string;
  tips: string[];
  ceiling: number; // max non-surgical improvement headroom, in points
}

export const ADVICE: Record<string, CategoryAdvice> = {
  Eyebrows: {
    summary: "Shape and definition do most of the work here.",
    tips: ["Shape to your natural arch; avoid over-thinning the tail", "Fill sparse areas; consider a brow serum for density", "Keep the inner heads aligned over the inner eye"],
    ceiling: 18,
  },
  Eyes: {
    summary: "Brightening and framing make the eyes read more open and rested.",
    tips: ["Reduce under-eye puffiness (sleep, salt, caffeine eye care)", "Lash length/curl adds vertical openness", "Lateral brow grooming enhances perceived tilt"],
    ceiling: 16,
  },
  Nose: {
    summary: "Often already harmonious; contouring is the main non-surgical lever.",
    tips: ["Light contour can refine perceived width/bridge", "Most nasal structure is otherwise surgical"],
    ceiling: 8,
  },
  Lips: {
    summary: "Hydration, subtle color, and conservative volume add fullness.",
    tips: ["Daily hydration and lip care for definition", "Liner/blush to balance upper:lower ratio", "Conservative filler is an option for fullness"],
    ceiling: 20,
  },
  Cheeks: {
    summary: "Lower body-fat and reduced water retention reveal existing structure.",
    tips: ["General fat loss sharpens the midface", "Contour to enhance malar projection", "Stay hydrated to reduce puffiness"],
    ceiling: 16,
  },
  Jaw: {
    summary: "A leaner lower face lets your existing jawline show.",
    tips: ["Reduce body-fat and water retention", "Good resting tongue posture and neck posture", "Mewing claims are unproven — manage expectations"],
    ceiling: 12,
  },
  Chin: {
    summary: "Mostly structural; grooming and weight balance help perception.",
    tips: ["Lean lower face improves definition", "Filler can lengthen/refine if desired"],
    ceiling: 10,
  },
  Smile: {
    summary: "Whitening, alignment, and lip framing lift the whole smile.",
    tips: ["Teeth whitening for brightness", "Orthodontics/aligners for alignment", "Lip care frames the smile"],
    ceiling: 18,
  },
  Neck: {
    summary: "Posture and a leaner lower face sharpen the jaw-neck line.",
    tips: ["Fix forward-head posture", "General fat loss reduces submental fullness", "Neck skincare for firmness"],
    ceiling: 14,
  },
  Ear: {
    summary: "Usually harmonious and best left alone.",
    tips: ["Hairstyle can adjust ear exposure if desired"],
    ceiling: 6,
  },
  Skin: {
    summary: "The single highest-leverage area — clear, even skin transforms the face.",
    tips: ["Daily SPF — the #1 anti-aging step", "A consistent retinoid + moisturizer routine", "Professional facials/peels for texture & tone", "Treat active breakouts and hydrate"],
    ceiling: 28,
  },
};

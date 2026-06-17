// Face++ (Megvii) Detect adapter. One call returns a trained judgment of
// gender, age, beauty, smile, and skin status. We normalise that into:
//   - a dimorphism signal (model gender + confidence) for the report
//   - FaceLab test scores (youthfulness, first impression, several skin tests)
//
// Confirm param/field names against the Face++ console for your account; the
// flow and mapping below follow their documented Detect API.
const CFG = {
  url: process.env.FACEPP_URL || "https://api-us.faceplusplus.com/facepp/v3/detect",
  key: process.env.FACEPP_API_KEY,
  secret: process.env.FACEPP_API_SECRET,
  attributes: "gender,age,beauty,smiling,skinstatus",
};

const clamp = (v) => Math.max(0, Math.min(100, v));

// Raw Face++ attributes -> { gender, genderConfidence, age, results }.
export function mapFacePP(attr) {
  const results = {};
  const gender = attr?.gender?.value || null; // "Male" | "Female"
  // Face++ basic gender is categorical; treat as high-confidence.
  const genderConfidence = 85;

  // overall masculinity/femininity test scores (model-driven)
  if (gender) {
    const masc = gender === "Male" ? 82 : 18;
    results.facial_masculinity = { value: masc, unit: "pct", score: masc, note: `${gender} (Face++)` };
    results.facial_femininity = { value: 100 - masc, unit: "pct", score: 100 - masc, note: `${gender} (Face++)` };
  }

  // age -> perceived youthfulness
  if (attr?.age?.value != null) {
    const age = attr.age.value;
    const youth = clamp(100 - (age - 16) * 1.6);
    results.perceived_youthfulness = { value: youth, unit: "pct", score: Math.round(youth), note: `Est. age ~${age} (Face++)` };
  }

  // beauty -> first impression (average of the two rater scores)
  if (attr?.beauty) {
    const b = Math.round(((attr.beauty.male_score ?? 0) + (attr.beauty.female_score ?? 0)) / 2);
    results.first_impression = { value: b, unit: "pct", score: b, note: "Beauty score (Face++)" };
  }

  // skinstatus -> several skin tests (higher = better skin, so invert concerns)
  const s = attr?.skinstatus;
  if (s) {
    if (s.health != null) results.radiance = { value: s.health, unit: "pct", score: Math.round(s.health), note: "Skin health (Face++)" };
    if (s.acne != null) results.blemishes = { value: 100 - s.acne, unit: "pct", score: Math.round(100 - s.acne), note: "Acne (Face++)" };
    if (s.stain != null) results.hyperpigmentation = { value: 100 - s.stain, unit: "pct", score: Math.round(100 - s.stain), note: "Stains (Face++)" };
    if (s.dark_circle != null) results.under_eye_circles = { value: 100 - s.dark_circle, unit: "pct", score: Math.round(100 - s.dark_circle), note: "Dark circles (Face++)" };
  }

  return { gender, genderConfidence, age: attr?.age?.value ?? null, results };
}

export async function analyzeWithFacePP(base64) {
  if (!CFG.key || !CFG.secret) throw new Error("FACEPP_API_KEY/SECRET not set");
  const body = new URLSearchParams({
    api_key: CFG.key,
    api_secret: CFG.secret,
    image_base64: base64.replace(/^data:image\/\w+;base64,/, ""),
    return_attributes: CFG.attributes,
  });
  const res = await fetch(CFG.url, { method: "POST", body });
  if (!res.ok) throw new Error(`Face++ ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const face = data?.faces?.[0];
  if (!face) throw new Error("Face++ found no face");
  return mapFacePP(face.attributes);
}

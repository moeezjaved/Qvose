// AWS Rekognition DetectFaces adapter. Pure face-attribute analysis (NOT
// identity matching — that's a separate API we never call). Returns gender WITH
// a confidence score, an age range, smile, emotions, etc. We normalise into the
// same shape as the other face providers: { gender, genderConfidence, age, results }.
//
// Credentials come from the standard AWS env vars (AWS_ACCESS_KEY_ID,
// AWS_SECRET_ACCESS_KEY, AWS_REGION) — the SDK reads them automatically.
import { RekognitionClient, DetectFacesCommand } from "@aws-sdk/client-rekognition";

let client;
function getClient() {
  if (!client) client = new RekognitionClient({ region: process.env.AWS_REGION || "us-east-1" });
  return client;
}

export function awsConfigured() {
  return Boolean(process.env.AWS_ACCESS_KEY_ID && process.env.AWS_SECRET_ACCESS_KEY);
}

const clamp = (v) => Math.max(0, Math.min(100, v));

// Rekognition FaceDetail -> normalized result.
export function mapAWS(f) {
  const results = {};

  // Gender with confidence -> a continuous masculinity score.
  const gender = f?.Gender?.Value || null; // "Male" | "Female"
  const conf = Math.round(f?.Gender?.Confidence ?? 80);
  if (gender) {
    const masc = gender === "Male" ? clamp(50 + conf / 2) : clamp(50 - conf / 2);
    results.facial_masculinity = { value: masc, unit: "pct", score: Math.round(masc), note: `${gender} ${conf}% (AWS)` };
    results.facial_femininity = { value: 100 - masc, unit: "pct", score: Math.round(100 - masc), note: `${gender} ${conf}% (AWS)` };
  }

  // Age range midpoint -> perceived youthfulness.
  let age = null;
  if (f?.AgeRange) {
    age = Math.round((f.AgeRange.Low + f.AgeRange.High) / 2);
    const youth = clamp(100 - (age - 16) * 1.6);
    results.perceived_youthfulness = { value: youth, unit: "pct", score: Math.round(youth), note: `Est. age ${f.AgeRange.Low}–${f.AgeRange.High} (AWS)` };
  }

  return { gender, genderConfidence: conf, age, results };
}

export async function analyzeWithAWS(base64) {
  const bytes = Buffer.from(base64.replace(/^data:image\/\w+;base64,/, ""), "base64");
  const out = await getClient().send(
    new DetectFacesCommand({ Image: { Bytes: bytes }, Attributes: ["ALL"] })
  );
  const f = out.FaceDetails?.[0];
  if (!f) throw new Error("AWS Rekognition found no face");
  return mapAWS(f);
}

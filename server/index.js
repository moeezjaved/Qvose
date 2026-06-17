import express from "express";
import cors from "cors";
import { analyzeWithHaut, mapResults } from "./haut.js";
import { SKIN_MAP } from "./skin-map.js";
import { analyzeWithFacePP, mapFacePP } from "./faceapi.js";
import { analyzeWithAWS, awsConfigured } from "./aws-face.js";

const app = express();
// Allow the deployed frontend origin (set FRONTEND_ORIGIN in prod); open in dev.
app.use(cors({ origin: process.env.FRONTEND_ORIGIN || true }));
app.use(express.json({ limit: "12mb" }));

// Deterministic-ish mock so the full flow works before a real key is added.
// Values are stable per request size so the UI doesn't flicker between runs.
function mockRaw(seed) {
  const raw = {};
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  for (const m of SKIN_MAP) raw[m.hautKey] = Math.round(20 + rnd() * 70);
  return raw;
}

app.post("/api/skin/analyze", async (req, res) => {
  const { image } = req.body || {};
  if (!image) return res.status(400).json({ error: "missing image" });

  const useMock = process.env.SKIN_MOCK === "1" || !process.env.HAUT_API_KEY;
  try {
    if (useMock) {
      return res.json({ provider: "mock", results: mapResults(mockRaw(image.length % 9973)) });
    }
    const results = await analyzeWithHaut(image);
    return res.json({ provider: "haut", results });
  } catch (err) {
    console.error("skin analyze failed:", err.message);
    return res.status(502).json({ error: "skin provider failed", detail: err.message });
  }
});

// Face attribute model (Face++): gender/age/beauty/skin -> reliable scores.
app.post("/api/face/analyze", async (req, res) => {
  const { image } = req.body || {};
  if (!image) return res.status(400).json({ error: "missing image" });

  // Provider precedence: AWS Rekognition → Face++ → mock.
  const useMock = process.env.FACE_MOCK === "1" || (!awsConfigured() && !process.env.FACEPP_API_KEY);
  try {
    if (useMock) {
      // plausible mock attributes (deterministic per request size)
      const seed = image.length % 2;
      const attr = {
        gender: { value: seed === 0 ? "Male" : "Female" },
        age: { value: 24 + (image.length % 18) },
        beauty: { male_score: 62, female_score: 68 },
        skinstatus: { health: 71, acne: 14, stain: 22, dark_circle: 18 },
      };
      return res.json({ provider: "mock", ...mapFacePP(attr) });
    }
    if (awsConfigured()) {
      return res.json({ provider: "aws", ...(await analyzeWithAWS(image)) });
    }
    return res.json({ provider: "facepp", ...(await analyzeWithFacePP(image)) });
  } catch (err) {
    console.error("face analyze failed:", err.message);
    return res.status(502).json({ error: "face provider failed", detail: err.message });
  }
});

app.get("/api/health", (_req, res) => res.json({
  ok: true,
  skinMock: !process.env.HAUT_API_KEY,
  faceProvider: awsConfigured() ? "aws" : process.env.FACEPP_API_KEY ? "facepp" : "mock",
}));

const port = process.env.PORT || 8787;
app.listen(port, () => {
  console.log(`FaceLab skin proxy on :${port} (${process.env.HAUT_API_KEY ? "Haut.ai" : "MOCK"} mode)`);
});

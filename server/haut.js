import { SKIN_MAP, normalizeScore } from "./skin-map.js";

// Haut.ai client. Implements the documented SaaS flow:
//   1. upload a base64 image to a dataset/subject
//   2. Haut runs its algorithms
//   3. poll the image's results until ready
//   4. read per-metric scores
//
// The base URL, auth header, and result field names are kept in one config
// block because Haut versions them per account — confirm against your API
// reference and adjust here only. Everything downstream is provider-agnostic.
const CFG = {
  base: process.env.HAUT_BASE_URL || "https://saas.haut.ai/api/v1",
  authHeader: () => ({ Authorization: `Apikey ${process.env.HAUT_API_KEY}` }),
  companyId: process.env.HAUT_COMPANY_ID,
  datasetId: process.env.HAUT_DATASET_ID,
};

async function jsonFetch(url, opts = {}) {
  const res = await fetch(url, {
    ...opts,
    headers: { "Content-Type": "application/json", ...CFG.authHeader(), ...(opts.headers || {}) },
  });
  if (!res.ok) throw new Error(`Haut ${res.status} on ${url}: ${await res.text()}`);
  return res.json();
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Returns { [hautKey]: rawValue } from a finished image result.
async function pollResults(imageId, tries = 20) {
  const url = `${CFG.base}/companies/${CFG.companyId}/datasets/${CFG.datasetId}/images/${imageId}/results/`;
  for (let i = 0; i < tries; i++) {
    const data = await jsonFetch(url);
    // Haut returns a list of algorithm results; each has a metric tech name +
    // a value. Flatten to { key: value }. Field names per your API reference.
    const flat = {};
    for (const r of data?.results ?? data ?? []) {
      const key = r.tech_name || r.metric || r.name;
      const val = r.value ?? r.score ?? r?.result?.value;
      if (key != null && val != null) flat[key] = Number(val);
    }
    if (Object.keys(flat).length) return flat;
    await sleep(1500);
  }
  throw new Error("Haut results timed out");
}

export async function analyzeWithHaut(base64) {
  if (!process.env.HAUT_API_KEY) throw new Error("HAUT_API_KEY not set");

  // Upload image (base64 without the data: prefix).
  const uploadUrl = `${CFG.base}/companies/${CFG.companyId}/datasets/${CFG.datasetId}/images/`;
  const up = await jsonFetch(uploadUrl, {
    method: "POST",
    body: JSON.stringify({ b64_image: base64.replace(/^data:image\/\w+;base64,/, "") }),
  });
  const imageId = up.id || up.image_id;

  const raw = await pollResults(imageId);
  return mapResults(raw);
}

// Shared by both the real client and the mock: raw Haut metrics -> FaceLab.
export function mapResults(raw) {
  const out = {};
  for (const m of SKIN_MAP) {
    const v = raw[m.hautKey];
    if (v == null) continue;
    const score = normalizeScore(v, m.kind, m.invert);
    out[m.id] = m.kind === "raw"
      ? { value: score, note: `${m.label}: ${Math.round(score)}` }
      : { value: score, unit: "pct", score: Math.round(score), note: `${m.label} (Haut.ai)` };
  }
  return out;
}

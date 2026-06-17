# FaceLab — a Qoves-style facial analysis tool

A privacy-first, in-browser facial analysis app. Upload a photo → get landmark-based
metrics, scores, and non-surgical recommendations. No photo ever leaves the device.

## Why this design

| Concern | Decision | Reason |
|---|---|---|
| Where analysis runs | **In-browser** (MediaPipe Tasks Vision, WASM) | Free, no GPU server, photos stay local = privacy edge over Qoves |
| Stack | **Vite + React + TypeScript** | Fast dev loop, simple, easy to deploy as a static site |
| Landmarks | **MediaPipe Face Landmarker** (468 + iris points) | Open source, the de-facto replacement for Qoves' 521-pt model |
| Metrics | Our own geometry math on landmark coords | This is the real IP — angles, ratios, symmetry |
| Scoring | Ideal ranges from facial-aesthetics literature | Hardcoded norms in `data/ideals.ts` |
| Report copy | Rule-based now; optional Claude API later | Personalized prose is a cheap, high-impact upgrade |
| Before/after render | **Deferred** | img2img is the expensive, hard part — ship analysis first |

## Architecture

```
photo (front + optional side)
        │
        ▼
 [MediaPipe Face Landmarker]  → 468 normalized 3D landmarks
        │
        ▼
 [metrics.ts]  → ~20 named measurements (ratios, angles, symmetry %)
        │
        ▼
 [scoring.ts]  → each metric vs. ideal range → 0–100 sub-scores + overall
        │
        ▼
 [recommendations.ts]  → flagged metrics → advice list
        │
        ▼
 [Report UI]  → annotated face overlay + score cards + recommendations
```

## File map

```
src/
  lib/
    landmarks.ts        # load MediaPipe, run detection, return landmarks
    geometry.ts         # pure helpers: distance, angle, midpoint, symmetry
    metrics.ts          # landmarks -> named metrics (the core engine)
    scoring.ts          # metrics -> scores using data/ideals
    recommendations.ts  # scores -> advice
  data/
    landmark-indices.ts # named constants for MediaPipe point indices
    ideals.ts           # ideal range + weight + advice per metric
  components/
    Uploader.tsx        # photo input + preview
    FaceOverlay.tsx     # draw landmarks/lines on canvas
    Report.tsx          # score cards + recommendations
  types.ts
  App.tsx
```

## Build phases (implement piece by piece)

- **Phase 0 — scaffold** ✅ structure, types, plan (this commit)
- **Phase 1 — landmarks**: wire MediaPipe, render points over an uploaded photo
- **Phase 2 — metrics**: implement the full ~20-metric engine (some stubbed now)
- **Phase 3 — scoring**: ideals table + sub-scores + weighted overall
- **Phase 4 — report UI**: score cards, annotated overlay, recommendations
- **Phase 5 — polish**: multi-angle (side profile), save/compare, export PDF
- **Phase 6 (optional)** — Claude-written personalized report; AI before/after

## The metrics we compute (Phase 2 target)

Frontal:
- Facial thirds (forehead : midface : lower) — ideal ~equal
- Facial fifths (eye-width spacing across the face)
- Eye canthal tilt (positive tilt favored)
- Interpupillary / face-width ratio
- Facial symmetry (L/R landmark deviation %)
- Jaw width : cheekbone width (bigonial : bizygomatic)
- Lip ratio (upper : lower, ~1:1.6)
- Nose width : interocular distance
- Chin height proportion
- Facial thirds balance / WHR (width-to-height)

Profile (Phase 5, needs side photo):
- Gonial (jaw) angle
- Nasofrontal angle
- Nasolabial angle
- Ramus : mandible ratio
- Facial convexity

## Ethical / legal notes (do not skip)

- This is **entertainment / self-improvement**, not medical advice. Show a disclaimer.
- Beauty "ideals" are culturally biased — let users pick context or present neutrally.
- Keep all processing local; state clearly that photos are never uploaded.
- Don't target minors.
```

## Running (after Phase 1)

```bash
npm install
npm run dev
```

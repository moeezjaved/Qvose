# FaceLab

Privacy-first AI facial analysis. Upload a photo → get a full assessment
(dimorphism, averageness, proportions, symmetry), every feature scored across
169 tests, and a non-surgical protocol toward your potential.

Geometry runs **on-device**. Cloud models (face attributes, skin) run only when
the user opts in.

## Architecture

```
Browser (Vite + React)            Proxy (Node/Express)         Cloud
  geometry + ONNX models  ──────▶  /api/skin   ──────────────▶ Haut.ai
  Supabase auth + storage          /api/face   ──────────────▶ Face++
                                   (holds secret keys)
```

- **Frontend** — `src/`. Static, deploy to Vercel/Netlify.
- **Proxy** — `server/`. Holds Face++/Haut.ai keys. Deploy to Render/Fly.
- **Supabase** — accounts, saved reports, private photo storage. SQL in `supabase/schema.sql`.
- **Training** — `training/`. Bespoke model pipeline (train-later).

## Local dev

```bash
npm install
cp .env.example .env.local          # add Supabase URL + anon key (optional)
cd server && npm install && cp .env.example .env   # add Face++/Haut keys (optional)
cd .. && (cd server && npm start &) && npm run dev
```

Without any keys the app still runs fully (local-only, mock cloud responses).

## Environment

| Where | Var | Purpose |
|---|---|---|
| `.env.local` | `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` | accounts + saved reports |
| `server/.env` | `FACEPP_API_KEY`, `FACEPP_API_SECRET` | face attribute model |
| `server/.env` | `HAUT_API_KEY`, `HAUT_COMPANY_ID`, `HAUT_DATASET_ID` | clinical skin analysis |

## Status of each test bucket

- ✅ Frontal geometry + heuristics (~65 tests)
- ✅ Profile angles (side photo)
- ✅ Face attributes via Face++ (gender/age/beauty → dimorphism, youthfulness, first impression)
- ✅ Skin via Haut.ai
- ✅ On-device ONNX harness (age model; bespoke dimorphism model trainable in `training/`)
- ⬜ Generative before/after & ±10% morphs (Replicate — not yet wired)

## Disclaimer

For entertainment and self-improvement only. Not medical advice. Beauty norms
are cultural; scores reflect one set of conventions, not a person's worth.

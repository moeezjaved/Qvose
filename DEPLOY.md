# Deploying FaceLab

Three pieces go live: **Supabase** (already hosted), the **proxy** (Render), and
the **frontend** (Vercel). Do them in this order.

---

## 0. Push to GitHub (one time)

```bash
cd /Users/hamzaharron/Downloads/facelab
git remote add origin https://github.com/<you>/<repo>.git
git push -u origin main
```

---

## 1. Supabase (database + auth + storage)

1. Open your project → **SQL Editor** → paste all of `supabase/schema.sql` → **Run**.
   (Creates the `profiles` + `reports` tables, row-level security, and the private
   `faces` photo bucket.)
2. **Settings → API** → copy the **Project URL** and the **anon public** key.
   You'll paste these into Vercel in step 3.
3. **Authentication → Providers** → make sure **Email** is enabled.

That's it — Supabase is hosted by them, no deploy step.

---

## 2. Proxy → Render (holds the secret API keys)

The proxy is the only place AWS/Haut keys live. Never put them in the frontend.

1. Render → **New → Web Service** → connect your GitHub repo.
2. Settings:
   - **Root Directory:** `server`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
3. **Environment** → add (from your accounts):
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_REGION=us-east-1`
   - `HAUT_API_KEY`, `HAUT_COMPANY_ID`, `HAUT_DATASET_ID` (when you add skin)
   - `FRONTEND_ORIGIN` → your Vercel URL (fill after step 3; until then leave unset)
4. Deploy. Copy the live URL, e.g. `https://facelab-proxy.onrender.com`.
5. Test: open `<url>/api/health` → should return JSON with `faceProvider`.

(Or use the included `render.yaml`: **New → Blueprint** and set the secret vars.)

---

## 3. Frontend → Vercel

1. Vercel → **Add New → Project** → import your GitHub repo.
2. It auto-detects Vite (build `npm run build`, output `dist`).
3. **Environment Variables** → add:
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon key
   - `VITE_API_BASE` = your Render proxy URL (from step 2)
4. Deploy. Copy the live URL, e.g. `https://facelab.vercel.app`.

---

## 4. Close the loop

1. Back in **Render → Environment**, set `FRONTEND_ORIGIN` to your Vercel URL and
   redeploy (this locks CORS to your site).
2. In **Supabase → Authentication → URL Configuration**, add your Vercel URL to
   **Site URL** / redirect allow-list so email auth links work.

Done. Visit the Vercel URL, create an account, run an analysis, hit **Save**.

---

## Cost at this scale (rough, verify live)

| Piece | Free tier | Then |
|---|---|---|
| Vercel | generous hobby tier | ~$20/mo Pro |
| Render | free web service (sleeps when idle) | ~$7/mo always-on |
| Supabase | 500MB DB + 1GB storage free | ~$25/mo Pro |
| AWS Rekognition | 5k images/mo free (12mo) | ~$1 / 1k images |

You can launch and validate for **~$0** and only start paying as usage grows.

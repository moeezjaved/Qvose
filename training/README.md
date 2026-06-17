# FaceLab — bespoke model training

This is the "train later" half of the plan. It produces an ONNX model that drops
straight into the in-browser harness (`src/lib/ml/models.ts`) — no app changes
needed beyond one registry entry.

## What you're training

A **facial masculinity/femininity regressor**: input a face crop, output a 0–1
masculinity score. Unlike the cloud Face++ read (categorical) or the gender
prior (self-reported), this is a *continuous, model-driven* judgment you own.

## You need (not available in this repo)

1. **A GPU machine** (a cloud GPU box or Colab is fine).
2. **A labeled dataset.** Easiest starting points:
   - **CelebA** — 200k faces with a binary `Male` attribute. Train gender first;
     the sigmoid output doubles as a masculinity score. Free, well-documented.
   - **Better:** a dimorphism-*rated* set (faces scored on a feminine↔masculine
     scale by humans). Smaller, harder to find — you may need to label a few
     thousand crops yourself (e.g. via a labeling tool) for true per-feature work.

## Steps

```bash
cd training
python -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt

# 1. Train (transfer-learn from ResNet18). Point --data at an ImageFolder
#    laid out as data/train/{male,female} and data/val/{male,female},
#    or adapt the loader for CelebA attribute CSV.
python train_dimorphism.py --data ./data --epochs 8 --out dimorphism.pt

# 2. Export to ONNX for the browser harness (224x224, matches models.ts).
python export_onnx.py --weights dimorphism.pt --out dimorphism.onnx
```

## Plug it into the app

1. Copy `dimorphism.onnx` to `public/models/`.
2. Add a registry entry in `src/lib/ml/models.ts`:
   ```ts
   {
     id: "dimorphism", testId: "facial_masculinity",
     url: "/models/dimorphism.onnx", inputSize: 224,
     mean: [0.485, 0.456, 0.406], scale: 1, bgr: false,
     toResult: (out) => {
       const masc = (out.data as Float32Array)[0] * 100; // sigmoid 0..1
       return { value: masc, unit: "pct", score: Math.round(masc), note: "Dimorphism (own model)" };
     },
   }
   ```
3. It now runs **on-device, free, and independent** — the real goal.

## Reality check

Training a *reliable* model is mostly a **data** problem, not a code problem.
CelebA gives you a solid gender model in an afternoon; a nuanced per-feature
dimorphism model that matches Qoves needs a purpose-built, human-rated dataset.
Budget for the labeling, not just the GPU time.

# In-browser ML models

Drop `.onnx` model files here. They're served at `/models/<file>.onnx` and load
lazily the first time you click **Run AI models**. Each model is registered in
`src/lib/ml/models.ts`; if a file is missing the app just skips it.

## Installed slots

| File | Fills test | Source |
|---|---|---|
| `age_googlenet.onnx` | Perceived Youthfulness | Adience age model (8-bucket GoogLeNet). Search "age_googlenet onnx" — it's a widely mirrored ~24MB file used in many OpenCV/ONNX age tutorials. |

## Adding more

1. Get/convert an `.onnx` model (e.g. a beauty model trained on **SCUT-FBP5500**
   for First Impression, a gender model for Masculinity/Femininity).
2. Add an entry to `MODELS` in `src/lib/ml/models.ts` with its input size,
   mean/scale, channel order, and an output→result mapper.
3. Drop the file here. Done — it lights up automatically.

Models run **entirely in your browser** (onnxruntime-web / WASM). No photo
leaves the device for the ML tests — unlike the skin scan.

"""Export a trained checkpoint to ONNX for the in-browser harness.

Produces a 1x3x224x224 -> 1 sigmoid model, matching src/lib/ml/models.ts.
Copy the resulting .onnx into ../public/models/ and register it in models.ts.
"""
import argparse
import torch
import torch.nn as nn
from torchvision import models


def build_model():
    m = models.resnet18(weights=None)
    m.fc = nn.Sequential(nn.Linear(m.fc.in_features, 1), nn.Sigmoid())
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--weights", required=True)
    ap.add_argument("--out", default="dimorphism.onnx")
    args = ap.parse_args()

    model = build_model()
    model.load_state_dict(torch.load(args.weights, map_location="cpu"))
    model.eval()

    dummy = torch.randn(1, 3, 224, 224)
    torch.onnx.export(
        model, dummy, args.out,
        input_names=["input"], output_names=["masculinity"],
        opset_version=17, dynamic_axes={"input": {0: "batch"}},
    )
    print(f"exported {args.out}")


if __name__ == "__main__":
    main()

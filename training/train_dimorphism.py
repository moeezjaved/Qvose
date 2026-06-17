"""Transfer-learn a facial masculinity regressor from ResNet18.

Expects an ImageFolder layout:
    data/train/male/*.jpg   data/train/female/*.jpg
    data/val/male/*.jpg     data/val/female/*.jpg

Outputs a .pt checkpoint. For CelebA, adapt `build_loaders` to read the
list_attr_celeba.csv `Male` column instead of folders.

Run on a GPU machine — this is the part that does NOT run inside the app repo.
"""
import argparse
import torch
import torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms, models

IMG = 224
NORM = transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])


def build_loaders(data_dir, batch):
    train_tf = transforms.Compose([
        transforms.Resize((IMG, IMG)),
        transforms.RandomHorizontalFlip(),
        transforms.ColorJitter(0.2, 0.2, 0.2),
        transforms.ToTensor(), NORM,
    ])
    val_tf = transforms.Compose([transforms.Resize((IMG, IMG)), transforms.ToTensor(), NORM])
    train = datasets.ImageFolder(f"{data_dir}/train", train_tf)
    val = datasets.ImageFolder(f"{data_dir}/val", val_tf)
    # ImageFolder sorts classes alphabetically: female=0, male=1 -> target = P(male)
    return (
        DataLoader(train, batch, shuffle=True, num_workers=4),
        DataLoader(val, batch, shuffle=False, num_workers=4),
    )


def build_model():
    m = models.resnet18(weights=models.ResNet18_Weights.IMAGENET1K_V1)
    m.fc = nn.Sequential(nn.Linear(m.fc.in_features, 1), nn.Sigmoid())  # 0..1 masculinity
    return m


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--data", required=True)
    ap.add_argument("--epochs", type=int, default=8)
    ap.add_argument("--batch", type=int, default=64)
    ap.add_argument("--lr", type=float, default=1e-4)
    ap.add_argument("--out", default="dimorphism.pt")
    args = ap.parse_args()

    dev = "cuda" if torch.cuda.is_available() else "cpu"
    train_dl, val_dl = build_loaders(args.data, args.batch)
    model = build_model().to(dev)
    opt = torch.optim.Adam(model.parameters(), lr=args.lr)
    loss_fn = nn.BCELoss()

    for epoch in range(args.epochs):
        model.train()
        for x, y in train_dl:
            x, y = x.to(dev), y.float().unsqueeze(1).to(dev)
            opt.zero_grad()
            loss = loss_fn(model(x), y)
            loss.backward()
            opt.step()

        model.eval()
        correct = total = 0
        with torch.no_grad():
            for x, y in val_dl:
                x = x.to(dev)
                pred = (model(x).cpu().squeeze(1) > 0.5).long()
                correct += (pred == y).sum().item()
                total += y.numel()
        print(f"epoch {epoch+1}/{args.epochs}  val_acc={correct/max(1,total):.3f}")

    torch.save(model.state_dict(), args.out)
    print(f"saved {args.out}")


if __name__ == "__main__":
    main()

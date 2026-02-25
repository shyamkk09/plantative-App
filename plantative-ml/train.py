"""
train.py – Hackathon-grade training script.
Trains one model (crop/stage/disease) with:
  - EfficientNet-B2 backbone
  - Label smoothing loss
  - Mixup augmentation
  - Cosine annealing LR with warmup
  - Early stopping + best-checkpoint saving
  - Automatic class-imbalance handling (WeightedRandomSampler)

Usage:
    python train.py --task crop --data_dir /data/crops --epochs 40 --output models/model_A_classifier.pth
    python train.py --task stage --data_dir /data/stages --epochs 30 --output models/model_B_stage.pth
    python train.py --task disease --data_dir /data/diseases --epochs 35 --output models/model_C_disease.pth
"""

import argparse
import os
import time
import random
import numpy as np

import torch
import torch.nn as nn
from torch.utils.data import DataLoader, WeightedRandomSampler
from torchvision import datasets, transforms

from sklearn.metrics import classification_report, f1_score, confusion_matrix
import warnings
warnings.filterwarnings("ignore")

import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from ml.models import build_model, ArchType


# ── Reproducibility ────────────────────────────────────────────────────────────

def set_seed(seed=42):
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    if torch.cuda.is_available():
        torch.cuda.manual_seed_all(seed)


# ── Transforms ─────────────────────────────────────────────────────────────────

def get_transforms():
    train_tf = transforms.Compose([
        transforms.RandomResizedCrop(224, scale=(0.7, 1.0)),
        transforms.RandomHorizontalFlip(),
        transforms.RandomVerticalFlip(p=0.2),
        transforms.ColorJitter(brightness=0.3, contrast=0.3, saturation=0.3, hue=0.05),
        transforms.RandomRotation(20),
        transforms.RandomGrayscale(p=0.05),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
        transforms.RandomErasing(p=0.2, scale=(0.02, 0.15)),  # simulate occlusion
    ])
    val_tf = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    return train_tf, val_tf


# Removed local build_efficientnet_b2 in favor of ml.models.build_model


# ── Mixup ──────────────────────────────────────────────────────────────────────

def mixup_data(x, y, alpha=0.4):
    lam = np.random.beta(alpha, alpha) if alpha > 0 else 1.0
    batch_size = x.size(0)
    index = torch.randperm(batch_size, device=x.device)
    mixed_x = lam * x + (1 - lam) * x[index]
    return mixed_x, y, y[index], lam


def mixup_criterion(criterion, pred, y_a, y_b, lam):
    return lam * criterion(pred, y_a) + (1 - lam) * criterion(pred, y_b)


# ── Sampler for class imbalance ────────────────────────────────────────────────

def make_weighted_sampler(dataset):
    class_counts = [0] * len(dataset.classes)
    for s in dataset.samples:
        class_counts[s[1]] += 1
    class_weights = [1.0 / c if c > 0 else 0.0 for c in class_counts]
    sample_weights = [class_weights[s[1]] for s in dataset.samples]
    return WeightedRandomSampler(sample_weights, len(sample_weights))


# ── Training loop ──────────────────────────────────────────────────────────────

def train(args):
    set_seed(42)
    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    print(f"Device: {device}")

    train_tf, val_tf = get_transforms()

    train_ds = datasets.ImageFolder(os.path.join(args.data_dir, "train"), transform=train_tf)
    val_ds = datasets.ImageFolder(os.path.join(args.data_dir, "val"), transform=val_tf)

    print(f"Classes: {train_ds.classes}")
    print(f"Train samples: {len(train_ds)} | Val samples: {len(val_ds)}")

    sampler = make_weighted_sampler(train_ds)
    train_loader = DataLoader(train_ds, batch_size=args.batch_size, sampler=sampler,
                              num_workers=4, pin_memory=True)
    val_loader = DataLoader(val_ds, batch_size=args.batch_size, shuffle=False,
                            num_workers=4, pin_memory=True)

    model = build_model(args.arch, num_classes=len(train_ds.classes))
    model = model.to(device)

    # Label smoothing loss
    criterion = nn.CrossEntropyLoss(label_smoothing=0.1)
    optimizer = torch.optim.AdamW(model.parameters(), lr=args.lr, weight_decay=1e-4)

    # Warmup + cosine annealing
    total_steps = args.epochs * len(train_loader)
    warmup_steps = 3 * len(train_loader)

    def lr_lambda(step):
        if step < warmup_steps:
            return step / warmup_steps
        progress = (step - warmup_steps) / (total_steps - warmup_steps)
        return 0.5 * (1 + np.cos(np.pi * progress))

    scheduler = torch.optim.lr_scheduler.LambdaLR(optimizer, lr_lambda)

    scaler = torch.cuda.amp.GradScaler(enabled=(device.type == "cuda"))

    best_val_acc = 0.0
    patience_counter = 0

    for epoch in range(1, args.epochs + 1):
        model.train()
        train_loss, train_correct, n = 0, 0, 0
        t0 = time.time()

        for imgs, labels in train_loader:
            imgs, labels = imgs.to(device), labels.to(device)

            # Mixup
            if args.mixup_alpha > 0:
                imgs, y_a, y_b, lam = mixup_data(imgs, labels, args.mixup_alpha)

            optimizer.zero_grad()
            with torch.cuda.amp.autocast(enabled=(device.type == "cuda")):
                logits = model(imgs)
                if args.mixup_alpha > 0:
                    loss = mixup_criterion(criterion, logits, y_a, y_b, lam)
                else:
                    loss = criterion(logits, labels)

            scaler.scale(loss).backward()
            scaler.unscale_(optimizer)
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0) # type: ignore
            scaler.step(optimizer)
            scaler.update()
            scheduler.step()

            train_loss += loss.item() * imgs.size(0)
            preds = logits.argmax(dim=1)
            train_correct += (preds == labels).sum().item()
            n += imgs.size(0)

        train_acc = train_correct / n
        avg_loss = train_loss / n

        # Validation
        model.eval()
        val_correct, val_n = 0, 0
        all_preds = []
        all_targets = []
        with torch.no_grad():
            for imgs, labels in val_loader:
                imgs, labels = imgs.to(device), labels.to(device)
                logits = model(imgs)
                preds = logits.argmax(1)
                val_correct += (preds == labels).sum().item()
                val_n += imgs.size(0)
                all_preds.extend(preds.cpu().numpy())
                all_targets.extend(labels.cpu().numpy())

        val_acc = val_correct / val_n
        val_f1 = f1_score(all_targets, all_preds, average="weighted")
        elapsed = time.time() - t0
        lr_now = scheduler.get_last_lr()[0]

        print(
            f"Epoch [{epoch:02d}/{args.epochs}] "
            f"loss={avg_loss:.4f} train_acc={train_acc:.4f} "
            f"val_acc={val_acc:.4f} val_f1={val_f1:.4f} lr={lr_now:.6f} time={elapsed:.1f}s"
        )

        if val_acc > best_val_acc:
            best_val_acc = val_acc
            patience_counter = 0
            torch.save(model.state_dict(), args.output)
            print(f"  ✅ Saved best model → {args.output} (val_acc={val_acc:.4f})")
        else:
            patience_counter += 1
            if patience_counter >= args.patience:
                print(f"Early stopping at epoch {epoch}. Best val_acc={best_val_acc:.4f}")
                break

    print(f"\n🏆 Training done. Best val accuracy: {best_val_acc:.4f}")
    
    # Reload best model for final metrics
    model.load_state_dict(torch.load(args.output, map_location=device, weights_only=True))
    model.eval()
    all_preds, all_targets = [], []
    with torch.no_grad():
        for imgs, labels in val_loader:
            imgs, labels = imgs.to(device), labels.to(device)
            preds = model(imgs).argmax(1)
            all_preds.extend(preds.cpu().numpy())
            all_targets.extend(labels.cpu().numpy())
            
    print("\n📊 Final Classification Report:")
    print(classification_report(all_targets, all_preds, target_names=train_ds.classes, zero_division=0))
    print("\nConfusion Matrix:")
    print(confusion_matrix(all_targets, all_preds))
    print(f"Model saved to: {args.output}")


# ── CLI ────────────────────────────────────────────────────────────────────────

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Train crop/stage/disease classifier")
    parser.add_argument("--task",         required=True, choices=["crop", "stage", "disease"])
    parser.add_argument("--data_dir",     required=True, help="Path to dataset (must have train/ and val/ subfolders)")
    parser.add_argument("--output",       required=True, help="Output .pth file path")
    parser.add_argument("--arch",         type=str, default="efficientnet_b2", choices=["resnet18", "resnet50", "efficientnet_b0", "efficientnet_b2", "mobilenet_v3"])
    parser.add_argument("--epochs",       type=int, default=40)
    parser.add_argument("--batch_size",   type=int, default=32)
    parser.add_argument("--lr",           type=float, default=3e-4)
    parser.add_argument("--mixup_alpha",  type=float, default=0.4, help="Set 0 to disable Mixup")
    parser.add_argument("--patience",     type=int, default=10, help="Early stopping patience")
    args = parser.parse_args()

    os.makedirs(os.path.dirname(args.output) or ".", exist_ok=True)
    train(args)

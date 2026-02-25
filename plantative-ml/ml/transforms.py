"""
transforms.py – Production-grade transforms + Test-Time Augmentation (TTA).
TTA boosts accuracy by ~2–4% — great for hackathon demo accuracy.
"""

from torchvision import transforms
from PIL import Image
import torch

# ── Standard inference transform ──────────────────────────────────────────────
INFER_TRANSFORM = transforms.Compose([
    transforms.Resize(256),
    transforms.CenterCrop(224),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406],
                         std=[0.229, 0.224, 0.225]),
])

# ── TTA variants (5-crop + horizontal flip augmentations) ─────────────────────
TTA_TRANSFORMS = [
    # Original
    transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ]),
    # Horizontal flip
    transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.RandomHorizontalFlip(p=1.0),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ]),
    # Slightly larger crop
    transforms.Compose([
        transforms.Resize(280),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ]),
    # Brightness jitter (simulates field lighting)
    transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ColorJitter(brightness=0.1),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ]),
    # Top-left crop
    transforms.Compose([
        transforms.Resize(256),
        transforms.Pad(16),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ]),
]


def apply_tta(model, pil_image: Image.Image, class_names: list[str], device) -> tuple[str, float, list[float]]:
    """
    Run TTA: average softmax probs across all TTA transforms.
    Returns (label, confidence, all_class_probs).
    """
    all_probs = []

    with torch.no_grad():
        for tfm in TTA_TRANSFORMS:
            x = tfm(pil_image).unsqueeze(0).to(device)
            if device.type == "cuda":
                x = x.half()
            logits = model(x)
            probs = torch.softmax(logits.float(), dim=1)[0]
            all_probs.append(probs)

    avg_probs = torch.stack(all_probs).mean(dim=0)
    conf, idx = torch.max(avg_probs, dim=0)
    label = class_names[idx.item()]
    return label, float(conf.item()), avg_probs.tolist()

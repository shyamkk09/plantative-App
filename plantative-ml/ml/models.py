"""
models.py – Advanced model loaders with EfficientNet + ResNet18 ensemble support.
Hackathon-grade: supports multiple architectures, model registry, and GPU half-precision.
"""

import os
import torch
import torch.nn as nn
from torchvision import models
from typing import Literal

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

ArchType = Literal["resnet18", "resnet50", "efficientnet_b0", "efficientnet_b2", "mobilenet_v3"]


def build_model(arch: ArchType, num_classes: int) -> nn.Module:
    """Build a model head with pretrained backbone, final layer replaced."""
    if arch == "resnet18":
        m = models.resnet18(weights=None)
        m.fc = nn.Linear(m.fc.in_features, num_classes)

    elif arch == "resnet50":
        m = models.resnet50(weights=None)
        m.fc = nn.Sequential(
            nn.Dropout(0.3),
            nn.Linear(m.fc.in_features, num_classes)
        )

    elif arch == "efficientnet_b0":
        m = models.efficientnet_b0(weights=None)
        in_features = m.classifier[1].in_features
        m.classifier = nn.Sequential(
            nn.Dropout(0.3, inplace=True),
            nn.Linear(in_features, num_classes)
        )

    elif arch == "efficientnet_b2":
        m = models.efficientnet_b2(weights=None)
        in_features = m.classifier[1].in_features
        m.classifier = nn.Sequential(
            nn.Dropout(0.3, inplace=True),
            nn.Linear(in_features, num_classes)
        )

    elif arch == "mobilenet_v3":
        m = models.mobilenet_v3_small(weights=None)
        in_features = m.classifier[3].in_features
        m.classifier[3] = nn.Linear(in_features, num_classes)

    else:
        raise ValueError(f"Unknown architecture: {arch}")

    return m


def load_model(path: str, num_classes: int, arch: ArchType = "resnet18") -> nn.Module:
    """Load a trained model checkpoint."""
    if not os.path.isfile(path):
        raise FileNotFoundError(f"Model not found: {path}")

    model = build_model(arch, num_classes)
    state = torch.load(path, map_location=DEVICE)

    # Handle DataParallel-saved checkpoints
    if all(k.startswith("module.") for k in state.keys()):
        state = {k[7:]: v for k, v in state.items()}

    model.load_state_dict(state, strict=True)
    model.to(DEVICE)
    model.eval()

    # FP16 on CUDA for speed
    if DEVICE.type == "cuda":
        model = model.half()

    return model


class EnsembleModel(nn.Module):
    """
    Wraps multiple models and averages their softmax probabilities.
    Use this when you have 2 checkpoints of the same task trained differently.
    """
    def __init__(self, model_list: list[nn.Module]):
        super().__init__()
        self.models = nn.ModuleList(model_list)

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        probs = [torch.softmax(m(x), dim=1) for m in self.models]
        return torch.stack(probs, dim=0).mean(dim=0)

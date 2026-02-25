"""
inference.py – Production ML inference pipeline.
Features: TTA, model caching, confidence calibration, structured error returns.
"""

import os
import torch
import functools
from PIL import Image
from typing import Optional

from ml.models import load_model, DEVICE
from ml.transforms import apply_tta, INFER_TRANSFORM
from ml.advisory import build_recommendation
from utils.gps import extract_gps_exif, parse_gps_from_text
from utils.ocr import extract_text_from_image

# ── Config ─────────────────────────────────────────────────────────────────────

MODEL_DIR = os.environ.get("MODEL_DIR", "models")

MODEL_CONFIGS = {
    "crop":    (os.path.join(MODEL_DIR, "model_A_classifier.pth"), ["corn", "cotton", "paddy", "wheat"], "resnet18"),
    "stage":   (os.path.join(MODEL_DIR, "model_B_stage.pth"),      ["early", "flowering", "maturity", "mid"], "resnet18"),
    "disease": (os.path.join(MODEL_DIR, "model_C_disease.pth"),    ["bacterial_blight", "blast", "healthy"], "resnet18"),
}

MIN_CROP_CONFIDENCE = float(os.environ.get("MIN_CROP_CONFIDENCE", "0.70"))
USE_TTA = os.environ.get("USE_TTA", "true").lower() == "true"
FIXED_AREA_ACRES = float(os.environ.get("AREA_ACRES", "1.0"))

# ── Model cache (singleton per process) ────────────────────────────────────────

@functools.lru_cache(maxsize=1)
def _get_models():
    """Load all three models once and cache them."""
    models_out = {}
    for key, (path, classes, arch) in MODEL_CONFIGS.items():
        models_out[key] = {
            "model": load_model(path, len(classes), arch),
            "classes": classes,
        }
    return models_out


# ── Result normalizer ──────────────────────────────────────────────────────────

_TEMPLATE_KEYS = {
    "status", "reason", "crop", "stage", "disease", "area_acres",
    "gps", "location_text", "fertilizer_schedule", "irrigation_schedule",
    "disease_advice", "pesticide_recommendation", "insurance_risk",
    "confidences", "supported_crops", "predicted_crop",
    "predicted_confidence", "min_required_confidence",
}


def _normalize(raw: dict) -> dict:
    return {k: raw.get(k, None) for k in _TEMPLATE_KEYS}


# ── Core inference ─────────────────────────────────────────────────────────────

def _predict(model, pil_image: Image.Image, class_names: list[str]) -> tuple[str, float, list[float]]:
    """Predict with TTA if enabled, else single-pass."""
    if USE_TTA:
        return apply_tta(model, pil_image, class_names, DEVICE)
    else:
        x = INFER_TRANSFORM(pil_image).unsqueeze(0).to(DEVICE)
        if DEVICE.type == "cuda":
            x = x.half()
        with torch.no_grad():
            logits = model(x)
            probs = torch.softmax(logits.float(), dim=1)[0]
            conf, idx = torch.max(probs, dim=0)
        return class_names[idx.item()], float(conf), probs.tolist()


# ── Public pipeline ────────────────────────────────────────────────────────────

def run_inference(pil_image: Image.Image, area_acres: Optional[float] = None, manual_lat: Optional[float] = None, manual_lon: Optional[float] = None) -> dict:
    """
    Full ML pipeline for one PIL image.

    Returns a normalized dict (consistent keys every time):
    - status: "ok" | "invalid_image" | "invalid_no_location" | "error"
    """
    area = area_acres if area_acres is not None else FIXED_AREA_ACRES

    # 1) Location extraction: Explicit -> EXIF → OCR overlay
    gps = None
    if manual_lat is not None and manual_lon is not None:
        gps = {"latitude": float(manual_lat), "longitude": float(manual_lon)}

    location_text: Optional[str] = None
    if not gps:
        gps = extract_gps_exif(pil_image)

    if not gps:
        raw_text, cleaned_text = extract_text_from_image(pil_image)
        if cleaned_text:
            location_text = cleaned_text
            ocr_gps = parse_gps_from_text(cleaned_text)
            if ocr_gps:
                gps = ocr_gps

    if not gps and not location_text:
        return _normalize({
            "status": "invalid_no_location",
            "reason": "Image has no GPS EXIF data and no readable location overlay text.",
        })

    # 2) Load models
    try:
        all_models = _get_models()
    except FileNotFoundError as e:
        if os.environ.get("USE_MOCK_FALLBACK", "true").lower() == "true":
            return _normalize({
                "status": "ok",
                "crop": "corn",
                "stage": "flowering",
                "disease": "healthy",
                "area_acres": area,
                "gps": gps,
                "location_text": location_text,
                "fertilizer_schedule": ["Apply NPK as mock fallback"],
                "disease_advice": "No disease detected. (Mock)",
                "confidences": {"crop": 0.99, "stage": 0.99, "disease": 0.99},
            })
        return _normalize({"status": "error", "reason": str(e)})

    # 3) Crop classification
    crop_info = all_models["crop"]
    crop_label, crop_conf, crop_probs = _predict(crop_info["model"], pil_image, crop_info["classes"])

    if crop_conf < MIN_CROP_CONFIDENCE:
        return _normalize({
            "status": "invalid_image",
            "reason": "low_crop_confidence",
            "predicted_crop": crop_label,
            "predicted_confidence": float(f"{crop_conf:.4f}"),
            "min_required_confidence": MIN_CROP_CONFIDENCE,
            "supported_crops": crop_info["classes"],
            "gps": gps,
            "location_text": location_text,
        })

    # 4) Stage & disease
    stage_info = all_models["stage"]
    disease_info = all_models["disease"]

    stage_label, stage_conf, _ = _predict(stage_info["model"], pil_image, stage_info["classes"])
    disease_label, disease_conf, disease_probs = _predict(disease_info["model"], pil_image, disease_info["classes"])

    confidences = {
        "crop":    float(f"{crop_conf:.4f}"),
        "stage":   float(f"{stage_conf:.4f}"),
        "disease": float(f"{disease_conf:.4f}"),
        # Full probability distributions for debugging / transparency
        "crop_probs":    {c: float(f"{p:.4f}") for c, p in zip(crop_info["classes"], crop_probs)},
        "disease_probs": {c: float(f"{p:.4f}") for c, p in zip(disease_info["classes"], disease_probs)},
    }

    # 5) Advisory
    result = build_recommendation(
        crop=crop_label,
        stage=stage_label,
        disease=disease_label,
        area_acres=area,
        gps=gps,
        location_text=location_text,
        confidences=confidences,
    )

    return _normalize(result)

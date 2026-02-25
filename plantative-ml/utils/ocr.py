"""
ocr.py – OCR with image preprocessing for better accuracy on GPS overlay text.
"""

import re
from typing import Optional, Tuple
from PIL import Image, ImageFilter, ImageEnhance
import pytesseract

# Windows path – ignored on Linux/Mac
try:
    pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"
except Exception:
    pass


def _preprocess_for_ocr(strip: Image.Image) -> Image.Image:
    """Sharpen + increase contrast to improve OCR on photo overlays."""
    strip = strip.convert("L")  # grayscale
    strip = strip.filter(ImageFilter.SHARPEN)
    strip = ImageEnhance.Contrast(strip).enhance(2.5)
    strip = strip.resize((strip.width * 2, strip.height * 2), Image.LANCZOS)
    return strip


def extract_text_from_image(img: Image.Image) -> Tuple[Optional[str], Optional[str]]:
    """
    Run OCR on bottom 25% of image (GPS overlay area).
    Returns (raw_text, cleaned_text) or (None, None) if no useful text found.
    """
    w, h = img.size
    strip = img.crop((0, int(h * 0.75), w, h))
    processed = _preprocess_for_ocr(strip)

    try:
        raw = pytesseract.image_to_string(processed, lang="eng", config="--psm 6")
    except Exception:
        # tesseract not available (e.g., running headless server without tesseract)
        return None, None

    cleaned = " ".join(raw.split())
    if len(cleaned) < 8:
        return None, None

    location_signals = ["india", "lat", "long", "gps", "°", "village",
                        "district", "taluk", "tamil", "state", ","]
    if not any(s in cleaned.lower() for s in location_signals):
        return None, None

    return raw, cleaned
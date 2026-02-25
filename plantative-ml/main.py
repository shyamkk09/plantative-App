"""
main.py – Hackathon-grade FastAPI server.
Endpoints: /health, /predict, /predict/batch, /predict/crop, /recommendations
"""

import io
import time
import logging
import base64
from typing import Optional

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError
from gtts import gTTS

from ml.inference import run_inference
from ml.advisory import summarize_text

# ── Logging ────────────────────────────────────────────────────────────────────
logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
logger = logging.getLogger("plantative")

# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Plantative ML API",
    description="AI-powered crop disease detection, stage classification, and agricultural advisory.",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],     # lock down to your frontend URL in production
    allow_methods=["*"],
    allow_headers=["*"],
)

MAX_FILE_SIZE_MB = 10


# ── Helpers ────────────────────────────────────────────────────────────────────

def _read_image(file_bytes: bytes) -> Image.Image:
    try:
        img = Image.open(io.BytesIO(file_bytes))
        # Preserve EXIF by not converting before GPS extraction
        return img
    except UnidentifiedImageError:
        raise HTTPException(status_code=400, detail="Uploaded file is not a valid image.")


def _check_size(file_bytes: bytes):
    mb = len(file_bytes) / (1024 * 1024)
    if mb > MAX_FILE_SIZE_MB:
        raise HTTPException(status_code=413, detail=f"File too large ({mb:.1f} MB). Max is {MAX_FILE_SIZE_MB} MB.")


# ── Routes ─────────────────────────────────────────────────────────────────────

@app.get("/health", tags=["System"])
def health():
    """Basic liveness check."""
    return {"status": "ok", "version": "2.0.0"}


@app.post("/predict", tags=["Inference"])
@app.post("/predict/crop", tags=["Inference"]) # Alias endpoint for legacy backends
async def predict(
    file: UploadFile = File(..., description="Geotagged crop image (JPG/PNG)"),
    area_acres: Optional[float] = Form(default=1.0, ge=0.01, le=10000),
    include_tts: bool = Form(default=True, description="Generate audio for the result"),
    latitude: Optional[float] = Form(default=None),
    longitude: Optional[float] = Form(default=None)
):
    """
    Run full ML inference on a single crop image.

    - **file**: JPG/PNG, ideally with GPS EXIF or GPS overlay text
    - **area_acres**: Field area for pesticide dosage calculation (default 1.0)
    - **include_tts**: Set true to generate base64 mp3 audio summary

    Returns structured JSON with crop, stage, disease, advisory, and insurance risk.
    """
    t0 = time.perf_counter()
    raw = await file.read()
    _check_size(raw)

    pil_img = _read_image(raw)
    logger.info(f"Received image: {file.filename}, size={pil_img.size}, area={area_acres}")

    result = run_inference(pil_img, area_acres=area_acres, manual_lat=latitude, manual_lon=longitude)
    
    if include_tts and result.get("status") == "ok":
        try:
            summary = summarize_text(result)
            tts = gTTS(text=summary, lang='en')
            audio_fp = io.BytesIO()
            tts.write_to_fp(audio_fp)
            audio_fp.seek(0)
            result["audio_base64"] = base64.b64encode(audio_fp.read()).decode("utf-8")
        except Exception as e:
            logger.error(f"TTS generation failed: {e}")
            result["audio_base64"] = None

    elapsed_ms = round((time.perf_counter() - t0) * 1000, 1)
    result["inference_ms"] = elapsed_ms
    logger.info(f"Inference done in {elapsed_ms}ms | status={result.get('status')}")

    status_code = 200 if result.get("status") == "ok" else 422
    return JSONResponse(content=result, status_code=status_code)

@app.post("/recommendations", tags=["Inference"])
async def recommendations(
    crop: str = Form(...),
    stage: str = Form(...),
    disease: str = Form(...),
    area_acres: Optional[float] = Form(default=1.0),
):
    from ml.advisory import build_recommendation
    result = build_recommendation(
        crop=crop,
        stage=stage,
        disease=disease,
        area_acres=area_acres,
        gps=None,
        location_text=None,
        confidences=None,
    )
    return JSONResponse(content=result, status_code=200)

@app.post("/predict/batch", tags=["Inference"])
async def predict_batch(
    files: list[UploadFile] = File(..., description="Multiple crop images"),
    area_acres: Optional[float] = Form(default=1.0),
    include_tts: bool = Form(default=False),
    latitude: Optional[float] = Form(default=None),
    longitude: Optional[float] = Form(default=None)
):
    """
    Run inference on up to 10 images in one call.
    Returns a list of results in the same order as uploaded files.
    """
    if len(files) > 10:
        raise HTTPException(status_code=400, detail="Max 10 images per batch.")

    results = []
    for f in files:
        raw = await f.read()
        try:
            _check_size(raw)
            pil_img = _read_image(raw)
            res = run_inference(pil_img, area_acres=area_acres, manual_lat=latitude, manual_lon=longitude)
            
            if include_tts and res.get("status") == "ok":
                try:
                    summary = summarize_text(res)
                    tts = gTTS(text=summary, lang='en')
                    audio_fp = io.BytesIO()
                    tts.write_to_fp(audio_fp)
                    audio_fp.seek(0)
                    res["audio_base64"] = base64.b64encode(audio_fp.read()).decode("utf-8")
                except Exception as e:
                    logger.error(f"TTS generation failed: {e}")
                    res["audio_base64"] = None
                    
        except HTTPException as e:
            res = {"status": "error", "reason": e.detail, "filename": f.filename}
        res["filename"] = f.filename
        results.append(res)

    return JSONResponse(content={"count": len(results), "results": results})

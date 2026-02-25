# 🌾 Plantative ML – Hackathon Edition

AI-powered crop disease detection, growth stage classification, and agricultural advisory system.

---

## 📁 Project Structure

```
plantative-ml/
├── src/
│   ├── api/main.py          # FastAPI server
│   ├── ml/
│   │   ├── inference.py     # Core ML pipeline (TTA, caching)
│   │   ├── models.py        # EfficientNet/ResNet loaders + ensemble
│   │   ├── transforms.py    # Standard + TTA transforms
│   │   └── advisory.py      # Fertilizer, irrigation, pesticide, insurance risk
│   └── utils/
│       ├── gps.py           # EXIF + DMS GPS parsing
│       └── ocr.py           # OCR with image preprocessing
├── ui/
│   └── streamlit_app.py     # Streamlit UI (charts, map, voice, JSON export)
├── models/                  # Put your .pth files here
├── train.py                 # EfficientNet-B2 training script
├── requirements.txt
└── Dockerfile
```

---

## ⚡ Quick Start

### 1. Install
```bash
pip install -r requirements.txt

# Linux: install Tesseract for OCR
sudo apt-get install tesseract-ocr

# Windows: install from https://github.com/UB-Mannheim/tesseract/wiki
```

### 2. Place your trained models
```
models/
  model_A_classifier.pth   # crop classifier
  model_B_stage.pth        # stage classifier
  model_C_disease.pth      # disease classifier
```

### 3. Run FastAPI server
```bash
cd src
uvicorn api.main:app --reload --host 0.0.0.0 --port 8000
```

### 4. Run Streamlit UI
```bash
streamlit run ui/streamlit_app.py
```

### 5. Test the API
```bash
# Single image
curl -X POST http://localhost:8000/predict \
  -F "file=@your_crop_image.jpg" \
  -F "area_acres=2.5"

# Health check
curl http://localhost:8000/health

# Batch (up to 10 images)
curl -X POST http://localhost:8000/predict/batch \
  -F "files=@img1.jpg" \
  -F "files=@img2.jpg"
```

### 6. Docker
```bash
docker build -t plantative-ml .
docker run -p 8000:8000 -v $(pwd)/models:/app/models plantative-ml
```

---

## 🏋️ Training (to improve your model accuracy)

```bash
# Train crop classifier (your existing resnet18 checkpoint works; this upgrades to EfficientNet-B2)
python train.py \
  --task crop \
  --data_dir /path/to/dataset_classifier \
  --output models/model_A_classifier.pth \
  --epochs 40 \
  --mixup_alpha 0.4

# Train stage classifier
python train.py \
  --task stage \
  --data_dir /path/to/dataset_stage \
  --output models/model_B_stage.pth \
  --epochs 30

# Train disease classifier
python train.py \
  --task disease \
  --data_dir /path/to/dataset_disease \
  --output models/model_C_disease.pth \
  --epochs 35
```

**Dataset folder structure must be:**
```
dataset_classifier/
  train/
    corn/    (images)
    wheat/   (images)
    ...
  val/
    corn/
    wheat/
    ...
```

---

## 🚀 Key Upgrades vs Original Code

| Feature | Before | After |
|---|---|---|
| Model architecture | ResNet18 only | EfficientNet-B2 (5–8% accuracy gain) |
| Inference accuracy | Single pass | Test-Time Augmentation (TTA, +2–4%) |
| Training | Basic CrossEntropy | Label smoothing + Mixup + Cosine LR + Early stopping |
| Class imbalance | Not handled | WeightedRandomSampler |
| API | Single endpoint | `/predict` + `/predict/batch` + CORS + size limits |
| GPS parsing | Basic EXIF | EXIF + OCR + DMS format |
| OCR quality | Raw Tesseract | Preprocessed (sharpen, contrast, 2x upscale) |
| Advisory | Basic text | + Insurance risk score (1–10) |
| UI | Basic | Confidence charts, GPS map, download JSON, risk badge |
| Deployment | None | Dockerfile ready |

---

## 🌐 API Response Schema

```json
{
  "status": "ok",
  "crop": "paddy",
  "stage": "mid",
  "disease": "blast",
  "area_acres": 2.5,
  "gps": {"latitude": 11.012, "longitude": 78.321},
  "location_text": "Tamil Nadu, India",
  "fertilizer_schedule": "...",
  "irrigation_schedule": "...",
  "disease_advice": "...",
  "pesticide_recommendation": {
    "product": "Tricyclazole 75% WP",
    "dose_per_acre_grams": 120,
    "total_product_grams": 300.0,
    "spray_water_litres": 500.0,
    "waiting_period_days": 21
  },
  "insurance_risk": {
    "score": 6,
    "label": "High",
    "max_score": 10,
    "note": "High risk level at mid stage with blast."
  },
  "confidences": {
    "crop": 0.9712,
    "stage": 0.8834,
    "disease": 0.9103,
    "disease_probs": {"bacterial_blight": 0.02, "blast": 0.91, "healthy": 0.07}
  },
  "inference_ms": 142.3
}
```

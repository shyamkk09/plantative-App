FROM python:3.11-slim

# System deps: tesseract for OCR
RUN apt-get update && apt-get install -y \
    tesseract-ocr \
    libglib2.0-0 \
    libgl1-mesa-glx \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY models/ ./models/
COPY src/ ./src/

WORKDIR /app/src

ENV MODEL_DIR=/app/models
ENV USE_TTA=true
ENV MIN_CROP_CONFIDENCE=0.70
ENV AREA_ACRES=1.0

EXPOSE 8000

CMD ["uvicorn", "api.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]

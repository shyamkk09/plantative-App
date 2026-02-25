# Plantative AI 🌱
> AI-Powered Crop Health Management & Advisory Platform

Plantative AI is a comprehensive agricultural technology platform connecting farmers, AI-powered diagnostics, and agricultural officers to streamline crop management and risk assessment.

## 🚀 Project Overview
The platform consists of three main components:
1. **Frontend (`plantative-mobile`)**: React Native (Expo) mobile application supporting dual-roles (Farmers & Officers).
2. **Backend (`plantative-server`)**: Node.js & Express REST API handling database records, auth, OTP generation, and linking multiple tools.
3. **ML Service (`plantative-ml`)**: Python FastAPI microservice providing computer vision inferences (crop detection, disease classification, advisory generation).

---

## 📂 Repository Structure

```text
c:\Plantative-AI\
│
├── plantative-mobile/   # Expo React Native App
├── plantative-server/   # Node.js + MongoDB + Redis Backend API
└── plantative-ml/       # Python FastAPI ML Microservice
```

---

## 🛠️ Setup & Run Instructions

### 1. Database & External APIs
Ensure you have the following services up:
- **MongoDB Atlas** (Make sure your current IP address is whitelisted in Atlas!)
- **Redis** Defaults to `localhost:6379` (Can be disabled by setting `REDIS_ENABLED=false` in `.env`)
- **Cloudinary** (For image hosting)

### 2. Backend Server (`plantative-server`)
```bash
cd plantative-server
npm install
npm run dev
```
> Runs locally on `http://localhost:5000`

### 3. ML Service (`plantative-ml`)
```bash
cd plantative-ml
python -m venv venv
# Windows: venv\\Scripts\\activate | Mac/Linux: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```
> Runs locally on `http://localhost:8000`. By default, it runs in Mock Fallback mode if `USE_MOCK_FALLBACK=true` and `.pth` models are missing.

### 4. Mobile App (`plantative-mobile`)
```bash
cd plantative-mobile
npm install
npx expo start
```
> Press `w` to run in web browser, or use Expo Go on your physical device.

---

## 🧑‍🌾 Dual-Role Architecture

### Farmers
- **Login**: Mobile Number + 6-Digit OTP.
- **Features**: Dashboard, Scan Crops via Camera/Gallery, View complete scan history and AI-driven agricultural advisory.

### Agricultural Officers
- **Login**: Email + Password
- **Features**: Dashboard overview, List of all farmer reports, Verification of severe cases.

---

## 🧠 Machine Learning Engine
- Written in Python & FastApi.
- Exposes endpoints like `/predict`, `/predict/crop`, and `/recommendations`.
- Features Test Time Augmentation (TTA), Confidence verification thresholds, and EXIF GPS reading.
- Easily export models to production TorchScript by running `python export_model.py`.

*Happy farming with Plantative!* 🌾

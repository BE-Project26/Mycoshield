# MycoShield

**MycoShield** is an AI-powered visual image screening platform for oyster mushroom health and contamination detection.

## Architecture

- **`frontend/`** — React 18, TypeScript, Vite, Tailwind CSS, Lucide Icons, Recharts
- **`backend/`** — Node.js, Express 5, MongoDB & Mongoose, JWT (`httpOnly` cookies), bcryptjs, Multer, Zod
- **`ai-service/`** — Python FastAPI inference service supporting ONNX (`.onnx`), PyTorch TorchScript (`.pt`/`.pth`), and Keras (`.keras`/`.h5`) models

## Detection Categories (8 Visual Classes)

1. `Healthy White`
2. `Creamy / Off-White`
3. `Green Contamination`
4. `Pink Contamination`
5. `Yellow Abnormality`
6. `Brown Blotch`
7. `Possible Insect Infestation`
8. `No / Abnormal Growth`

> **Important:** MycoShield never generates fake or random predictions. Trained model weights must be placed in `ai-service/model/` and `INFERENCE_URL` configured in `backend/.env` for live AI screening.

## Setup & Run

### 1. Backend (`backend/`)
```bash
cd backend
npm install
npm run dev
```
Promote a registered user to admin:
```bash
npm run set-admin -- user@example.com
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:4000`.

### 3. Python AI Service (`ai-service/`)
```bash
cd ai-service
python -m venv .venv
# Windows:
.venv\Scripts\pip install -r requirements.txt
# Also install your model runtime (e.g., onnxruntime, torch, or tensorflow)
.venv\Scripts\uvicorn app.main:app --host 127.0.0.1 --port 8000
```
Set `INFERENCE_URL=http://127.0.0.1:8000/predict` in `backend/.env` once model weights are placed in `ai-service/model/`.

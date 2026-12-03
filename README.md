# MycoShield

**MycoShield – Intelligent Oyster Mushroom Health & Contamination Detection**

MycoShield is an AI-powered, image-based screening platform designed to identify visible health conditions and possible contamination in oyster mushrooms. Users can upload mushroom images through a web application, and the system is designed to return a predicted category and confidence score using a trained image-classification model.

> **Project scope:** MycoShield uses camera images only. It does not use IoT devices, environmental sensors, temperature or humidity monitoring, or gas sensors.

## 1. Project Architecture

The project is organized into four main directories:

| Directory | Technology | Purpose |
|---|---|---|
| `frontend/` | React, TypeScript, Vite | User interface and dashboards |
| `backend/` | Node.js, Express, MongoDB, Mongoose | Authentication, user management, screening records and API |
| `ai-service/` | Python, FastAPI, NumPy, Pillow | Image preprocessing and model inference |
| `dataset/` | Python | Dataset preparation and annotation utilities |

### System communication

1. The user uploads an oyster mushroom image through the frontend.
2. The frontend sends the request to the backend.
3. The backend handles authentication, image upload and screening requests.
4. The backend forwards the image to the Python AI service.
5. The AI service processes the image and returns the model prediction.
6. The backend stores the screening result and returns it to the frontend.

## 2. Detection Categories

The project defines eight visual classification categories:

1. Healthy White
2. Creamy / Off-White
3. Green Contamination
4. Pink Contamination
5. Yellow Abnormality
6. Brown Blotch
7. Possible Insect Infestation
8. No / Abnormal Growth

**Important:** These are the project's target classes. They are not a claim that all classes have already been trained or validated by an expert.

## 3. Prerequisites

Install the following before running the project:

- Node.js 20 or newer
- npm
- Python 3.10 or newer
- MongoDB running locally, or a MongoDB Atlas connection
- Git

A compatible trained model and its machine-learning runtime are additionally required for actual AI predictions.

## 4. Clone the Repository

Clone the `Practice` branch:

```bash
git clone -b Practice https://github.com/BE-Project26/Mycoshield.git
cd Mycoshield
```

## 5. Backend Setup

Open a terminal in the project directory:

```bash
cd backend
npm install
```

Create your local environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
notepad .env
```

Configure the values in `backend/.env`:

```env
MONGO_URI=mongodb://127.0.0.1:27017/mycoshield
PORT=4000
NODE_ENV=development
UPLOAD_DIR=uploads
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
INFERENCE_URL=http://127.0.0.1:8000/predict
LOW_CONFIDENCE_THRESHOLD=65
ADMIN_EMAILS=
```

Configuration notes:

- `MONGO_URI`: Your local MongoDB URI or private Atlas connection string.
- `JWT_SECRET`: Replace with a strong, private secret of at least 32 characters.
- `INFERENCE_URL`: The Python AI service prediction endpoint.
- `ADMIN_EMAILS`: Optional comma-separated list of administrator email addresses.

Never commit your actual `.env` file or share database credentials.

Start the backend:

```bash
npm run dev
```

The backend runs at:

`http://localhost:4000`

## 6. Frontend Setup

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the application:

`http://localhost:5173`

The Vite development server proxies `/api` requests to the backend at `http://localhost:4000`.

## 7. Python AI Service Setup

Open a third terminal:

```bash
cd ai-service
python -m venv .venv
```

Install the Python requirements:

**Windows PowerShell:**

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

Create the local environment file:

```powershell
Copy-Item .env.example .env
```

The default model configuration expects:

```text
ai-service/model/mycoshield_model.onnx
```

For an ONNX model, install its runtime:

```powershell
.\.venv\Scripts\python.exe -m pip install onnxruntime
```

For PyTorch or Keras models, install the compatible runtime instead.

Start the inference service:

```powershell
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --env-file .env
```

Useful endpoints:

- Health: `http://127.0.0.1:8000/health`
- API documentation: `http://127.0.0.1:8000/docs`
- Prediction: `http://127.0.0.1:8000/predict`

The service uses the eight configured classes and expects the model's output to match the configured class order.

## 8. Model and Dataset Notes

The repository contains the AI service code and dataset-management utilities, but it does not include the original image datasets, annotation CSVs, or trained model weights.

Before enabling actual predictions:

1. Prepare and verify the training dataset.
2. Train and evaluate the eight-class image-classification model.
3. Export the model in a supported format.
4. Place the model file in `ai-service/model/`.
5. Configure `MODEL_PATH` and the appropriate `MODEL_FRAMEWORK` in `ai-service/.env`.
6. Ensure the model's input preprocessing matches the inference service.
7. Start the AI service and verify its `/health` endpoint reports that the model is loaded.

Supported model formats:

- ONNX (`.onnx`)
- PyTorch TorchScript (`.pt`, `.pth`)
- Keras (`.keras`, `.h5`)

**The application does not generate random or fabricated predictions.** If the model is missing, incompatible, or unavailable, the inference service reports that it cannot perform screening.

## 9. Administrator Setup

First, register a user through the application.

Then, from the backend directory, run:

```bash
npm run set-admin -- user@example.com
```

Replace the example email with the registered user's email address.

## 10. Security and Repository Guidelines

The following local files and directories are intentionally excluded from Git:

- `.env` and other private environment files
- `node_modules/`
- Python virtual environments
- Dataset images and annotation CSV files
- Uploaded user images
- Trained model weights and checkpoints
- Build output and local IDE files

Use `.env.example` files as templates. Never commit real credentials, private datasets, or user-uploaded images.

## 11. Development Status

MycoShield is under active development.

The repository currently provides the frontend, backend, AI inference API structure, and dataset annotation utilities. Actual AI screening depends on completing model training, supplying compatible model weights, and configuring the inference service.

---

**Repository:** https://github.com/BE-Project26/Mycoshield

**Development branch:** `Practice`
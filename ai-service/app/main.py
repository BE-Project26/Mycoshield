from fastapi import FastAPI, File, HTTPException, UploadFile
from .labels import CANONICAL_CLASSES
from .predictor import InvalidImageError, ModelUnavailableError, MushroomPredictor

app = FastAPI(title="MycoShield AI Inference Service", version="1.0.0")
predictor = MushroomPredictor()


@app.get("/health")
def health() -> dict:
    return {
        "ok": True,
        "modelLoaded": predictor.is_ready,
        "framework": predictor.framework,
        "classes": CANONICAL_CLASSES,
        "reason": predictor.load_error,
    }


@app.post("/predict")
async def predict(image: UploadFile = File(...)) -> dict:
    if not predictor.is_ready:
        raise HTTPException(
            status_code=503,
            detail=predictor.load_error or "Trained model weights are not loaded in ai-service.",
        )

    image_bytes = await image.read()
    if not image_bytes:
        raise HTTPException(status_code=400, detail="Uploaded image file is empty.")

    try:
        return predictor.predict(image_bytes)
    except InvalidImageError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except ModelUnavailableError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc

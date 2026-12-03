import importlib
import io
from pathlib import Path
from typing import Any
import numpy as np
from PIL import Image, UnidentifiedImageError

from .config import (
    IMAGE_SIZE,
    MODEL_FRAMEWORK,
    MODEL_VERSION,
    NORMALIZATION,
    get_model_path,
    load_class_labels,
)


class ModelUnavailableError(RuntimeError):
    """Raised when no trained model weights or compatible runtime are loaded."""


class InvalidImageError(ValueError):
    """Raised when uploaded bytes cannot be decoded as an image."""


def _softmax(logits: np.ndarray) -> np.ndarray:
    shifted = logits - np.max(logits)
    exps = np.exp(shifted)
    return exps / np.sum(exps)


def _preprocess(image_bytes: bytes, channels_first: bool) -> np.ndarray:
    try:
        img = Image.open(io.BytesIO(image_bytes)).convert("RGB")
    except (UnidentifiedImageError, OSError) as exc:
        raise InvalidImageError("Uploaded file could not be decoded as a valid image.") from exc

    img = img.resize((IMAGE_SIZE, IMAGE_SIZE), Image.Resampling.BILINEAR)
    arr = np.asarray(img, dtype=np.float32) / 255.0

    if NORMALIZATION == "imagenet":
        mean = np.array([0.485, 0.456, 0.406], dtype=np.float32)
        std = np.array([0.229, 0.224, 0.225], dtype=np.float32)
        arr = (arr - mean) / std

    if channels_first:
        arr = np.transpose(arr, (2, 0, 1))

    return np.expand_dims(arr, axis=0)


class MushroomPredictor:
    def __init__(self) -> None:
        self.model_path: Path = get_model_path()
        self.labels: list[str] = load_class_labels()
        self.framework: str | None = None
        self.session: Any = None
        self._torch: Any = None
        self.input_name: str | None = None
        self.load_error: str | None = None
        self._load_model()

    def _detect_framework(self) -> str:
        if MODEL_FRAMEWORK != "auto":
            return MODEL_FRAMEWORK
        suffix = self.model_path.suffix.lower()
        if suffix == ".onnx":
            return "onnx"
        if suffix in {".pt", ".pth"}:
            return "pytorch"
        if suffix in {".keras", ".h5"}:
            return "keras"
        raise ModelUnavailableError(
            f"Unsupported model file extension '{suffix}'. Expected .onnx, .pt, .pth, .keras, or .h5."
        )

    def _load_model(self) -> None:
        if not self.model_path.exists():
            self.load_error = (
                f"Trained model weights not found at '{self.model_path}'. "
                "Place a trained model file in ai-service/model/ and set MODEL_PATH."
            )
            return

        try:
            framework = self._detect_framework()
            if framework == "onnx":
                ort = importlib.import_module("onnxruntime")
                self.session = ort.InferenceSession(str(self.model_path), providers=["CPUExecutionProvider"])
                self.input_name = self.session.get_inputs()[0].name
                self.framework = "onnx"
            elif framework == "pytorch":
                torch = importlib.import_module("torch")
                model = torch.jit.load(str(self.model_path), map_location="cpu")
                model.eval()
                self._torch = torch
                self.session = model
                self.framework = "pytorch"
            elif framework == "keras":
                tf = importlib.import_module("tensorflow")
                self.session = tf.keras.models.load_model(str(self.model_path))
                self.framework = "keras"
            else:
                self.load_error = f"Unsupported MODEL_FRAMEWORK '{framework}'."
        except ImportError as exc:
            self.load_error = f"Required ML runtime for '{self.model_path.name}' is not installed: {exc.name}."
        except Exception as exc:  # noqa: BLE001
            self.load_error = f"Failed to load model '{self.model_path.name}': {exc}"

    @property
    def is_ready(self) -> bool:
        return self.session is not None and self.load_error is None

    def predict(self, image_bytes: bytes) -> dict:
        if not self.is_ready:
            raise ModelUnavailableError(self.load_error or "Model is not loaded.")

        if self.framework == "onnx":
            tensor = _preprocess(image_bytes, channels_first=True)
            outputs = self.session.run(None, {self.input_name: tensor})
            raw = np.asarray(outputs[0], dtype=np.float32).squeeze()
        elif self.framework == "pytorch":
            tensor = _preprocess(image_bytes, channels_first=True)
            with self._torch.no_grad():
                logits = self.session(self._torch.from_numpy(tensor))
                raw = logits.detach().cpu().numpy().squeeze().astype(np.float32)
        elif self.framework == "keras":
            tensor = _preprocess(image_bytes, channels_first=False)
            raw = np.asarray(self.session.predict(tensor, verbose=0), dtype=np.float32).squeeze()
        else:
            raise ModelUnavailableError("No supported model framework is loaded.")

        if raw.ndim != 1 or len(raw) != len(self.labels):
            raise ModelUnavailableError(
                f"Model output shape {tuple(raw.shape)} does not match {len(self.labels)} configured class labels."
            )

        is_probabilities = bool(np.all(raw >= 0.0) and np.all(raw <= 1.0) and np.isclose(np.sum(raw), 1.0, atol=1e-2))
        probs = raw if is_probabilities else _softmax(raw)

        ranked_indices = np.argsort(probs)[::-1]
        top_idx = int(ranked_indices[0])
        scores = [
            {"label": self.labels[int(idx)], "value": round(float(probs[int(idx)]) * 100.0, 2)}
            for idx in ranked_indices
        ]

        return {
            "predictedClass": self.labels[top_idx],
            "confidence": round(float(probs[top_idx]) * 100.0, 2),
            "scores": scores,
            "modelVersion": MODEL_VERSION,
        }

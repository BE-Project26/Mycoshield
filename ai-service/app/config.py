import json
import os
from pathlib import Path
from .labels import CANONICAL_CLASSES

BASE_DIR = Path(__file__).resolve().parent.parent


def load_class_labels() -> list[str]:
    raw_path = os.getenv("CLASS_LABELS_PATH", "").strip()
    if not raw_path:
        return list(CANONICAL_CLASSES)
    label_path = Path(raw_path)
    if not label_path.is_absolute():
        label_path = BASE_DIR / label_path
    if not label_path.exists():
        return list(CANONICAL_CLASSES)
    data = json.loads(label_path.read_text(encoding="utf-8"))
    if not isinstance(data, list) or not all(isinstance(item, str) for item in data):
        raise ValueError("class_labels.json must be a JSON array of class name strings.")
    return data


def get_model_path() -> Path:
    raw = os.getenv("MODEL_PATH", "./model/mycoshield_model.onnx").strip()
    path = Path(raw)
    return path if path.is_absolute() else (BASE_DIR / path)


MODEL_FRAMEWORK = os.getenv("MODEL_FRAMEWORK", "auto").strip().lower()
IMAGE_SIZE = int(os.getenv("IMAGE_SIZE", "224"))
NORMALIZATION = os.getenv("NORMALIZATION", "imagenet").strip().lower()
MODEL_VERSION = os.getenv("MODEL_VERSION", "unconfigured").strip()

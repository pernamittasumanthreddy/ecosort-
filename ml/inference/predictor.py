"""Reusable waste classification inference service using trained MobileNetV2 weights."""

from __future__ import annotations

import json
import os
import threading
import time
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Optional, Union

import numpy as np
from PIL import Image

from ml.preprocessing.image_utils import CANONICAL_CLASSES, InvalidImageError, preprocess_for_mobilenetv2

DEFAULT_MODEL_PATH = Path(__file__).resolve().parents[1] / "models" / "ecosort_mobilenetv2.keras"
DEFAULT_INDICES_PATH = Path(__file__).resolve().parents[1] / "models" / "class_indices.json"
DEFAULT_METADATA_PATH = Path(__file__).resolve().parents[1] / "models" / "model_metadata.json"


class ModelUnavailableError(RuntimeError):
    """Raised when the trained classification model cannot be loaded or is missing."""


@dataclass
class PredictionItem:
    category: str
    confidence: float
    percentage: float


@dataclass
class PredictionResult:
    predicted_class: str
    confidence: float
    confidence_percentage: float
    top_predictions: list[dict[str, Any]]
    processing_time_ms: float
    model_version: str


class WasteClassifierService:
    """Thread-safe local ML inference wrapper decoupled from web framework logic."""

    def __init__(
        self,
        model_path: Optional[Union[str, Path]] = None,
        class_indices_path: Optional[Union[str, Path]] = None,
        metadata_path: Optional[Union[str, Path]] = None,
    ) -> None:
        self.model_path = Path(
            model_path or os.getenv("ECOSORT_MODEL_PATH", str(DEFAULT_MODEL_PATH))
        )
        self.class_indices_path = Path(
            class_indices_path
            or os.getenv("ECOSORT_CLASS_INDICES_PATH", str(DEFAULT_INDICES_PATH))
        )
        self.metadata_path = Path(metadata_path or str(DEFAULT_METADATA_PATH))

        self._lock = threading.Lock()
        self._model = None
        self._class_names: list[str] = list(CANONICAL_CLASSES)
        self._model_version: str = "mobilenetv2-v1"
        self._load_error: Optional[str] = None

    def load_model(self, force_reload: bool = False) -> bool:
        """Load the Keras model and class mapping into memory. Returns True if available."""
        with self._lock:
            if self._model is not None and not force_reload:
                return True

            self._load_error = None
            if not self.model_path.exists():
                self._model = None
                self._load_error = (
                    f"Trained model file not found at '{self.model_path}'. "
                    "Run the training pipeline before running classification."
                )
                return False

            try:
                import tensorflow as tf

                self._model = tf.keras.models.load_model(str(self.model_path))

                if self.class_indices_path.exists():
                    with open(self.class_indices_path, "r", encoding="utf-8") as fh:
                        raw_map = json.load(fh)
                    # Support either {"0": "Glass", ...} or {"Glass": 0, ...}
                    if all(str(k).isdigit() for k in raw_map.keys()):
                        ordered = sorted(raw_map.items(), key=lambda kv: int(kv[0]))
                        self._class_names = [v for _, v in ordered]
                    else:
                        ordered = sorted(raw_map.items(), key=lambda kv: int(kv[1]))
                        self._class_names = [k for k, _ in ordered]

                if self.metadata_path.exists():
                    with open(self.metadata_path, "r", encoding="utf-8") as fh:
                        meta = json.load(fh)
                    self._model_version = str(meta.get("version", self._model_version))

                return True
            except Exception as exc:  # noqa: BLE001
                self._model = None
                self._load_error = f"Failed to load ML model: {exc}"
                return False

    def is_available(self) -> bool:
        """Check whether the trained model is loaded or loadable."""
        if self._model is not None:
            return True
        return self.load_model()

    @property
    def load_error(self) -> Optional[str]:
        return self._load_error

    @property
    def model_version(self) -> str:
        return self._model_version

    @property
    def class_names(self) -> list[str]:
        return list(self._class_names)

    def predict(
        self,
        image_source: Union[str, Path, bytes, Image.Image],
        top_k: int = 3,
    ) -> PredictionResult:
        """Run real MobileNetV2 inference on an image and return structured predictions."""
        if not self.is_available() or self._model is None:
            raise ModelUnavailableError(
                self._load_error or "Classification model is currently unavailable."
            )

        start = time.perf_counter()
        batch_tensor = preprocess_for_mobilenetv2(image_source)

        with self._lock:
            probs = self._model.predict(batch_tensor, verbose=0)[0]

        elapsed_ms = round((time.perf_counter() - start) * 1000.0, 2)
        probs = np.asarray(probs, dtype=np.float64)
        prob_sum = float(np.sum(probs))
        if prob_sum > 0:
            probs = probs / prob_sum

        sorted_indices = np.argsort(probs)[::-1]
        k = min(top_k, len(self._class_names), len(sorted_indices))

        top_predictions: list[dict[str, Any]] = []
        for idx in sorted_indices[:k]:
            score = float(probs[idx])
            label = (
                self._class_names[idx]
                if idx < len(self._class_names)
                else f"Class-{idx}"
            )
            top_predictions.append(
                {
                    "category": label,
                    "confidence": round(score, 4),
                    "percentage": round(score * 100.0, 2),
                }
            )

        best = top_predictions[0]
        return PredictionResult(
            predicted_class=best["category"],
            confidence=best["confidence"],
            confidence_percentage=best["percentage"],
            top_predictions=top_predictions,
            processing_time_ms=elapsed_ms,
            model_version=self._model_version,
        )


_default_service: Optional[WasteClassifierService] = None


def get_classifier_service() -> WasteClassifierService:
    """Return a shared singleton instance of WasteClassifierService."""
    global _default_service
    if _default_service is None:
        _default_service = WasteClassifierService()
    return _default_service


__all__ = [
    "WasteClassifierService",
    "PredictionResult",
    "PredictionItem",
    "ModelUnavailableError",
    "InvalidImageError",
    "get_classifier_service",
]

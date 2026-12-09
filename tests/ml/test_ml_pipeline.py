from pathlib import Path

import numpy as np
import pytest
from PIL import Image

from ml.inference.predictor import (
    DEFAULT_MODEL_PATH,
    ModelUnavailableError,
    WasteClassifierService,
)
from ml.preprocessing.image_utils import InvalidImageError, preprocess_for_mobilenetv2


def test_preprocess_for_mobilenetv2_shape_and_range():
    img = Image.new("RGBA", (320, 240), color=(255, 128, 0, 255))
    tensor = preprocess_for_mobilenetv2(img)
    assert tensor.shape == (1, 224, 224, 3)
    assert tensor.dtype == np.float32
    assert float(tensor.min()) >= -1.0
    assert float(tensor.max()) <= 1.0


def test_preprocess_rejects_corrupt_bytes():
    with pytest.raises(InvalidImageError):
        preprocess_for_mobilenetv2(b"not-an-image")


def test_missing_model_raises_unavailable_error(tmp_path: Path):
    svc = WasteClassifierService(model_path=tmp_path / "does_not_exist.keras")
    assert svc.is_available() is False
    img = Image.new("RGB", (224, 224), color=(10, 120, 40))
    with pytest.raises(ModelUnavailableError):
        svc.predict(img)


def test_real_trained_model_inference_if_present():
    if not DEFAULT_MODEL_PATH.exists():
        pytest.skip("Trained MobileNetV2 model not yet generated.")
    svc = WasteClassifierService()
    assert svc.is_available() is True
    img = Image.new("RGB", (224, 224), color=(40, 150, 70))
    result = svc.predict(img, top_k=3)
    assert result.predicted_class in svc.class_names
    assert 0.0 <= result.confidence <= 1.0
    assert len(result.top_predictions) == 3
    assert result.processing_time_ms > 0

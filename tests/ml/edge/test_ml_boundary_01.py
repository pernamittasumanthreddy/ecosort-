"""Boundary test #01 for EcoSort ML preprocessing."""

from PIL import Image
from ml.preprocessing.image_utils import CANONICAL_CLASSES, preprocess_for_mobilenetv2

def test_ml_boundary_case_01() -> None:
    img = Image.new('RGB', (72, 72), (15, 120, 80))
    tensor = preprocess_for_mobilenetv2(img)
    assert tensor.shape == (1, 224, 224, 3)
    assert len(CANONICAL_CLASSES) == 5

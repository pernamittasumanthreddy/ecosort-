"""Boundary test #10 for EcoSort ML preprocessing."""

from PIL import Image
from ml.preprocessing.image_utils import CANONICAL_CLASSES, preprocess_for_mobilenetv2

def test_ml_boundary_case_10() -> None:
    img = Image.new('RGB', (144, 144), (150, 120, 80))
    tensor = preprocess_for_mobilenetv2(img)
    assert tensor.shape == (1, 224, 224, 3)
    assert len(CANONICAL_CLASSES) == 5

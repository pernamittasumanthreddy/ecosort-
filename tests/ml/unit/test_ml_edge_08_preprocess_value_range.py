import numpy as np
from PIL import Image
from ml.preprocessing.image_utils import preprocess_for_mobilenetv2

def test_preprocess_pixel_bounds() -> None:
    black = preprocess_for_mobilenetv2(Image.new('RGB', (64, 64), (0, 0, 0)))
    white = preprocess_for_mobilenetv2(Image.new('RGB', (64, 64), (255, 255, 255)))
    assert np.isclose(black.min(), -1.0)
    assert np.isclose(white.max(), 1.0)

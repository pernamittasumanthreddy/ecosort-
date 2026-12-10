from PIL import Image
from ml.preprocessing.image_utils import load_rgb_image

def test_grayscale_conversion() -> None:
    gray = Image.new('L', (64, 64), 120)
    out = load_rgb_image(gray)
    assert out.mode == 'RGB'

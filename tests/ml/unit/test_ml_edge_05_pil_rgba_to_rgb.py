from PIL import Image
from ml.preprocessing.image_utils import load_rgb_image

def test_rgba_conversion() -> None:
    rgba = Image.new('RGBA', (64, 64), (10, 200, 80, 128))
    out = load_rgb_image(rgba)
    assert out.mode == 'RGB'

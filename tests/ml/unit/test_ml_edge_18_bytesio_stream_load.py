import io
from PIL import Image
from ml.preprocessing.image_utils import load_rgb_image

def test_bytesio_rewind_load() -> None:
    buf = io.BytesIO()
    Image.new('RGB', (40, 40), (0, 128, 255)).save(buf, format='PNG')
    img = load_rgb_image(buf)
    assert img.size == (40, 40)

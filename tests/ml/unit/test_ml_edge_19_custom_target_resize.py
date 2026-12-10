from PIL import Image
from ml.preprocessing.image_utils import preprocess_for_mobilenetv2

def test_custom_target_size() -> None:
    img = Image.new('RGB', (64, 64), (20, 40, 60))
    out = preprocess_for_mobilenetv2(img, target_size=(128, 128))
    assert out.shape == (1, 128, 128, 3)

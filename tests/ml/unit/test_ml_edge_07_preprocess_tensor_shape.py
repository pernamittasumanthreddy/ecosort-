from PIL import Image
from ml.preprocessing.image_utils import preprocess_for_mobilenetv2

def test_preprocess_shape_and_dtype() -> None:
    img = Image.new('RGB', (300, 200), (128, 128, 128))
    tensor = preprocess_for_mobilenetv2(img)
    assert tensor.shape == (1, 224, 224, 3)
    assert str(tensor.dtype) == 'float32'

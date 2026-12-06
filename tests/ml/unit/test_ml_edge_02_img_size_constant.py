from ml.preprocessing.image_utils import IMG_SIZE

def test_mobilenet_img_size() -> None:
    assert IMG_SIZE == (224, 224)

import pytest
from ml.preprocessing.image_utils import InvalidImageError, load_rgb_image

def test_corrupt_bytes_raises() -> None:
    with pytest.raises(InvalidImageError):
        load_rgb_image(b'not-an-image-payload')

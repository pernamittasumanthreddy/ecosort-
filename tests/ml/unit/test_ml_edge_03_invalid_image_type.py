import pytest
from ml.preprocessing.image_utils import InvalidImageError, load_rgb_image

def test_invalid_source_raises() -> None:
    with pytest.raises(InvalidImageError):
        load_rgb_image(12345)  # type: ignore[arg-type]

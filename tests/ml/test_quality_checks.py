import numpy as np
import pytest
from PIL import Image

from ml.preprocessing.image_utils import InvalidImageError
from ml.preprocessing.quality_checks import analyze_image_quality


def test_quality_check_detects_dark_and_bright_frames():
    dark_img = Image.new("RGB", (240, 240), color=(10, 10, 10))
    dark_report = analyze_image_quality(dark_img)
    assert dark_report.exposure_status == "underexposed"
    assert dark_report.is_blurry is True

    bright_img = Image.new("RGB", (240, 240), color=(248, 248, 248))
    bright_report = analyze_image_quality(bright_img)
    assert bright_report.exposure_status == "overexposed"


def test_quality_check_detects_sharp_patterned_image():
    # Checkerboard texture produces strong Laplacian variance and balanced brightness
    arr = np.zeros((240, 240, 3), dtype=np.uint8)
    arr[::2, ::2] = 210
    arr[1::2, 1::2] = 60
    sharp_img = Image.fromarray(arr, mode="RGB")

    report = analyze_image_quality(sharp_img)
    assert report.width == 240
    assert report.height == 240
    assert report.is_blurry is False
    assert report.laplacian_variance > 45.0


def test_quality_check_rejects_invalid_bytes():
    with pytest.raises(InvalidImageError):
        analyze_image_quality(b"corrupt-stream")

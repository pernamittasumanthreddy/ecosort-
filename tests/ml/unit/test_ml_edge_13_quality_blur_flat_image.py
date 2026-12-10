from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_flat_image_blur_flag() -> None:
    flat = Image.new('RGB', (200, 200), (100, 100, 100))
    report = analyze_image_quality(flat)
    assert report.is_blurry is True

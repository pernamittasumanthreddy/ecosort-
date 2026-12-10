from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_balanced_image_exposure() -> None:
    mid = Image.new('RGB', (200, 200), (128, 128, 128))
    report = analyze_image_quality(mid)
    assert report.exposure_status == 'balanced'

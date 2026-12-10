from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_overexposed_image_flagged() -> None:
    bright = Image.new('RGB', (200, 200), (250, 250, 250))
    report = analyze_image_quality(bright)
    assert report.exposure_status == 'overexposed'

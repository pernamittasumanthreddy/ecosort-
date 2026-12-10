from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_underexposed_image_flagged() -> None:
    dark = Image.new('RGB', (200, 200), (5, 5, 5))
    report = analyze_image_quality(dark)
    assert report.exposure_status == 'underexposed'

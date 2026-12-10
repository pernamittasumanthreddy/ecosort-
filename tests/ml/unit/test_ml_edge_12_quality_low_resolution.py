from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_low_resolution_warning() -> None:
    tiny = Image.new('RGB', (100, 100), (128, 128, 128))
    report = analyze_image_quality(tiny)
    assert any('160px' in w for w in report.warnings)

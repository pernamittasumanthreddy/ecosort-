from PIL import Image
from ml.preprocessing.quality_checks import analyze_image_quality

def test_quality_dimensions_exact() -> None:
    img = Image.new('RGB', (240, 180), (120, 130, 140))
    report = analyze_image_quality(img)
    assert (report.width, report.height) == (240, 180)

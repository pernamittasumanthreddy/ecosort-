from classification.validators import _detect_mime_from_bytes

def test_detect_png_header() -> None:
    assert _detect_mime_from_bytes(b'\x89PNG\r\n\x1a\nrest') == 'image/png'

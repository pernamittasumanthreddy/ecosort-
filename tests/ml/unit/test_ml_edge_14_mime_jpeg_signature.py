from classification.validators import _detect_mime_from_bytes

def test_detect_jpeg_header() -> None:
    assert _detect_mime_from_bytes(b'\xff\xd8\xff\xe0rest') == 'image/jpeg'

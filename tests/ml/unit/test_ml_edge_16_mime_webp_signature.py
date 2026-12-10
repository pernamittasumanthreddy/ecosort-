from classification.validators import _detect_mime_from_bytes

def test_detect_webp_header() -> None:
    assert _detect_mime_from_bytes(b'RIFF1234WEBP') == 'image/webp'

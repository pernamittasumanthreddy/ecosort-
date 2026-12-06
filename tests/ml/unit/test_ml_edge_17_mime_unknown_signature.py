from classification.validators import _detect_mime_from_bytes

def test_detect_unknown_header() -> None:
    assert _detect_mime_from_bytes(b'%PDF-1.7') is None

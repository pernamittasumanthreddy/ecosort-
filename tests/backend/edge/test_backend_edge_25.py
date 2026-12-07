"""Backend validator boundary test #25."""

from classification.validators import _detect_mime_from_bytes

def test_header_rejection_case_25() -> None:
    sample = b'INVALID_HDR_25' + b'\x00' * 16
    assert _detect_mime_from_bytes(sample) is None

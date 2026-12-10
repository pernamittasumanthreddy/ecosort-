"""Backend validator boundary test #20."""

from classification.validators import _detect_mime_from_bytes

def test_header_rejection_case_20() -> None:
    sample = b'INVALID_HDR_20' + b'\x00' * 16
    assert _detect_mime_from_bytes(sample) is None

"""Backend validator boundary test #13."""

from classification.validators import _detect_mime_from_bytes

def test_header_rejection_case_13() -> None:
    sample = b'INVALID_HDR_13' + b'\x00' * 16
    assert _detect_mime_from_bytes(sample) is None

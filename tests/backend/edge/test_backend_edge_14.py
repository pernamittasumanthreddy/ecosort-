"""Backend validator boundary test #14."""

from classification.validators import _detect_mime_from_bytes

def test_header_rejection_case_14() -> None:
    sample = b'INVALID_HDR_14' + b'\x00' * 16
    assert _detect_mime_from_bytes(sample) is None

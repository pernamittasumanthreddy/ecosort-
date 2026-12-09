"""Strict validation for uploaded waste images (size, extension, magic bytes, and Pillow decode)."""

from __future__ import annotations

import io
from pathlib import Path
from typing import Tuple

from django.conf import settings
from PIL import Image, UnidentifiedImageError
from rest_framework import serializers


def _detect_mime_from_bytes(header: bytes) -> str | None:
    if header.startswith(b"\xff\xd8\xff"):
        return "image/jpeg"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png"
    if len(header) >= 12 and header[:4] == b"RIFF" and header[8:12] == b"WEBP":
        return "image/webp"
    return None


def validate_uploaded_image(uploaded_file) -> Tuple[bytes, str]:
    """Validate uploaded file size, extension, magic signature, and image integrity.

    Returns (raw_bytes, detected_mime_type).
    """
    if uploaded_file is None:
        raise serializers.ValidationError("Please provide an image file to classify.")

    file_size = getattr(uploaded_file, "size", 0) or 0
    if file_size <= 0:
        raise serializers.ValidationError("Uploaded file is empty.")
    if file_size > settings.MAX_UPLOAD_SIZE_BYTES:
        raise serializers.ValidationError(
            f"Image exceeds the maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    ext = Path(getattr(uploaded_file, "name", "")).suffix.lower()
    if ext not in settings.ALLOWED_IMAGE_EXTENSIONS:
        raise serializers.ValidationError(
            "Unsupported file extension. Allowed formats: JPG, JPEG, PNG, WEBP."
        )

    uploaded_file.seek(0)
    raw_bytes = uploaded_file.read()
    uploaded_file.seek(0)

    detected_mime = _detect_mime_from_bytes(raw_bytes[:32])
    if detected_mime not in settings.ALLOWED_IMAGE_MIME_TYPES:
        raise serializers.ValidationError(
            "Invalid image file signature. Only genuine JPG, PNG, or WEBP images are accepted."
        )

    try:
        with Image.open(io.BytesIO(raw_bytes)) as img:
            img.verify()
        with Image.open(io.BytesIO(raw_bytes)) as img:
            width, height = img.size
            if width < 16 or height < 16:
                raise serializers.ValidationError("Image resolution is too small (minimum 16x16 pixels).")
            if width > 10000 or height > 10000:
                raise serializers.ValidationError("Image dimensions exceed 10000x10000 pixels.")
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise serializers.ValidationError(f"Uploaded file is corrupted or not a valid image: {exc}") from exc

    return raw_bytes, detected_mime

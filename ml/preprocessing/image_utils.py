"""Image preprocessing and validation helpers for EcoSort ML pipeline."""

from __future__ import annotations

import io
from pathlib import Path
from typing import Union

import numpy as np
from PIL import Image, ImageOps, UnidentifiedImageError

IMG_SIZE = (224, 224)
CANONICAL_CLASSES = [
    "Glass",
    "Metal",
    "Organic Waste",
    "Paper",
    "Plastic",
]


class InvalidImageError(ValueError):
    """Raised when an input image cannot be decoded or fails validation."""


def load_rgb_image(source: Union[str, Path, bytes, io.BytesIO, Image.Image]) -> Image.Image:
    """Load an image from path, bytes, stream, or PIL Image and normalize to RGB."""
    try:
        if isinstance(source, Image.Image):
            img = source.copy()
        elif isinstance(source, (str, Path)):
            img = Image.open(source)
        elif isinstance(source, bytes):
            img = Image.open(io.BytesIO(source))
        elif isinstance(source, io.BytesIO):
            source.seek(0)
            img = Image.open(source)
        else:
            raise InvalidImageError(f"Unsupported image input type: {type(source).__name__}")

        img = ImageOps.exif_transpose(img)
        if img.mode != "RGB":
            img = img.convert("RGB")
        return img
    except (UnidentifiedImageError, OSError, ValueError) as exc:
        raise InvalidImageError(f"Unable to decode image: {exc}") from exc


def preprocess_for_mobilenetv2(
    source: Union[str, Path, bytes, io.BytesIO, Image.Image],
    target_size: tuple[int, int] = IMG_SIZE,
) -> np.ndarray:
    """Preprocess an image into a (1, H, W, 3) float32 tensor scaled to [-1, 1] for MobileNetV2."""
    img = load_rgb_image(source)
    resized = img.resize(target_size, Image.Resampling.BILINEAR)
    arr = np.asarray(resized, dtype=np.float32)
    # MobileNetV2 preprocess_input: scale [0, 255] -> [-1, 1]
    arr = (arr / 127.5) - 1.0
    return np.expand_dims(arr, axis=0)

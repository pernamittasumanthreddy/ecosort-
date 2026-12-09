"""OpenCV-based image quality diagnostics (sharpness, exposure, and resolution)."""

from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Union

import cv2
import numpy as np
from PIL import Image

from ml.preprocessing.image_utils import InvalidImageError, load_rgb_image


@dataclass
class ImageQualityReport:
    width: int
    height: int
    laplacian_variance: float
    mean_brightness: float
    is_blurry: bool
    exposure_status: str
    warnings: list[str]


def analyze_image_quality(
    source: Union[str, Path, bytes, Image.Image],
    blur_threshold: float = 45.0,
    dark_threshold: float = 38.0,
    bright_threshold: float = 225.0,
) -> ImageQualityReport:
    """Inspect image sharpness and brightness using OpenCV."""
    try:
        rgb_img = load_rgb_image(source)
    except InvalidImageError:
        raise

    arr = np.asarray(rgb_img, dtype=np.uint8)
    height, width = arr.shape[:2]
    gray = cv2.cvtColor(arr, cv2.COLOR_RGB2GRAY)

    lap_var = float(cv2.Laplacian(gray, cv2.CV_64F).var())
    mean_brightness = float(np.mean(gray))
    is_blurry = lap_var < blur_threshold

    warnings: list[str] = []
    if is_blurry:
        warnings.append("Image appears soft or out of focus; hold the camera steady.")

    if mean_brightness < dark_threshold:
        exposure_status = "underexposed"
        warnings.append("Image is very dark; capture in brighter lighting for better accuracy.")
    elif mean_brightness > bright_threshold:
        exposure_status = "overexposed"
        warnings.append("Image is overexposed; avoid direct glare on reflective plastics or cans.")
    else:
        exposure_status = "balanced"

    if width < 160 or height < 160:
        warnings.append("Low resolution input (<160px); classification confidence may be reduced.")

    return ImageQualityReport(
        width=width,
        height=height,
        laplacian_variance=round(lap_var, 2),
        mean_brightness=round(mean_brightness, 2),
        is_blurry=is_blurry,
        exposure_status=exposure_status,
        warnings=warnings,
    )

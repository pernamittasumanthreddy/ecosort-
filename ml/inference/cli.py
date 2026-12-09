"""Command-line interface for running local EcoSort waste classification and image diagnostics."""

from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Optional

from ml.inference.predictor import (
    InvalidImageError,
    ModelUnavailableError,
    WasteClassifierService,
)
from ml.preprocessing.quality_checks import analyze_image_quality


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        prog="ecosort-classify",
        description="Classify a waste image locally using EcoSort's trained MobileNetV2 model.",
    )
    parser.add_argument("image_path", help="Path to a JPG, PNG, or WEBP waste image.")
    parser.add_argument("--json", action="store_true", help="Output structured JSON.")
    parser.add_argument(
        "--quality",
        action="store_true",
        help="Include OpenCV sharpness and exposure diagnostics.",
    )
    parser.add_argument("--model-path", default=None, help="Optional custom .keras model path.")
    return parser


def main(argv: Optional[list[str]] = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    target = Path(args.image_path)
    if not target.exists() or not target.is_file():
        print(f"Error: image file not found at '{target}'.", file=sys.stderr)
        return 2

    service = WasteClassifierService(model_path=args.model_path)
    try:
        prediction = service.predict(target, top_k=3)
    except ModelUnavailableError as exc:
        print(f"Model unavailable: {exc}", file=sys.stderr)
        return 3
    except InvalidImageError as exc:
        print(f"Invalid image: {exc}", file=sys.stderr)
        return 4

    payload: dict = {
        "file": str(target),
        "predicted_class": prediction.predicted_class,
        "confidence_percentage": prediction.confidence_percentage,
        "top_predictions": prediction.top_predictions,
        "processing_time_ms": prediction.processing_time_ms,
        "model_version": prediction.model_version,
    }

    if args.quality:
        q = analyze_image_quality(target)
        payload["quality"] = {
            "width": q.width,
            "height": q.height,
            "laplacian_variance": q.laplacian_variance,
            "mean_brightness": q.mean_brightness,
            "is_blurry": q.is_blurry,
            "exposure_status": q.exposure_status,
            "warnings": q.warnings,
        }

    if args.json:
        print(json.dumps(payload, indent=2))
    else:
        print(
            f"Prediction: {payload['predicted_class']} "
            f"({payload['confidence_percentage']}%) in {payload['processing_time_ms']} ms"
        )
        for item in payload["top_predictions"]:
            print(f"  - {item['category']}: {item['percentage']}%")
        if args.quality and payload["quality"]["warnings"]:
            print("Quality warnings:")
            for w in payload["quality"]["warnings"]:
                print(f"  * {w}")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())

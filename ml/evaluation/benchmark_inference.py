"""Latency benchmark for EcoSort's local MobileNetV2 inference service."""

from __future__ import annotations

import json
import statistics
from datetime import datetime, timezone
from pathlib import Path

from ml.inference.predictor import get_classifier_service

BASE_DIR = Path(__file__).resolve().parents[1]
TEST_DIR = BASE_DIR / "datasets" / "processed" / "test"
BENCHMARK_OUT = BASE_DIR / "models" / "latency_benchmark.json"


def run_benchmark(max_samples: int = 25) -> dict:
    """Measure real inference latency percentiles across held-out test images."""
    service = get_classifier_service()
    if not service.is_available():
        raise RuntimeError(service.load_error or "Model unavailable for benchmarking.")

    if not TEST_DIR.exists():
        raise FileNotFoundError(f"Test dataset directory not found: {TEST_DIR}")

    sample_paths = sorted(TEST_DIR.rglob("*.jpg"))[:max_samples]
    if not sample_paths:
        raise RuntimeError("No test JPEG images found for benchmarking.")

    # Warm up TensorFlow graph once before collecting timing samples
    service.predict(sample_paths[0], top_k=3)

    latencies_ms: list[float] = []
    for img_path in sample_paths:
        res = service.predict(img_path, top_k=3)
        latencies_ms.append(res.processing_time_ms)

    ordered = sorted(latencies_ms)
    p95_idx = min(len(ordered) - 1, int(0.95 * len(ordered)))
    mean_ms = statistics.mean(ordered)

    report = {
        "benchmarked_at": datetime.now(timezone.utc).isoformat(),
        "model_version": service.model_version,
        "samples_measured": len(ordered),
        "min_ms": round(ordered[0], 2),
        "p50_ms": round(statistics.median(ordered), 2),
        "p95_ms": round(ordered[p95_idx], 2),
        "mean_ms": round(mean_ms, 2),
        "throughput_items_per_sec": round(1000.0 / mean_ms, 2) if mean_ms > 0 else 0.0,
    }
    BENCHMARK_OUT.parent.mkdir(parents=True, exist_ok=True)
    BENCHMARK_OUT.write_text(json.dumps(report, indent=2), encoding="utf-8")
    print(json.dumps(report, indent=2))
    return report


if __name__ == "__main__":
    run_benchmark()

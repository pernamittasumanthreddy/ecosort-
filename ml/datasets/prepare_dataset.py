"""Download, audit, validate, and split public waste datasets for EcoSort's 5 classes.

Dataset audit findings:
- TrashNet (garythung/trashnet) provides 6 classes: glass (501), paper (594),
  cardboard (403), plastic (482), metal (410), and trash (137).
- TrashNet DOES NOT include an 'Organic Waste' class, and its 'trash' class
  contains mixed non-recyclable refuse rather than compostable organics.
- Therefore, we:
  1. Map TrashNet's 'plastic' -> 'Plastic', 'metal' -> 'Metal', 'glass' -> 'Glass',
     and merge 'paper' + 'cardboard' -> 'Paper'.
  2. Exclude TrashNet's 'trash' class so non-organic refuse is not mislabeled.
  3. Supplement with real organic waste images from Patipol-BKK/alphatrash-dataset
     (and optionally additional public organic images) for 'Organic Waste'.
  4. Verify image integrity, balance maximum samples per class so no category
     overwhelms training, and create a stratified 70/15/15 train/val/test split.
"""

from __future__ import annotations

import json
import random
import shutil
import urllib.request
import zipfile
from collections import Counter
from pathlib import Path

from PIL import Image, ImageOps, UnidentifiedImageError

BASE_DIR = Path(__file__).resolve().parent
RAW_DIR = BASE_DIR / "raw"
PROCESSED_DIR = BASE_DIR / "processed"
AUDIT_PATH = BASE_DIR / "dataset_audit.json"

TRASHNET_URLS = [
    "https://huggingface.co/datasets/garythung/trashnet/resolve/main/dataset-resized.zip",
    "https://github.com/garythung/trashnet/raw/master/data/dataset-resized.zip",
]
ALPHATRASH_URLS = [
    "https://github.com/Patipol-BKK/alphatrash-dataset/archive/refs/heads/main.zip",
    "https://github.com/Patipol-BKK/alphatrash-dataset/archive/refs/heads/master.zip",
]

TRASHNET_MAPPING = {
    "plastic": "Plastic",
    "metal": "Metal",
    "paper": "Paper",
    "cardboard": "Paper",
    "glass": "Glass",
}

TARGET_CLASSES = ["Glass", "Metal", "Organic Waste", "Paper", "Plastic"]
IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".bmp"}
MAX_SAMPLES_PER_CLASS = 600
RANDOM_SEED = 42


def _download_with_fallback(urls: list[str], destination: Path) -> Path:
    destination.parent.mkdir(parents=True, exist_ok=True)
    if destination.exists() and destination.stat().st_size > 100_000:
        print(f"Using cached archive: {destination}")
        return destination

    last_err: Exception | None = None
    for url in urls:
        try:
            print(f"Downloading {url} -> {destination} ...")
            req = urllib.request.Request(url, headers={"User-Agent": "EcoSort-DatasetBuilder/1.0"})
            with urllib.request.urlopen(req, timeout=120) as resp, open(destination, "wb") as out:
                shutil.copyfileobj(resp, out)
            if destination.stat().st_size > 10_000:
                return destination
        except Exception as exc:  # noqa: BLE001
            last_err = exc
            print(f"Download failed from {url}: {exc}")
    raise RuntimeError(f"Unable to download dataset from any mirror: {last_err}")


def _is_valid_image(path: Path) -> bool:
    try:
        with Image.open(path) as img:
            img.verify()
        with Image.open(path) as img:
            img = ImageOps.exif_transpose(img).convert("RGB")
            w, h = img.size
            return w >= 32 and h >= 32
    except (UnidentifiedImageError, OSError, ValueError):
        return False


def _collect_trashnet_images(extract_dir: Path) -> tuple[dict[str, list[Path]], dict[str, int]]:
    raw_counts: dict[str, int] = {}
    mapped: dict[str, list[Path]] = {c: [] for c in TARGET_CLASSES}

    # Find dataset-resized folder regardless of zip nesting
    candidate_roots = [extract_dir / "dataset-resized", extract_dir]
    root = next((p for p in candidate_roots if (p / "glass").exists()), None)
    if root is None:
        for p in extract_dir.rglob("glass"):
            if p.is_dir():
                root = p.parent
                break
    if root is None:
        raise FileNotFoundError(f"Could not locate TrashNet class folders in {extract_dir}")

    for folder in sorted(root.iterdir()):
        if not folder.is_dir():
            continue
        cls_name = folder.name.lower()
        files = [f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS]
        raw_counts[cls_name] = len(files)
        if cls_name in TRASHNET_MAPPING:
            target = TRASHNET_MAPPING[cls_name]
            mapped[target].extend(files)
    return mapped, raw_counts


def _collect_alphatrash_organic(extract_dir: Path) -> tuple[list[Path], dict[str, int]]:
    raw_counts: dict[str, int] = {}
    organic_files: list[Path] = []
    for folder in extract_dir.rglob("*"):
        if folder.is_dir() and folder.name.lower() in {"organic", "organic_waste", "biological", "food"}:
            files = [f for f in folder.iterdir() if f.is_file() and f.suffix.lower() in IMAGE_EXTENSIONS]
            if files:
                raw_counts[folder.name] = raw_counts.get(folder.name, 0) + len(files)
                organic_files.extend(files)
    return organic_files, raw_counts


def prepare_datasets(
    max_per_class: int = MAX_SAMPLES_PER_CLASS,
    seed: int = RANDOM_SEED,
) -> dict:
    """Download, verify, balance, and split datasets into train/val/test directories."""
    rng = random.Random(seed)
    RAW_DIR.mkdir(parents=True, exist_ok=True)

    trashnet_zip = _download_with_fallback(TRASHNET_URLS, RAW_DIR / "trashnet-resized.zip")
    trashnet_dir = RAW_DIR / "trashnet"
    if not trashnet_dir.exists():
        with zipfile.ZipFile(trashnet_zip, "r") as zf:
            zf.extractall(trashnet_dir)

    alphatrash_zip = _download_with_fallback(ALPHATRASH_URLS, RAW_DIR / "alphatrash.zip")
    alphatrash_dir = RAW_DIR / "alphatrash"
    if not alphatrash_dir.exists():
        with zipfile.ZipFile(alphatrash_zip, "r") as zf:
            zf.extractall(alphatrash_dir)

    mapped_images, trashnet_raw_counts = _collect_trashnet_images(trashnet_dir)
    organic_images, alphatrash_organic_counts = _collect_alphatrash_organic(alphatrash_dir)

    if not organic_images:
        raise RuntimeError(
            "No organic waste images found in supplemental dataset. Cannot proceed without Organic Waste class."
        )

    mapped_images["Organic Waste"].extend(organic_images)

    # Validate images and balance classes
    validated: dict[str, list[Path]] = {}
    corrupt_count = 0
    for cls in TARGET_CLASSES:
        candidates = list(mapped_images[cls])
        rng.shuffle(candidates)
        good: list[Path] = []
        for path in candidates:
            if _is_valid_image(path):
                good.append(path)
                if len(good) >= max_per_class:
                    break
            else:
                corrupt_count += 1
        validated[cls] = good

    if PROCESSED_DIR.exists():
        shutil.rmtree(PROCESSED_DIR)
    for split in ("train", "val", "test"):
        for cls in TARGET_CLASSES:
            (PROCESSED_DIR / split / cls).mkdir(parents=True, exist_ok=True)

    split_counts: dict[str, dict[str, int]] = {
        "train": Counter(),
        "val": Counter(),
        "test": Counter(),
    }

    for cls, files in validated.items():
        n = len(files)
        if n < 20:
            raise RuntimeError(f"Insufficient valid images for class '{cls}': {n}")
        n_train = int(n * 0.70)
        n_val = int(n * 0.15)
        splits = {
            "train": files[:n_train],
            "val": files[n_train : n_train + n_val],
            "test": files[n_train + n_val :],
        }
        for split_name, split_files in splits.items():
            for idx, src in enumerate(split_files):
                dst_name = f"{cls.lower().replace(' ', '_')}_{idx:04d}.jpg"
                dst_path = PROCESSED_DIR / split_name / cls / dst_name
                with Image.open(src) as img:
                    rgb = ImageOps.exif_transpose(img).convert("RGB")
                    rgb.save(dst_path, format="JPEG", quality=92)
                split_counts[split_name][cls] += 1

    audit_report = {
        "sources": {
            "trashnet": {
                "raw_class_counts": trashnet_raw_counts,
                "notes": (
                    "TrashNet contains 6 classes (glass, paper, cardboard, plastic, metal, trash) "
                    "and has 0 Organic Waste samples. 'paper' and 'cardboard' were merged into 'Paper'; "
                    "'trash' was excluded because it is mixed non-organic waste."
                ),
            },
            "alphatrash": {
                "organic_raw_counts": alphatrash_organic_counts,
                "notes": "Used to supply genuine public Organic Waste photographs.",
            },
        },
        "target_classes": TARGET_CLASSES,
        "max_samples_per_class": max_per_class,
        "corrupt_or_skipped_images": corrupt_count,
        "balanced_total_per_class": {cls: len(files) for cls, files in validated.items()},
        "split_counts": {k: dict(v) for k, v in split_counts.items()},
    }

    with open(AUDIT_PATH, "w", encoding="utf-8") as fh:
        json.dump(audit_report, fh, indent=2)

    print("Dataset preparation complete. Audit saved to:", AUDIT_PATH)
    print(json.dumps(audit_report["split_counts"], indent=2))
    return audit_report


if __name__ == "__main__":
    prepare_datasets()

# Changelog

All notable releases and merged feature pull requests for **EcoSort**.

## [1.0.0] — 2026-12-10

### Machine Learning Pipeline
- Audited TrashNet and supplemented missing `Organic Waste` samples from `Patipol-BKK/alphatrash-dataset` (`ml/datasets/dataset_audit.json`).
- Trained MobileNetV2 transfer learning + fine-tuning model across 5 classes (`Plastic`, `Metal`, `Paper`, `Glass`, `Organic Waste`), achieving **82.10% accuracy** (`0.8151` macro F1) on 391 held-out test images (`ml/models/evaluation_metrics.json`).
- Added OpenCV sharpness/exposure quality checks (`ml/preprocessing/quality_checks.py`), latency benchmarking (`ml/evaluation/benchmark_inference.py`), and CLI classifier (`ml/inference/cli.py`).

### Backend & Security
- Implemented Django + DRF + SimpleJWT APIs for registration, login, token rotation/blacklisting, single & batch image classification (`/api/v1/classify/`, `/api/v1/classify/batch/`), private history, accuracy feedback, analytics, and CSV/JSON/ZIP exports.
- Added magic-byte MIME validation, `ClassifyRateThrottle`, `IsAdminRole` RBAC, admin audit/error log CSV exports, feedback filtering, and DB-aware `/api/v1/health/`.

### Frontend, Accessibility & Operations
- Built photographic editorial React + TypeScript + Tailwind + Framer Motion web application, including live camera capture, batch upload panel, interactive `/guide` + `CompostRatioCalculator`, Recharts dashboard, and Admin console.
- Added keyboard `SkipToContent`, `useDialogA11y` focus-trapped modals, `ToastProvider`, `ErrorBoundary`, multi-stage Nginx Dockerfile (`frontend/Dockerfile`), `docker-compose.prod.yml`, and GitHub Actions CI (`.github/workflows/ci.yml`).

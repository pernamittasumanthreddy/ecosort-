# EcoSort — Intelligent Waste Classification & Management System

EcoSort is a full-stack waste segregation and management platform combining **React + TypeScript + Tailwind CSS**, **Django + Django REST Framework + PostgreSQL**, and a locally hosted **TensorFlow/Keras MobileNetV2** computer vision pipeline.

## Key Capabilities

- **Five-Class Waste Identification**: Classifies uploaded images, live camera captures, or multi-image batches (up to 10 items via `/api/v1/classify/batch/`) into **Plastic**, **Metal**, **Paper**, **Glass**, and **Organic Waste** with top-3 probabilities and inference latency tracking.
- **No External AI APIs**: All predictions run through locally trained MobileNetV2 weights (`ml/models/ecosort_mobilenetv2.keras`). If weights are unavailable, the system explicitly reports model unavailability (`503`) instead of fabricating results.
- **Segregation Guide & Compost Planner (`/guide`)**: Searchable material acceptance/contamination checklists, Plastic Resin Code `#1–#7` reference table, and an interactive Brown-to-Green compost ratio planner.
- **Disposal & Composting Guidance**: Configurable category-specific instructions, safety precautions, recycling recovery details, and composting steps.
- **Authentication, Private History & Feedback**: JWT authentication with refresh rotation/blacklisting, user profiles, password changes, paginated searchable/filterable history, accuracy feedback flagging (`PATCH /api/v1/history/<id>/feedback/`), and individual record deletion.
- **Analytics, CSV & JSON Reporting**: Database-driven user dashboards (`Today`, `Last 7 Days`, `Last 30 Days`, `All Time`) with Recharts visualizations and downloadable CSV + JSON reports.
- **Role-Based Admin Console**: User account controls, system-wide classification monitoring, configurable disposal rules, error log inspection, audit trail, and full CSV export.

## Project Structure

- `frontend/` — Vite + React + TypeScript + Tailwind CSS + Framer Motion + Recharts
- `backend/` — Django + DRF + SimpleJWT + drf-spectacular (`accounts`, `waste_categories`, `recommendations`, `classification`, `analytics`, `reports`, `common`)
- `ml/` — Dataset audit/preparation (`TrashNet` + `AlphaTrash`), OpenCV quality checks, MobileNetV2 training, evaluation metrics, latency benchmarking, and reusable inference service
- `tests/` — Pytest backend & ML tests + Vitest frontend tests
- `docs/` — Architecture, database design, API, ML pipeline, security, testing, and deployment docs
- `.github/workflows/ci.yml` — Automated CI pipeline for backend, ML, and frontend tests/builds

## Quick Start

See [docs/setup-guide.md](docs/setup-guide.md) for local and Docker Compose instructions, [docs/testing-guide.md](docs/testing-guide.md) for running the test suites, and [CHANGELOG.md](CHANGELOG.md) for release notes.

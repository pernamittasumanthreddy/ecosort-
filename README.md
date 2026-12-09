# EcoSort — Intelligent Waste Classification & Management System

EcoSort is a full-stack waste segregation and management platform combining **React + TypeScript + Tailwind CSS**, **Django + Django REST Framework + PostgreSQL**, and a locally hosted **TensorFlow/Keras MobileNetV2** computer vision pipeline.

## Key Capabilities

- **Five-Class Waste Identification**: Classifies uploaded or camera-captured images into **Plastic**, **Metal**, **Paper**, **Glass**, and **Organic Waste** with top-3 probabilities and inference latency tracking.
- **No External AI APIs**: All predictions run through locally trained MobileNetV2 weights (`ml/models/ecosort_mobilenetv2.keras`). If weights are unavailable, the system explicitly reports model unavailability instead of fabricating results.
- **Disposal & Composting Guidance**: Configurable category-specific instructions, safety precautions, recycling recovery details, and composting steps.
- **Authentication & Private History**: JWT authentication with refresh rotation/blacklisting, user profiles, password changes, paginated searchable/filterable history, and individual record deletion.
- **Analytics & CSV Reporting**: Database-driven user dashboards (`Today`, `Last 7 Days`, `Last 30 Days`, `All Time`) with Recharts visualizations and downloadable CSV reports.
- **Role-Based Admin Console**: User account controls, system-wide classification monitoring, configurable disposal rules, error log inspection, audit trail, and full CSV export.

## Project Structure

- `frontend/` — Vite + React + TypeScript + Tailwind CSS + Framer Motion + Recharts
- `backend/` — Django + DRF + SimpleJWT + drf-spectacular (`accounts`, `waste_categories`, `recommendations`, `classification`, `analytics`, `reports`, `common`)
- `ml/` — Dataset audit/preparation (`TrashNet` + `AlphaTrash`), MobileNetV2 training, evaluation metrics, and reusable inference service
- `tests/` — Pytest backend & ML tests + Vitest frontend tests
- `docs/` — Architecture, database design, API, ML pipeline, and setup documentation

## Quick Start

See [docs/setup-guide.md](docs/setup-guide.md) for local and Docker Compose instructions.

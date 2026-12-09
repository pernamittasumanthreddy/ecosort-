# EcoSort Setup & Deployment Guide

## Prerequisites
- Python 3.12+
- Node.js 20+ & npm
- PostgreSQL 15+ (or Docker Compose)

## 1. Environment Configuration
Copy `.env.example` to `.env` and configure secrets and database settings:
- For PostgreSQL: set `DB_ENGINE=postgresql`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`.
- For standalone local SQLite development: set `DB_ENGINE=sqlite`.

## 2. Backend & ML Setup
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

Prepare the dataset, train MobileNetV2, and generate held-out test metrics:
```powershell
python -m ml.datasets.prepare_dataset
python -m ml.training.train_mobilenetv2
python -m ml.evaluation.evaluate_model
```

Apply Django migrations and seed canonical categories & disposal guidance:
```powershell
cd backend
python manage.py migrate
python manage.py seed_ecosort
python manage.py createsuperuser
python manage.py runserver
```

## 3. Frontend Setup
```powershell
cd frontend
npm install
npm run dev
```

## 4. Docker Compose (PostgreSQL + Backend + Frontend)
```bash
docker compose up --build
```

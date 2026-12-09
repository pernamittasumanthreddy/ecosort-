# EcoSort Production Deployment Checklist

1. **Secrets & Environment**:
   - Generate a cryptographically random `DJANGO_SECRET_KEY`.
   - Set `DJANGO_DEBUG=False`.
   - Configure `DJANGO_ALLOWED_HOSTS`, `CORS_ALLOWED_ORIGINS`, and `CSRF_TRUSTED_ORIGINS` to your exact domain(s).
2. **PostgreSQL Database**:
   - Set `DB_ENGINE=postgresql` with production credentials (`DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`).
   - Run `python manage.py migrate --noinput` and `python manage.py seed_ecosort`.
3. **ML Model Artifacts**:
   - Ensure `ml/models/ecosort_mobilenetv2.keras`, `class_indices.json`, `model_metadata.json`, and `evaluation_metrics.json` are mounted or packaged inside the backend container.
   - Verify `GET /api/v1/model-info/` returns `"model_available": true`.
4. **Static & Media Files**:
   - Run `python manage.py collectstatic --noinput` (served via WhiteNoise or reverse proxy).
   - Mount persistent storage for `backend/media/`.
5. **Frontend Build & Reverse Proxy**:
   - Build and run the multi-stage Nginx container (`frontend/Dockerfile` + `frontend/nginx.conf`), or launch the full production stack with `docker compose -f docker-compose.prod.yml up --build -d`.
   - Ensure `/api/` and `/media/` proxy cleanly to Gunicorn with `client_max_body_size 12m`.
6. **Health & CI Checks**:
   - Confirm `GET /api/v1/health/` returns `200 OK`.
   - Confirm GitHub Actions CI (`.github/workflows/ci.yml`) passes on `main`.

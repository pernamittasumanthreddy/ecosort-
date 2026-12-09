# EcoSort REST API Documentation

Base URL: `/api/v1` (Interactive OpenAPI / Swagger UI available at `/api/docs/` and schema at `/api/schema/`).

## Authentication
- `POST /api/v1/auth/register/` — Create user account, returns user + JWT access/refresh tokens.
- `POST /api/v1/auth/login/` — Authenticate via username or email + password.
- `POST /api/v1/auth/refresh/` — Rotate refresh token and receive new access token.
- `POST /api/v1/auth/logout/` — Blacklist refresh token.
- `GET, PATCH /api/v1/auth/profile/` — Retrieve or update authenticated user profile.
- `POST /api/v1/auth/change-password/` — Update password after validating current password.

## Classification & Categories
- `GET /api/v1/categories/` — List the five canonical waste categories.
- `GET /api/v1/recommendations/` — List disposal recommendations for all categories.
- `POST /api/v1/classify/` — Multipart form upload (`image`, `capture_source=upload|camera`). Runs real MobileNetV2 inference and returns predicted category, confidence, top-3 predictions, processing time, and disposal guidance. Returns `503` if model weights are unavailable.

## History & Analytics
- `GET /api/v1/history/` — Paginated personal classification history (`search`, `category`, `date_range`, `capture_source`).
- `GET, DELETE /api/v1/history/<id>/` — Retrieve or delete an individual record owned by the current user.
- `GET /api/v1/dashboard/analytics/?date_range=today|7d|30d|all` — Personal counts, distribution, daily/weekly/monthly trends, and recent records.
- `GET /api/v1/impact/` — Public database-backed classification totals.
- `GET /api/v1/model-info/` — Active model availability, dataset audit, and test evaluation metrics.
- `GET /api/v1/reports/export/csv/` — Download personal classification history as CSV.

## Admin Endpoints (`IsAdminRole`)
- `GET /api/v1/admin/analytics/` — System-wide statistics, error logs, model status, and admin audit trail.
- `GET /api/v1/auth/admin/users/` & `PATCH, DELETE /api/v1/auth/admin/users/<id>/` — Manage user accounts and roles.
- `GET /api/v1/admin/classifications/` — Monitor all classification records across users.
- `PATCH /api/v1/recommendations/admin/<id>/` — Update category disposal instructions.
- `GET /api/v1/reports/admin/export/csv/` — Export all classification records as CSV.

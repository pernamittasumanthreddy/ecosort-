# EcoSort Testing Guide

EcoSort includes automated test coverage across all three layers: Backend REST APIs, Machine Learning inference/preprocessing, and the React frontend.

## 1. Backend & ML Pytest Suite

Run all backend and ML tests from the repository root:

```powershell
$env:DB_ENGINE="sqlite"
.\.venv\Scripts\python.exe -m pytest tests/
```

### Coverage Areas
- **Authentication (`tests/backend/test_auth.py`)**: Registration, duplicate email rejection, username/email login, profile updates, password change, and refresh token blacklisting on logout.
- **Classification & History (`tests/backend/test_classification_and_history.py`)**: Invalid file and magic-byte rejection, honest `503` handling when model weights are missing, private history isolation between users, search/category filtering, and deletion.
- **Batch & Feedback (`tests/backend/test_batch_and_feedback.py`)**: Mixed valid/invalid multi-file batch classification, accuracy confirmation & misclassification flagging, and structured JSON report exports.
- **Categories & Recommendations (`tests/backend/test_categories_and_recommendations.py`)**: Canonical category seeding and admin-only recommendation editing.
- **Analytics, Reports & Admin (`tests/backend/test_analytics_admin_reports.py`)**: Dashboard date-filtered aggregations, CSV export, and RBAC enforcement (`403` for non-admin users).
- **ML Pipeline (`tests/ml/`)**: MobileNetV2 tensor preprocessing, missing-model error raising, real trained-model inference, and OpenCV sharpness/exposure quality checks.

## 2. Frontend Vitest Suite & Type Check

```powershell
cd frontend
npm test
npm run build
```

Covers landing page rendering, interactive segregation guide filtering, compost ratio calculations, error boundary fallback behavior, and login sample-credential autofill.

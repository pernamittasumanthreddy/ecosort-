# EcoSort System Architecture

EcoSort is structured as a decoupled three-tier web application:

1. **Frontend (`frontend/`)** — React 18, TypeScript, Vite, Tailwind CSS, Framer Motion, Recharts, and Axios.
   - Serves the editorial landing page, live camera/upload waste classifier, personal dashboard, paginated history, user profile, model transparency view, and admin operations console.
   - Communicates exclusively with the Django REST API using JWT Bearer tokens with automatic refresh rotation.

2. **Backend API (`backend/`)** — Python, Django, Django REST Framework, SimpleJWT, and drf-spectacular.
   - Organized into domain apps: `accounts`, `waste_categories`, `recommendations`, `classification`, `analytics`, `reports`, and `common`.
   - Enforces file size limits, extension checks, magic-byte MIME verification, Pillow decode integrity, rate limiting (`ClassifyRateThrottle`), and role-based access control (`IsAdminRole`).
   - Persists records in PostgreSQL (with SQLite option for standalone local development/tests).

3. **Machine Learning Pipeline (`ml/`)** — TensorFlow/Keras MobileNetV2, Pillow, OpenCV, NumPy, Pandas, and Scikit-learn.
   - Kept decoupled from Django ORM inside `ml/inference/predictor.py` (`WasteClassifierService`).
   - Performs local inference with no paid or external AI APIs. If trained weights are missing, the API returns HTTP `503` (`model_unavailable`) rather than fabricating predictions.

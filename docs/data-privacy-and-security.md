# EcoSort Data Privacy & Security Controls

## 1. Local ML Processing (Zero External Vision APIs)
- All uploaded and camera-captured images are processed exclusively on EcoSort's local Python/TensorFlow runtime (`ml/inference/predictor.py`).
- No image data or user metadata is transmitted to external third-party AI APIs.

## 2. Upload Validation & Storage Hardening (`backend/classification/validators.py`)
- **Size Limits**: Enforced via `MAX_UPLOAD_SIZE_MB` (default `10 MB`).
- **Extension Allowlist**: Only `.jpg`, `.jpeg`, `.png`, and `.webp` are accepted.
- **Magic-Byte Signature Inspection**: Rejects spoofed extensions or mismatched MIME headers by checking JPEG (`\xff\xd8\xff`), PNG (`\x89PNG\r\n\x1a\n`), and WebP (`RIFF....WEBP`) headers before Pillow verification.
- **Image Integrity**: Every upload runs through Pillow `verify()` and dimension bounds (`16x16` to `10000x10000`).
- **Randomized Storage Keys**: Uploaded files are renamed to UUID4 filenames before writing to `MEDIA_ROOT`.

## 3. Authentication & Access Control
- **Password Hashing**: Django's PBKDF2 password hashers and configured password strength validators (`MinimumLengthValidator`, `CommonPasswordValidator`, `NumericPasswordValidator`).
- **JWT Lifecycle**: Short-lived access tokens (`60 min`) and rotating refresh tokens (`7 days`) with `rest_framework_simplejwt.token_blacklist` revocation on logout.
- **Private History Isolation**: `HistoryListView`, `HistoryDetailView`, and `HistoryFeedbackView` strictly filter `user=request.user`.
- **Role-Based Admin Guard**: `IsAdminRole` enforces administrator privileges on user management, system analytics, recommendation editing, and system-wide CSV exports.

## 4. Rate Limiting & Origin Restrictions
- **Inference Throttling**: `ClassifyRateThrottle` (`CLASSIFY_RATE_LIMIT`, default `30/min`) protects classification endpoints from abuse.
- **CORS / CSRF**: Restricted via `CORS_ALLOWED_ORIGINS` and `CSRF_TRUSTED_ORIGINS`.
- **Safe Error Responses**: `ecosort_exception_handler` prevents internal stack traces or environment configuration from leaking in HTTP responses.

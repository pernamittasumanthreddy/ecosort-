import io
import zipfile
from unittest.mock import MagicMock, patch

import pytest

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_complete_authenticated_user_journey(
    api_client, seed_categories, make_test_image
):
    # 1. Register new user
    reg = api_client.post(
        "/api/v1/auth/register/",
        {
            "username": "e2e_sorter",
            "email": "e2e@ecosort.local",
            "first_name": "E2E",
            "last_name": "Tester",
            "password": "E2EPassword123!",
            "password_confirm": "E2EPassword123!",
            "organization": "City Recycling Hub",
            "location": "Austin",
        },
        format="json",
    )
    assert reg.status_code == 201

    # 2. Login & Refresh Token Rotation
    login = api_client.post(
        "/api/v1/auth/login/",
        {"username": "e2e@ecosort.local", "password": "E2EPassword123!"},
        format="json",
    )
    assert login.status_code == 200
    refresh_1 = login.data["refresh"]

    refreshed = api_client.post(
        "/api/v1/auth/refresh/", {"refresh": refresh_1}, format="json"
    )
    assert refreshed.status_code == 200
    access = refreshed.data["access"]
    refresh_2 = refreshed.data["refresh"]

    api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access}")

    # 3. Profile Update
    prof = api_client.patch(
        "/api/v1/auth/profile/",
        {"bio": "Campus waste audit lead"},
        format="json",
    )
    assert prof.status_code == 200
    assert prof.data["profile"]["bio"] == "Campus waste audit lead"

    # 4. Single & Batch Classifications
    mock_service = MagicMock()
    mock_service.predict.side_effect = [
        PredictionResult(
            predicted_class="Plastic",
            confidence=0.92,
            confidence_percentage=92.0,
            top_predictions=[{"category": "Plastic", "confidence": 0.92, "percentage": 92.0}],
            processing_time_ms=25.0,
            model_version="mobilenetv2-v1.0",
        ),
        PredictionResult(
            predicted_class="Glass",
            confidence=0.89,
            confidence_percentage=89.0,
            top_predictions=[{"category": "Glass", "confidence": 0.89, "percentage": 89.0}],
            processing_time_ms=27.0,
            model_version="mobilenetv2-v1.0",
        ),
    ]

    with patch("classification.views.get_classifier_service", return_value=mock_service):
        single = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image("pet.jpg"), "capture_source": "camera"},
            format="multipart",
        )
        assert single.status_code == 201
        first_id = single.data["id"]

        batch = api_client.post(
            "/api/v1/classify/batch/",
            {"images": [make_test_image("jar.jpg")]},
            format="multipart",
        )
        assert batch.status_code == 201
        assert batch.data["processed_count"] == 1

    # 5. History Search, Filtering & Accuracy Feedback
    filtered = api_client.get("/api/v1/history/?category=plastic&date_range=today")
    assert filtered.status_code == 200
    assert filtered.data["count"] == 1

    fb = api_client.patch(
        f"/api/v1/history/{first_id}/feedback/",
        {"feedback_status": "accurate", "notes": "Clear PET bottle"},
        format="json",
    )
    assert fb.status_code == 200
    assert fb.data["feedback_status"] == "accurate"

    # 6. Dashboard & Public Impact Stats
    dash = api_client.get("/api/v1/dashboard/analytics/?date_range=today")
    assert dash.status_code == 200
    assert dash.data["total_classifications"] == 2
    assert dash.data["plastic_count"] == 1
    assert dash.data["glass_count"] == 1

    impact = api_client.get("/api/v1/impact/")
    assert impact.status_code == 200
    assert impact.data["total_classifications"] >= 2

    # 7. CSV, JSON, and ZIP Archive Exports
    assert api_client.get("/api/v1/reports/export/csv/").status_code == 200
    assert api_client.get("/api/v1/reports/export/json/").status_code == 200
    zip_res = api_client.get("/api/v1/reports/export/archive/")
    assert zip_res.status_code == 200
    with zipfile.ZipFile(io.BytesIO(zip_res.content), "r") as zf:
        assert "classifications.csv" in zf.namelist()

    # 8. Delete Record & Confirm History Count Decrements
    del_res = api_client.delete(f"/api/v1/history/{first_id}/")
    assert del_res.status_code == 204
    remaining = api_client.get("/api/v1/history/")
    assert remaining.data["count"] == 1

    # 9. Logout Blacklists Refresh Token
    out = api_client.post(
        "/api/v1/auth/logout/", {"refresh": refresh_2}, format="json"
    )
    assert out.status_code == 200
    reuse = api_client.post(
        "/api/v1/auth/refresh/", {"refresh": refresh_2}, format="json"
    )
    assert reuse.status_code == 401

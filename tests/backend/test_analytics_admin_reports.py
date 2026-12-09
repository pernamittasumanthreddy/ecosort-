from unittest.mock import MagicMock, patch

import pytest

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_dashboard_csv_and_admin_rbac(api_client, seed_categories, create_user, make_test_image):
    regular = create_user(username="member", email="member@example.com", is_staff=False)
    admin = create_user(username="adminuser", email="admin@example.com", is_staff=True)

    mock_service = MagicMock()
    mock_service.predict.return_value = PredictionResult(
        predicted_class="Organic Waste",
        confidence=0.88,
        confidence_percentage=88.0,
        top_predictions=[
            {"category": "Organic Waste", "confidence": 0.88, "percentage": 88.0},
            {"category": "Paper", "confidence": 0.08, "percentage": 8.0},
            {"category": "Plastic", "confidence": 0.04, "percentage": 4.0},
        ],
        processing_time_ms=35.0,
        model_version="mobilenetv2-v1.0",
    )

    api_client.force_authenticate(user=regular)
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        res = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image(), "capture_source": "upload"},
            format="multipart",
        )
    assert res.status_code == 201

    # Dashboard calculations
    dash = api_client.get("/api/v1/dashboard/analytics/?date_range=today")
    assert dash.status_code == 200
    assert dash.data["total_classifications"] == 1
    assert dash.data["organic_count"] == 1
    assert dash.data["most_frequent_category"] == "Organic Waste"

    # CSV Export
    csv_res = api_client.get("/api/v1/reports/export/csv/")
    assert csv_res.status_code == 200
    assert "text/csv" in csv_res["Content-Type"]
    body = csv_res.content.decode("utf-8")
    assert "Organic Waste" in body

    # Non-admin blocked from admin endpoints
    assert api_client.get("/api/v1/admin/analytics/").status_code == 403
    assert api_client.get("/api/v1/auth/admin/users/").status_code == 403
    assert api_client.get("/api/v1/reports/admin/export/csv/").status_code == 403

    # Admin can inspect analytics, users, and export all CSV
    api_client.force_authenticate(user=admin)
    admin_dash = api_client.get("/api/v1/admin/analytics/")
    assert admin_dash.status_code == 200
    assert admin_dash.data["total_classifications"] == 1
    assert admin_dash.data["total_users"] == 2

    admin_users = api_client.get("/api/v1/auth/admin/users/")
    assert admin_users.status_code == 200
    assert admin_users.data["count"] == 2

    admin_csv = api_client.get("/api/v1/reports/admin/export/csv/")
    assert admin_csv.status_code == 200
    assert "member" in admin_csv.content.decode("utf-8")

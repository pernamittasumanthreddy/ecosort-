from unittest.mock import MagicMock, patch

import pytest

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_admin_can_filter_classifications_by_feedback_status(
    api_client, seed_categories, create_user, make_test_image
):
    user = create_user(username="fb_filter_user", email="fbf@example.com", is_staff=False)
    admin = create_user(username="fb_filter_admin", email="fba@example.com", is_staff=True)

    mock_service = MagicMock()
    mock_service.predict.return_value = PredictionResult(
        predicted_class="Metal",
        confidence=0.81,
        confidence_percentage=81.0,
        top_predictions=[{"category": "Metal", "confidence": 0.81, "percentage": 81.0}],
        processing_time_ms=24.0,
        model_version="mobilenetv2-v1.0",
    )

    api_client.force_authenticate(user=user)
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        r1 = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image("m1.jpg"), "capture_source": "upload"},
            format="multipart",
        )
        r2 = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image("m2.jpg"), "capture_source": "upload"},
            format="multipart",
        )

    api_client.patch(
        f"/api/v1/history/{r1.data['id']}/feedback/",
        {"feedback_status": "incorrect", "user_corrected_label": "Plastic"},
        format="json",
    )
    api_client.patch(
        f"/api/v1/history/{r2.data['id']}/feedback/",
        {"feedback_status": "accurate"},
        format="json",
    )

    api_client.force_authenticate(user=admin)
    flagged = api_client.get("/api/v1/admin/classifications/?feedback_status=incorrect")
    assert flagged.status_code == 200
    assert flagged.data["count"] == 1
    assert flagged.data["results"][0]["id"] == r1.data["id"]

    accurate = api_client.get("/api/v1/admin/classifications/?feedback_status=accurate")
    assert accurate.status_code == 200
    assert accurate.data["count"] == 1
    assert accurate.data["results"][0]["id"] == r2.data["id"]

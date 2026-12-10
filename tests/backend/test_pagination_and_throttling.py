from unittest.mock import MagicMock, patch

import pytest
from django.core.cache import cache

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_history_pagination_ordering_and_capture_source_filter(
    api_client, seed_categories, create_user, make_test_image
):
    user = create_user(username="pag_user", email="pag@example.com")
    api_client.force_authenticate(user=user)

    mock_service = MagicMock()
    mock_service.predict.return_value = PredictionResult(
        predicted_class="Paper",
        confidence=0.85,
        confidence_percentage=85.0,
        top_predictions=[{"category": "Paper", "confidence": 0.85, "percentage": 85.0}],
        processing_time_ms=19.0,
        model_version="mobilenetv2-v1.0",
    )

    with patch("classification.views.get_classifier_service", return_value=mock_service):
        for i in range(14):
            source = "camera" if i % 2 == 0 else "upload"
            res = api_client.post(
                "/api/v1/classify/",
                {"image": make_test_image(f"item_{i}.jpg"), "capture_source": source},
                format="multipart",
            )
            assert res.status_code == 201

    page1 = api_client.get("/api/v1/history/")
    assert page1.status_code == 200
    assert page1.data["count"] == 14
    assert len(page1.data["results"]) == 12
    assert page1.data["next"] is not None

    page2 = api_client.get("/api/v1/history/?page=2")
    assert page2.status_code == 200
    assert len(page2.data["results"]) == 2

    camera_only = api_client.get("/api/v1/history/?capture_source=camera")
    assert camera_only.status_code == 200
    assert camera_only.data["count"] == 7


@pytest.mark.django_db
def test_classify_rate_throttle_and_safe_exception_handler(
    api_client, seed_categories, make_test_image
):
    cache.clear()
    with patch("common.throttling.ClassifyRateThrottle.get_rate", return_value="2/min"):
        mock_service = MagicMock()
        mock_service.predict.return_value = PredictionResult(
            predicted_class="Glass",
            confidence=0.90,
            confidence_percentage=90.0,
            top_predictions=[{"category": "Glass", "confidence": 0.90, "percentage": 90.0}],
            processing_time_ms=20.0,
            model_version="mobilenetv2-v1.0",
        )
        with patch("classification.views.get_classifier_service", return_value=mock_service):
            r1 = api_client.post("/api/v1/classify/", {"image": make_test_image("1.jpg")}, format="multipart")
            r2 = api_client.post("/api/v1/classify/", {"image": make_test_image("2.jpg")}, format="multipart")
            r3 = api_client.post("/api/v1/classify/", {"image": make_test_image("3.jpg")}, format="multipart")
    cache.clear()

    assert r1.status_code == 201
    assert r2.status_code == 201
    assert r3.status_code == 429

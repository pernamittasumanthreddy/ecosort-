from unittest.mock import MagicMock, patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from ml.inference.predictor import ModelUnavailableError, PredictionResult


@pytest.mark.django_db
def test_invalid_file_rejection(api_client, seed_categories):
    # Spoofed extension with non-image bytes
    fake_jpg = SimpleUploadedFile("bad.jpg", b"not-a-real-jpeg-header", content_type="image/jpeg")
    res = api_client.post("/api/v1/classify/", {"image": fake_jpg}, format="multipart")
    assert res.status_code == 400
    assert res.data["code"] == "invalid_image"

    # Unsupported extension
    txt_file = SimpleUploadedFile("notes.txt", b"hello", content_type="text/plain")
    res_txt = api_client.post("/api/v1/classify/", {"image": txt_file}, format="multipart")
    assert res_txt.status_code == 400


@pytest.mark.django_db
def test_model_unavailable_returns_503_not_fake_prediction(api_client, seed_categories, make_test_image):
    mock_service = MagicMock()
    mock_service.predict.side_effect = ModelUnavailableError("Weights missing")

    with patch("classification.views.get_classifier_service", return_value=mock_service):
        res = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image(), "capture_source": "upload"},
            format="multipart",
        )
    assert res.status_code == 503
    assert res.data["code"] == "model_unavailable"


@pytest.mark.django_db
def test_classification_history_isolation_and_deletion(
    api_client, seed_categories, create_user, make_test_image
):
    alice = create_user(username="alice", email="alice@example.com")
    bob = create_user(username="bob", email="bob@example.com")

    mock_prediction = PredictionResult(
        predicted_class="Plastic",
        confidence=0.9123,
        confidence_percentage=91.23,
        top_predictions=[
            {"category": "Plastic", "confidence": 0.9123, "percentage": 91.23},
            {"category": "Glass", "confidence": 0.052, "percentage": 5.2},
            {"category": "Metal", "confidence": 0.021, "percentage": 2.1},
        ],
        processing_time_ms=48.5,
        model_version="mobilenetv2-v1.0",
    )
    mock_service = MagicMock()
    mock_service.predict.return_value = mock_prediction

    api_client.force_authenticate(user=alice)
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        res = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image(), "capture_source": "camera"},
            format="multipart",
        )
    assert res.status_code == 201
    assert res.data["predicted_label"] == "Plastic"
    assert len(res.data["top_predictions"]) == 3
    assert res.data["recommendation"]["category_name"] == "Plastic"
    assert res.data["saved_to_history"] is True
    record_id = res.data["id"]

    # Alice sees her record and can filter it
    hist_res = api_client.get("/api/v1/history/?category=plastic")
    assert hist_res.status_code == 200
    assert hist_res.data["count"] == 1

    # Bob cannot access or delete Alice's record
    api_client.force_authenticate(user=bob)
    bob_hist = api_client.get("/api/v1/history/")
    assert bob_hist.status_code == 200
    assert bob_hist.data["count"] == 0

    bob_detail = api_client.get(f"/api/v1/history/{record_id}/")
    assert bob_detail.status_code == 404

    bob_del = api_client.delete(f"/api/v1/history/{record_id}/")
    assert bob_del.status_code == 404

    # Alice deletes her own record
    api_client.force_authenticate(user=alice)
    del_res = api_client.delete(f"/api/v1/history/{record_id}/")
    assert del_res.status_code == 204

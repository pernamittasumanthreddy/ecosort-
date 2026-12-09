from unittest.mock import MagicMock, patch

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_batch_classification_mixed_valid_and_invalid(
    api_client, seed_categories, create_user, make_test_image
):
    user = create_user(username="batcher", email="batch@example.com")
    api_client.force_authenticate(user=user)

    mock_service = MagicMock()
    mock_service.predict.side_effect = [
        PredictionResult(
            predicted_class="Plastic",
            confidence=0.91,
            confidence_percentage=91.0,
            top_predictions=[{"category": "Plastic", "confidence": 0.91, "percentage": 91.0}],
            processing_time_ms=28.4,
            model_version="mobilenetv2-v1.0",
        ),
        PredictionResult(
            predicted_class="Metal",
            confidence=0.87,
            confidence_percentage=87.0,
            top_predictions=[{"category": "Metal", "confidence": 0.87, "percentage": 87.0}],
            processing_time_ms=26.1,
            model_version="mobilenetv2-v1.0",
        ),
    ]

    bad_file = SimpleUploadedFile("bad.txt", b"not-an-image", content_type="text/plain")
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        res = api_client.post(
            "/api/v1/classify/batch/",
            {
                "images": [
                    make_test_image("bottle.jpg"),
                    bad_file,
                    make_test_image("can.jpg"),
                ]
            },
            format="multipart",
        )

    assert res.status_code == 201
    assert res.data["total_submitted"] == 3
    assert res.data["processed_count"] == 2
    assert res.data["error_count"] == 1
    assert res.data["category_summary"] == {"Plastic": 1, "Metal": 1}


@pytest.mark.django_db
def test_history_feedback_and_json_report_export(
    api_client, seed_categories, create_user, make_test_image
):
    alice = create_user(username="feedback_alice", email="fb_alice@example.com")
    bob = create_user(username="feedback_bob", email="fb_bob@example.com")

    mock_service = MagicMock()
    mock_service.predict.return_value = PredictionResult(
        predicted_class="Paper",
        confidence=0.79,
        confidence_percentage=79.0,
        top_predictions=[{"category": "Paper", "confidence": 0.79, "percentage": 79.0}],
        processing_time_ms=31.2,
        model_version="mobilenetv2-v1.0",
    )

    api_client.force_authenticate(user=alice)
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        create_res = api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image("box.jpg"), "capture_source": "upload"},
            format="multipart",
        )
    record_id = create_res.data["id"]

    # Bob cannot submit feedback on Alice's record
    api_client.force_authenticate(user=bob)
    bob_fb = api_client.patch(
        f"/api/v1/history/{record_id}/feedback/",
        {"feedback_status": "accurate"},
        format="json",
    )
    assert bob_fb.status_code == 404

    # Alice submits feedback
    api_client.force_authenticate(user=alice)
    fb_res = api_client.patch(
        f"/api/v1/history/{record_id}/feedback/",
        {
            "feedback_status": "incorrect",
            "user_corrected_label": "Plastic",
            "notes": "Glossy laminated wrapper confused the classifier.",
        },
        format="json",
    )
    assert fb_res.status_code == 200
    assert fb_res.data["feedback_status"] == "incorrect"
    assert fb_res.data["user_corrected_label"] == "Plastic"

    # JSON export
    json_res = api_client.get("/api/v1/reports/export/json/")
    assert json_res.status_code == 200
    assert "application/json" in json_res["Content-Type"]
    body = json_res.content.decode("utf-8")
    assert "Glossy laminated wrapper" in body

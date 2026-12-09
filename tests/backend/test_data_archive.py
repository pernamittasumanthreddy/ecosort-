import io
import json
import zipfile
from unittest.mock import MagicMock, patch

import pytest

from ml.inference.predictor import PredictionResult


@pytest.mark.django_db
def test_user_data_archive_zip_isolation_and_contents(
    api_client, seed_categories, create_user, make_test_image
):
    alice = create_user(username="zip_alice", email="zip_alice@example.com")
    bob = create_user(username="zip_bob", email="zip_bob@example.com")

    mock_service = MagicMock()
    mock_service.predict.return_value = PredictionResult(
        predicted_class="Glass",
        confidence=0.94,
        confidence_percentage=94.0,
        top_predictions=[{"category": "Glass", "confidence": 0.94, "percentage": 94.0}],
        processing_time_ms=22.0,
        model_version="mobilenetv2-v1.0",
    )

    api_client.force_authenticate(user=alice)
    with patch("classification.views.get_classifier_service", return_value=mock_service):
        api_client.post(
            "/api/v1/classify/",
            {"image": make_test_image("jar.jpg"), "capture_source": "upload"},
            format="multipart",
        )

    res = api_client.get("/api/v1/reports/export/archive/")
    assert res.status_code == 200
    assert res["Content-Type"] == "application/zip"

    with zipfile.ZipFile(io.BytesIO(res.content), "r") as zf:
        names = set(zf.namelist())
        assert names == {"profile.json", "classifications.json", "classifications.csv"}
        profile = json.loads(zf.read("profile.json").decode("utf-8"))
        assert profile["username"] == "zip_alice"
        records = json.loads(zf.read("classifications.json").decode("utf-8"))
        assert len(records) == 1
        assert records[0]["predicted_category"] == "Glass"

    # Bob's archive must not include Alice's records
    api_client.force_authenticate(user=bob)
    bob_res = api_client.get("/api/v1/reports/export/archive/")
    assert bob_res.status_code == 200
    with zipfile.ZipFile(io.BytesIO(bob_res.content), "r") as zf:
        bob_records = json.loads(zf.read("classifications.json").decode("utf-8"))
        assert bob_records == []

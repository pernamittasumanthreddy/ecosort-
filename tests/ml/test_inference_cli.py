import json
from pathlib import Path

import pytest
from PIL import Image

from ml.inference.cli import main
from ml.inference.predictor import DEFAULT_MODEL_PATH


def test_cli_returns_2_for_missing_file():
    code = main(["nonexistent_waste_item.jpg"])
    assert code == 2


def test_cli_returns_3_when_model_missing(tmp_path: Path):
    img_path = tmp_path / "sample.jpg"
    Image.new("RGB", (224, 224), color=(80, 140, 90)).save(img_path)
    code = main([str(img_path), "--model-path", str(tmp_path / "missing.keras")])
    assert code == 3


def test_cli_json_and_quality_output(tmp_path: Path, capsys):
    if not DEFAULT_MODEL_PATH.exists():
        pytest.skip("Trained MobileNetV2 model not available.")
    img_path = tmp_path / "sample.jpg"
    Image.new("RGB", (224, 224), color=(50, 130, 80)).save(img_path)
    code = main([str(img_path), "--json", "--quality"])
    assert code == 0
    out = json.loads(capsys.readouterr().out)
    assert "predicted_class" in out
    assert "quality" in out
    assert out["quality"]["width"] == 224

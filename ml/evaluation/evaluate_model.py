"""Evaluate the trained EcoSort MobileNetV2 model on the held-out test set."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import matplotlib
import numpy as np
import tensorflow as tf
from sklearn.metrics import (
    accuracy_score,
    classification_report,
    confusion_matrix,
    precision_recall_fscore_support,
)

matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parents[1]
TEST_DIR = BASE_DIR / "datasets" / "processed" / "test"
MODELS_DIR = BASE_DIR / "models"
MODEL_PATH = MODELS_DIR / "ecosort_mobilenetv2.keras"
INDICES_PATH = MODELS_DIR / "class_indices.json"
METRICS_OUT = MODELS_DIR / "evaluation_metrics.json"
CM_PLOT_OUT = MODELS_DIR / "confusion_matrix.png"
IMG_SIZE = (224, 224)


def evaluate() -> dict:
    """Run evaluation on test split and persist metrics + confusion matrix."""
    if not MODEL_PATH.exists():
        raise FileNotFoundError(f"Model not found at {MODEL_PATH}")
    if not TEST_DIR.exists():
        raise FileNotFoundError(f"Test dataset not found at {TEST_DIR}")

    with open(INDICES_PATH, "r", encoding="utf-8") as fh:
        idx_map = json.load(fh)
    class_names = [idx_map[str(i)] for i in range(len(idx_map))]

    test_ds_raw = tf.keras.utils.image_dataset_from_directory(
        TEST_DIR,
        image_size=IMG_SIZE,
        batch_size=32,
        label_mode="int",
        shuffle=False,
        class_names=class_names,
    )
    scale_layer = tf.keras.layers.Rescaling(1.0 / 127.5, offset=-1.0)
    test_ds = test_ds_raw.map(lambda x, y: (scale_layer(x), y))

    model = tf.keras.models.load_model(str(MODEL_PATH))

    y_true: list[int] = []
    y_pred: list[int] = []
    for batch_x, batch_y in test_ds:
        probs = model.predict(batch_x, verbose=0)
        y_true.extend(batch_y.numpy().tolist())
        y_pred.extend(np.argmax(probs, axis=1).tolist())

    accuracy = float(accuracy_score(y_true, y_pred))
    p_macro, r_macro, f1_macro, _ = precision_recall_fscore_support(
        y_true, y_pred, average="macro", zero_division=0
    )
    p_weighted, r_weighted, f1_weighted, _ = precision_recall_fscore_support(
        y_true, y_pred, average="weighted", zero_division=0
    )
    cm = confusion_matrix(y_true, y_pred).tolist()
    report_dict = classification_report(
        y_true, y_pred, target_names=class_names, output_dict=True, zero_division=0
    )

    per_class = {}
    for cls in class_names:
        stats = report_dict.get(cls, {})
        per_class[cls] = {
            "precision": round(float(stats.get("precision", 0.0)), 4),
            "recall": round(float(stats.get("recall", 0.0)), 4),
            "f1_score": round(float(stats.get("f1-score", 0.0)), 4),
            "support": int(stats.get("support", 0)),
        }

    metrics = {
        "evaluated_at": datetime.now(timezone.utc).isoformat(),
        "test_samples": len(y_true),
        "classes": class_names,
        "accuracy": round(accuracy, 4),
        "precision_macro": round(float(p_macro), 4),
        "recall_macro": round(float(r_macro), 4),
        "f1_macro": round(float(f1_macro), 4),
        "precision_weighted": round(float(p_weighted), 4),
        "recall_weighted": round(float(r_weighted), 4),
        "f1_weighted": round(float(f1_weighted), 4),
        "per_class": per_class,
        "confusion_matrix": cm,
    }

    with open(METRICS_OUT, "w", encoding="utf-8") as fh:
        json.dump(metrics, fh, indent=2)

    # Plot confusion matrix
    fig, ax = plt.subplots(figsize=(7, 6))
    cm_arr = np.array(cm)
    im = ax.imshow(cm_arr, interpolation="nearest", cmap=plt.cm.Greens)
    ax.figure.colorbar(im, ax=ax)
    ax.set(
        xticks=np.arange(len(class_names)),
        yticks=np.arange(len(class_names)),
        xticklabels=class_names,
        yticklabels=class_names,
        ylabel="True Category",
        xlabel="Predicted Category",
        title=f"EcoSort Test Confusion Matrix (Acc: {accuracy * 100:.1f}%)",
    )
    plt.setp(ax.get_xticklabels(), rotation=30, ha="right", rotation_mode="anchor")
    thresh = cm_arr.max() / 2.0 if cm_arr.size else 0
    for i in range(cm_arr.shape[0]):
        for j in range(cm_arr.shape[1]):
            ax.text(
                j,
                i,
                format(cm_arr[i, j], "d"),
                ha="center",
                va="center",
                color="white" if cm_arr[i, j] > thresh else "#163D30",
            )
    fig.tight_layout()
    fig.savefig(CM_PLOT_OUT, dpi=150)
    plt.close(fig)

    print("Evaluation metrics saved to:", METRICS_OUT)
    print(json.dumps(metrics, indent=2))
    return metrics


if __name__ == "__main__":
    evaluate()

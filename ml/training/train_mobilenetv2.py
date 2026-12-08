"""Train EcoSort MobileNetV2 waste classification model using transfer learning + fine-tuning."""

from __future__ import annotations

import json
from datetime import datetime, timezone
from pathlib import Path

import matplotlib
import numpy as np
import tensorflow as tf
from sklearn.utils.class_weight import compute_class_weight

matplotlib.use("Agg")
import matplotlib.pyplot as plt

BASE_DIR = Path(__file__).resolve().parents[1]
PROCESSED_DIR = BASE_DIR / "datasets" / "processed"
MODELS_DIR = BASE_DIR / "models"
MODEL_OUT = MODELS_DIR / "ecosort_mobilenetv2.keras"
INDICES_OUT = MODELS_DIR / "class_indices.json"
METADATA_OUT = MODELS_DIR / "model_metadata.json"
HISTORY_PLOT_OUT = MODELS_DIR / "training_history.png"

IMG_SIZE = (224, 224)
BATCH_SIZE = 32
SEED = 42


def build_datasets():
    """Load train and validation image datasets from processed directories."""
    train_dir = PROCESSED_DIR / "train"
    val_dir = PROCESSED_DIR / "val"
    if not train_dir.exists() or not val_dir.exists():
        raise FileNotFoundError(
            "Processed dataset not found. Run 'python -m ml.datasets.prepare_dataset' first."
        )

    train_ds = tf.keras.utils.image_dataset_from_directory(
        train_dir,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="int",
        shuffle=True,
        seed=SEED,
    )
    val_ds = tf.keras.utils.image_dataset_from_directory(
        val_dir,
        image_size=IMG_SIZE,
        batch_size=BATCH_SIZE,
        label_mode="int",
        shuffle=False,
    )
    class_names = list(train_ds.class_names)

    autotune = tf.data.AUTOTUNE
    train_ds = train_ds.prefetch(autotune)
    val_ds = val_ds.prefetch(autotune)
    return train_ds, val_ds, class_names


def build_model(num_classes: int) -> tuple[tf.keras.Model, tf.keras.Model]:
    """Construct MobileNetV2 transfer-learning architecture with in-graph augmentation."""
    augmentation = tf.keras.Sequential(
        [
            tf.keras.layers.RandomFlip("horizontal"),
            tf.keras.layers.RandomRotation(0.12),
            tf.keras.layers.RandomZoom(0.12),
            tf.keras.layers.RandomContrast(0.1),
        ],
        name="data_augmentation",
    )

    base_model = tf.keras.applications.MobileNetV2(
        input_shape=(IMG_SIZE[0], IMG_SIZE[1], 3),
        include_top=False,
        weights="imagenet",
    )
    base_model.trainable = False

    inputs = tf.keras.Input(shape=(IMG_SIZE[0], IMG_SIZE[1], 3), name="image_input")
    # Input is already preprocessed to [-1, 1] by inference service OR raw [0, 255] during dataset loading.
    # For consistent training & inference, rescale [0, 255] -> [-1, 1] ONLY outside when using ImageDataGenerator;
    # here we map dataset [0, 255] via Rescaling(1./127.5, offset=-1) in the dataset pipeline so the saved model
    # expects [-1, 1] directly, matching ml.preprocessing.image_utils.preprocess_for_mobilenetv2!
    x = augmentation(inputs)
    x = base_model(x, training=False)
    x = tf.keras.layers.GlobalAveragePooling2D()(x)
    x = tf.keras.layers.Dropout(0.3)(x)
    x = tf.keras.layers.Dense(128, activation="relu")(x)
    x = tf.keras.layers.Dropout(0.2)(x)
    outputs = tf.keras.layers.Dense(num_classes, activation="softmax", name="predictions")(x)

    model = tf.keras.Model(inputs=inputs, outputs=outputs, name="EcoSortMobileNetV2")
    return model, base_model


def _compute_weights(train_dir: Path, class_names: list[str]) -> dict[int, float]:
    labels: list[int] = []
    for idx, cls in enumerate(class_names):
        count = len(list((train_dir / cls).glob("*.jpg")))
        labels.extend([idx] * count)
    unique = np.arange(len(class_names))
    weights = compute_class_weight(class_weight="balanced", classes=unique, y=np.array(labels))
    return {int(i): float(w) for i, w in zip(unique, weights)}


def _plot_history(hist1, hist2) -> None:
    acc = hist1.history.get("accuracy", []) + hist2.history.get("accuracy", [])
    val_acc = hist1.history.get("val_accuracy", []) + hist2.history.get("val_accuracy", [])
    loss = hist1.history.get("loss", []) + hist2.history.get("loss", [])
    val_loss = hist1.history.get("val_loss", []) + hist2.history.get("val_loss", [])

    fig, axes = plt.subplots(1, 2, figsize=(11, 4))
    axes[0].plot(acc, label="Train Accuracy", color="#245B45")
    axes[0].plot(val_acc, label="Val Accuracy", color="#A7C957")
    axes[0].axvline(x=len(hist1.history.get("accuracy", [])) - 0.5, color="#777D77", linestyle="--", label="Fine-tune Start")
    axes[0].set_title("Model Accuracy")
    axes[0].set_xlabel("Epoch")
    axes[0].set_ylabel("Accuracy")
    axes[0].legend()

    axes[1].plot(loss, label="Train Loss", color="#245B45")
    axes[1].plot(val_loss, label="Val Loss", color="#D97706")
    axes[1].axvline(x=len(hist1.history.get("loss", [])) - 0.5, color="#777D77", linestyle="--", label="Fine-tune Start")
    axes[1].set_title("Model Loss")
    axes[1].set_xlabel("Epoch")
    axes[1].set_ylabel("Loss")
    axes[1].legend()

    fig.tight_layout()
    fig.savefig(HISTORY_PLOT_OUT, dpi=140)
    plt.close(fig)


def train(feature_epochs: int = 5, finetune_epochs: int = 5) -> dict:
    """Run two-stage MobileNetV2 training and save model artifacts."""
    tf.keras.utils.set_random_seed(SEED)
    MODELS_DIR.mkdir(parents=True, exist_ok=True)

    train_ds_raw, val_ds_raw, class_names = build_datasets()
    class_indices = {str(idx): name for idx, name in enumerate(class_names)}
    with open(INDICES_OUT, "w", encoding="utf-8") as fh:
        json.dump(class_indices, fh, indent=2)
    scale_layer = tf.keras.layers.Rescaling(1.0 / 127.5, offset=-1.0)
    train_ds = train_ds_raw.map(lambda x, y: (scale_layer(x), y), num_parallel_calls=tf.data.AUTOTUNE)
    val_ds = val_ds_raw.map(lambda x, y: (scale_layer(x), y), num_parallel_calls=tf.data.AUTOTUNE)

    class_weights = _compute_weights(PROCESSED_DIR / "train", class_names)
    model, base_model = build_model(len(class_names))

    # Stage 1: Feature extraction
    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=1e-3),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks_stage1 = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=3, restore_best_weights=True
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(MODEL_OUT), monitor="val_accuracy", save_best_only=True
        ),
    ]
    print("=== Stage 1: Feature Extraction ===")
    hist1 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=feature_epochs,
        class_weight=class_weights,
        callbacks=callbacks_stage1,
        verbose=1,
    )

    # Stage 2: Fine-tuning top layers
    base_model.trainable = True
    for layer in base_model.layers[:-30]:
        layer.trainable = False
    for layer in base_model.layers:
        if isinstance(layer, tf.keras.layers.BatchNormalization):
            layer.trainable = False

    model.compile(
        optimizer=tf.keras.optimizers.Adam(learning_rate=2e-5),
        loss="sparse_categorical_crossentropy",
        metrics=["accuracy"],
    )
    callbacks_stage2 = [
        tf.keras.callbacks.EarlyStopping(
            monitor="val_loss", patience=3, restore_best_weights=True
        ),
        tf.keras.callbacks.ReduceLROnPlateau(
            monitor="val_loss", factor=0.5, patience=2, min_lr=1e-6
        ),
        tf.keras.callbacks.ModelCheckpoint(
            filepath=str(MODEL_OUT), monitor="val_accuracy", save_best_only=True
        ),
    ]
    print("=== Stage 2: Fine-Tuning Top 30 Layers ===")
    hist2 = model.fit(
        train_ds,
        validation_data=val_ds,
        epochs=finetune_epochs,
        class_weight=class_weights,
        callbacks=callbacks_stage2,
        verbose=1,
    )

    # Save class index mapping & metadata
    class_indices = {str(idx): name for idx, name in enumerate(class_names)}
    with open(INDICES_OUT, "w", encoding="utf-8") as fh:
        json.dump(class_indices, fh, indent=2)

    metadata = {
        "version": "mobilenetv2-v1.0",
        "architecture": "MobileNetV2 (ImageNet transfer learning + fine-tuning)",
        "input_size": list(IMG_SIZE),
        "classes": class_names,
        "trained_at": datetime.now(timezone.utc).isoformat(),
        "best_val_accuracy": float(
            max(
                hist1.history.get("val_accuracy", [0.0])
                + hist2.history.get("val_accuracy", [0.0])
            )
        ),
    }
    with open(METADATA_OUT, "w", encoding="utf-8") as fh:
        json.dump(metadata, fh, indent=2)

    _plot_history(hist1, hist2)
    print(f"Training complete. Model saved to {MODEL_OUT}")
    return metadata


if __name__ == "__main__":
    train()

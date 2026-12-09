# EcoSort Machine Learning Documentation

## Target Classes
EcoSort classifies waste images into five primary categories:
1. `Glass`
2. `Metal`
3. `Organic Waste`
4. `Paper`
5. `Plastic`

## Dataset Audit & Balancing
- **TrashNet (`garythung/trashnet`)** contains 6 classes: `glass`, `paper`, `cardboard`, `plastic`, `metal`, and `trash`.
- **Gap Identified**: TrashNet does **not** contain an `Organic Waste` class, and its `trash` folder consists of mixed non-organic refuse.
- **Resolution**:
  - `plastic` -> `Plastic`, `metal` -> `Metal`, `glass` -> `Glass`
  - `paper` + `cardboard` -> `Paper`
  - `trash` excluded to prevent mislabeling non-compostable waste as organic
  - `Organic Waste` sourced from `Patipol-BKK/alphatrash-dataset` (`organic/` class)
- All images are validated for integrity, converted to RGB with EXIF orientation normalization, capped/balanced per class, and split stratified 70% train / 15% validation / 15% test (`ml/datasets/dataset_audit.json`).

## Model Architecture & Training (`ml/training/train_mobilenetv2.py`)
- Backbone: `MobileNetV2` pretrained on ImageNet (`input_shape=(224, 224, 3)`, `include_top=False`).
- In-graph augmentation: random horizontal flip, rotation, zoom, and contrast.
- Head: `GlobalAveragePooling2D` -> `Dropout(0.3)` -> `Dense(128, relu)` -> `Dropout(0.2)` -> `Dense(5, softmax)`.
- Stage 1: Feature extraction with frozen base model (`Adam(1e-3)`), class weighting, `EarlyStopping`, and `ModelCheckpoint`.
- Stage 2: Fine-tuning of top 30 MobileNetV2 layers (keeping `BatchNormalization` frozen) with `Adam(2e-5)` and `ReduceLROnPlateau`.

## Evaluation (`ml/evaluation/evaluate_model.py`)
- Evaluated strictly on the held-out `test` split.
- Computes Accuracy, Macro/Weighted Precision, Recall, F1-score, per-class metrics, and Confusion Matrix (`ml/models/evaluation_metrics.json` & `ml/models/confusion_matrix.png`).

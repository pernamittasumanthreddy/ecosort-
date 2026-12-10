from ml.preprocessing.image_utils import CANONICAL_CLASSES

def test_canonical_classes_exact() -> None:
    assert CANONICAL_CLASSES == ['Glass', 'Metal', 'Organic Waste', 'Paper', 'Plastic']

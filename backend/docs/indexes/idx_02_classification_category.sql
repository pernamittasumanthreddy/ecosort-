-- Query index proposal for classification_classificationrecord
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_02_classification_category ON classification_classificationrecord (predicted_category_id, confidence_score);

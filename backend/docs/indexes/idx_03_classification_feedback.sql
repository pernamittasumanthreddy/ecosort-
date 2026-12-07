-- Query index proposal for classification_classificationrecord
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_03_classification_feedback ON classification_classificationrecord (feedback_status, created_at);

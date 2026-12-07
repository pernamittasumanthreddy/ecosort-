-- Query index proposal for classification_classificationrecord
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_10_classification_capture_src ON classification_classificationrecord (capture_source, created_at);

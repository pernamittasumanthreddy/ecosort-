-- Query index proposal for classification_classificationrecord
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_01_classification_user_created ON classification_classificationrecord (user_id, created_at DESC);

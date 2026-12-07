-- Query index proposal for recommendations_disposalrecommendation
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_05_recommendations_category ON recommendations_disposalrecommendation (category_id, updated_at);

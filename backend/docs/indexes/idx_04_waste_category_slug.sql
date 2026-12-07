-- Query index proposal for waste_categories_wastecategory
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_04_waste_category_slug ON waste_categories_wastecategory (slug, recyclable);

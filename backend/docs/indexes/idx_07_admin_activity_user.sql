-- Query index proposal for common_adminactivitylog
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_07_admin_activity_user ON common_adminactivitylog (admin_user_id, created_at DESC);

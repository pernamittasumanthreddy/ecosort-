-- Query index proposal for common_adminactivitylog
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_06_admin_activity_action ON common_adminactivitylog (action, created_at DESC);

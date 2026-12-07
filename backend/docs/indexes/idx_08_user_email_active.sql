-- Query index proposal for accounts_user
CREATE INDEX CONCURRENTLY IF NOT EXISTS idx_08_user_email_active ON accounts_user (email, is_active);

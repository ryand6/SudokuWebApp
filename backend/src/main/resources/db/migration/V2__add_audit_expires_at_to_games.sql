ALTER TABLE games
ADD COLUMN audit_expires_at TIMESTAMP(6) WITH TIME ZONE;

CREATE INDEX idx_games_audit_expires_at
ON games (audit_expires_at)
WHERE audit_expires_at IS NOT NULL;

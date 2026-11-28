UPDATE games
SET audit_expires_at = game_ended_at + INTERVAL '30 days'
WHERE game_ended_at IS NOT NULL
    AND audit_expires_at IS NULL;

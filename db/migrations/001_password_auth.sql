-- Migration 001: Replace birthdate-as-PIN with salted password auth + persistent rate limiting + orphan cleanup trigger

ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS auth_migrated BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;
ALTER TABLE users ALTER COLUMN pin_hash DROP NOT NULL;

CREATE OR REPLACE FUNCTION delete_orphan_user_on_profile_delete()
RETURNS TRIGGER AS $$
BEGIN
  DELETE FROM users WHERE id = OLD.user_id;
  RETURN OLD;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_delete_user_after_profile_delete ON profiles;
CREATE TRIGGER trg_delete_user_after_profile_delete
AFTER DELETE ON profiles
FOR EACH ROW
EXECUTE FUNCTION delete_orphan_user_on_profile_delete();

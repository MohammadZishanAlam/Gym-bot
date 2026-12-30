-- Gymbot AI Relational Schema (Neon Serverless PostgreSQL)
-- Run this once in your Neon SQL Editor (https://console.neon.tech)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Core user accounts (Phone number required at registration, optional unique username, salted scrypt password hash)
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone_number TEXT NOT NULL UNIQUE,
  username TEXT UNIQUE,
  password_hash TEXT,
  pin_hash TEXT,
  auth_migrated BOOLEAN NOT NULL DEFAULT FALSE,
  failed_login_attempts INTEGER NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Personal biometric profile (1:1 with users)
CREATE TABLE IF NOT EXISTS profiles (
  user_id UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  date_of_birth DATE NOT NULL,
  gender TEXT NOT NULL CHECK (gender IN ('male', 'female')),
  height_cm NUMERIC(5,2) NOT NULL CHECK (height_cm > 0),
  starting_weight_kg NUMERIC(5,2) NOT NULL CHECK (starting_weight_kg > 0),
  weight_kg NUMERIC(5,2) NOT NULL CHECK (weight_kg > 0),
  target_weight_kg NUMERIC(5,2) NOT NULL CHECK (target_weight_kg > 0),
  activity_level TEXT NOT NULL CHECK (activity_level IN ('sedentary', 'light', 'moderate', 'active', 'very_active')),
  fitness_goal TEXT NOT NULL CHECK (fitness_goal IN ('fat_loss', 'muscle_gain', 'maintenance', 'endurance')),
  dietary_preference TEXT NOT NULL DEFAULT 'non_veg' CHECK (dietary_preference IN ('non_veg', 'vegetarian', 'vegan', 'keto')),
  neck_cm NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  hip_cm NUMERIC(5,2),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Keep users and profiles 1:1 even if a row is removed from profiles directly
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

-- 3. Timestamped progress snapshots over time (1:N with users)
CREATE TABLE IF NOT EXISTS progress_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  weight_kg NUMERIC(5,2) NOT NULL CHECK (weight_kg > 0),
  bmi NUMERIC(4,1) NOT NULL,
  body_fat_pct NUMERIC(4,1) NOT NULL,
  bmr INTEGER NOT NULL,
  tdee INTEGER NOT NULL,
  target_calories INTEGER NOT NULL,
  neck_cm NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  hip_cm NUMERIC(5,2),
  calories_logged INTEGER,
  workout_done BOOLEAN NOT NULL DEFAULT FALSE,
  notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_progress_logs_user_recorded
  ON progress_logs (user_id, recorded_at DESC);

-- 4. Per-user AI coach conversation history (1:N with users)
CREATE TABLE IF NOT EXISTS chat_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
  content TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_chat_messages_user_created
  ON chat_messages (user_id, created_at ASC);

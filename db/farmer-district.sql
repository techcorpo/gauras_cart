-- ============================================================
-- Add district_id to users so farmers can register with a
-- mandatory district but optional block.
-- ============================================================
ALTER TABLE users
  ADD COLUMN IF NOT EXISTS district_id UUID REFERENCES districts(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_users_district_id ON users(district_id);

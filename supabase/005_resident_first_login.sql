-- ============================================================
-- HOA-Connect Resident First Login Password Setup
-- Run in Supabase SQL Editor for existing projects.
-- ============================================================

ALTER TABLE residents
ADD COLUMN IF NOT EXISTS requires_password_change BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE residents
ADD COLUMN IF NOT EXISTS password_changed_at TIMESTAMPTZ;

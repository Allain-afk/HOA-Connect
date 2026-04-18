-- ============================================================
-- HOA-Connect Resident Default Due Day
-- Adds resident-level default due day used by invoice generation.
-- ============================================================

ALTER TABLE residents
ADD COLUMN IF NOT EXISTS default_due_day SMALLINT NOT NULL DEFAULT 1;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'residents_default_due_day_check'
  ) THEN
    ALTER TABLE residents
    ADD CONSTRAINT residents_default_due_day_check
    CHECK (default_due_day BETWEEN 1 AND 28);
  END IF;
END $$;

UPDATE residents
SET default_due_day = 1
WHERE default_due_day IS NULL OR default_due_day < 1 OR default_due_day > 28;

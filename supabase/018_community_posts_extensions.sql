-- Community Events & Announcements — extend community_events for two content kinds.
-- Adds a `kind` discriminator, makes event_start nullable (announcements have no
-- date), keeps events constrained to having a start via CHECK, adds an updated_at
-- audit column with a trigger, and an index for the announcements feed.

-- 1. Discriminator: 'event' vs 'announcement'
ALTER TABLE community_events
  ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'event'
    CHECK (kind IN ('event', 'announcement'));

-- Existing rows are events; the DEFAULT covers them — no backfill needed.

-- 2. Announcements have no date — make event_start nullable.
--    DROP NOT NULL is idempotent in Postgres — succeeds even if already nullable,
--    so no IF guard is needed.
ALTER TABLE community_events
  ALTER COLUMN event_start DROP NOT NULL;

-- 3. But events still must have a start. Enforce via CHECK.
--    (DROP first so this migration is idempotent on re-apply.)
ALTER TABLE community_events
  DROP CONSTRAINT IF EXISTS community_events_event_requires_start;
ALTER TABLE community_events
  ADD CONSTRAINT community_events_event_requires_start
    CHECK (kind <> 'event' OR event_start IS NOT NULL);

-- 4. Audit: updated_at column + trigger (matches maintenance_requests pattern).
ALTER TABLE community_events
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

CREATE OR REPLACE FUNCTION set_community_events_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_community_events_updated_at ON community_events;
CREATE TRIGGER trg_community_events_updated_at
  BEFORE UPDATE ON community_events
  FOR EACH ROW
  EXECUTE FUNCTION set_community_events_updated_at();

-- 5. Index for the announcements feed (recent-first by HOA + kind).
CREATE INDEX IF NOT EXISTS idx_community_events_hoa_kind_created
  ON community_events(hoa_id, kind, created_at DESC);

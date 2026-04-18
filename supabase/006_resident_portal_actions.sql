-- ============================================================
-- HOA-Connect Resident Portal Actions
-- Adds maintenance requests and community events with RLS.
-- Run in Supabase SQL Editor for existing projects.
-- ============================================================

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id UUID NOT NULL REFERENCES hoa(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  title TEXT NOT NULL,
  details TEXT NOT NULL,
  preferred_schedule TEXT,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id UUID NOT NULL REFERENCES hoa(id),
  title TEXT NOT NULL,
  description TEXT,
  location TEXT,
  event_start TIMESTAMPTZ NOT NULL,
  event_end TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'cancelled', 'archived')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE OR REPLACE FUNCTION set_maintenance_requests_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_maintenance_requests_updated_at ON maintenance_requests;
CREATE TRIGGER trg_maintenance_requests_updated_at
  BEFORE UPDATE ON maintenance_requests
  FOR EACH ROW
  EXECUTE FUNCTION set_maintenance_requests_updated_at();

CREATE INDEX IF NOT EXISTS idx_maintenance_requests_hoa_created
  ON maintenance_requests(hoa_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_maintenance_requests_resident_created
  ON maintenance_requests(resident_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_community_events_hoa_start
  ON community_events(hoa_id, event_start ASC);

ALTER TABLE maintenance_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE community_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_maintenance_requests" ON maintenance_requests;
CREATE POLICY "admin_maintenance_requests" ON maintenance_requests
  FOR ALL
  USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "resident_own_maintenance_read" ON maintenance_requests;
CREATE POLICY "resident_own_maintenance_read" ON maintenance_requests
  FOR SELECT
  USING (resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1));

DROP POLICY IF EXISTS "resident_own_maintenance_insert" ON maintenance_requests;
CREATE POLICY "resident_own_maintenance_insert" ON maintenance_requests
  FOR INSERT
  WITH CHECK (
    resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() AND status = 'active' LIMIT 1)
    AND hoa_id = (SELECT hoa_id FROM residents WHERE user_id = auth.uid() AND status = 'active' LIMIT 1)
  );

DROP POLICY IF EXISTS "admin_community_events" ON community_events;
CREATE POLICY "admin_community_events" ON community_events
  FOR ALL
  USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "resident_hoa_events_read" ON community_events;
CREATE POLICY "resident_hoa_events_read" ON community_events
  FOR SELECT
  USING (hoa_id = (SELECT hoa_id FROM residents WHERE user_id = auth.uid() LIMIT 1));

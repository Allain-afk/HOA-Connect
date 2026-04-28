-- ============================================================
-- Guardhouse / QR Visitor Access module.
-- Adds two tables:
--   visitor_passes  - the QR-bound, time-bounded grant
--   visitor_logs    - one row per actual entry attempt (the digital logbook)
-- Plus RLS, realtime publication, and indexes.
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- ----------------------------------------------------------------
-- Tables
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS visitor_passes (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id        UUID NOT NULL REFERENCES hoa(id),
  access_token  UUID NOT NULL UNIQUE DEFAULT gen_random_uuid(),
  label         TEXT NOT NULL,
  unit_number   TEXT NOT NULL,
  resident_id   UUID REFERENCES residents(id),
  created_by    UUID REFERENCES auth.users(id),
  valid_from    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  valid_until   TIMESTAMPTZ NOT NULL,
  max_uses      INTEGER,
  status        TEXT NOT NULL CHECK (status IN ('active','revoked')) DEFAULT 'active',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (valid_until > valid_from)
);

CREATE TABLE IF NOT EXISTS visitor_logs (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id               UUID NOT NULL REFERENCES hoa(id),
  pass_id              UUID NOT NULL REFERENCES visitor_passes(id),
  visitor_name         TEXT NOT NULL,
  purpose              TEXT NOT NULL CHECK (purpose IN ('delivery','meeting','guest','service','other')),
  unit_number          TEXT NOT NULL,
  vehicle_plate        TEXT,
  phone                TEXT,
  entered_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  pass_status_at_entry TEXT NOT NULL CHECK (pass_status_at_entry IN ('valid','expired','revoked','exhausted')),
  recorded_via         TEXT NOT NULL DEFAULT 'qr-self-checkin',
  ip_address           INET,
  user_agent           TEXT
);

-- ----------------------------------------------------------------
-- Indexes
-- ----------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_visitor_passes_token    ON visitor_passes(access_token);
CREATE INDEX IF NOT EXISTS idx_visitor_passes_hoa_time ON visitor_passes(hoa_id, valid_until DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_logs_hoa_time   ON visitor_logs(hoa_id, entered_at DESC);
CREATE INDEX IF NOT EXISTS idx_visitor_logs_pass       ON visitor_logs(pass_id);

-- ----------------------------------------------------------------
-- Realtime publication + replica identity (mirrors 012 pattern)
-- ----------------------------------------------------------------
ALTER TABLE visitor_passes REPLICA IDENTITY FULL;
ALTER TABLE visitor_logs   REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE visitor_passes;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE visitor_logs;
    EXCEPTION WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- ----------------------------------------------------------------
-- RLS: admins of the HOA manage passes; admins read logs.
-- The public visitor-checkin-public function uses the service role
-- and bypasses RLS, which is why no INSERT policy is needed for
-- visitor_logs.
-- ----------------------------------------------------------------
ALTER TABLE visitor_passes ENABLE ROW LEVEL SECURITY;
ALTER TABLE visitor_logs   ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manages_visitor_passes" ON visitor_passes;
CREATE POLICY "admin_manages_visitor_passes" ON visitor_passes
  FOR ALL
  USING (
    hoa_id IN (
      SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  )
  WITH CHECK (
    hoa_id IN (
      SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "admin_reads_visitor_logs" ON visitor_logs;
CREATE POLICY "admin_reads_visitor_logs" ON visitor_logs
  FOR SELECT
  USING (
    hoa_id IN (
      SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

-- ============================================================
-- Phase 2 simplification: there is no admin "create pass" flow.
-- Each HOA has exactly ONE persistent "gate pass" whose QR is
-- displayed by the Guardhouse dashboard and scanned by every
-- walk-up visitor. The pass never expires and is system-managed.
--
-- This migration:
--   * Adds hoa.gate_pass_id (FK to visitor_passes)
--   * Auto-creates a gate pass for every existing HOA
--   * Adds a trigger so future HOAs get one automatically
--   * Removes max_uses / hard expiry from the gate pass logic
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

ALTER TABLE hoa
  ADD COLUMN IF NOT EXISTS gate_pass_id UUID REFERENCES visitor_passes(id);

-- Backfill: ensure every HOA has a "Main Gate" pass.
INSERT INTO visitor_passes (hoa_id, label, unit_number, valid_from, valid_until, max_uses, status)
SELECT h.id, 'Main Gate', '—', NOW() - INTERVAL '1 day', NOW() + INTERVAL '100 years', NULL, 'active'
FROM hoa h
WHERE NOT EXISTS (
  SELECT 1 FROM visitor_passes vp
  WHERE vp.hoa_id = h.id AND vp.label = 'Main Gate'
);

UPDATE hoa h
   SET gate_pass_id = (
     SELECT vp.id FROM visitor_passes vp
     WHERE vp.hoa_id = h.id AND vp.label = 'Main Gate'
     ORDER BY vp.created_at ASC
     LIMIT 1
   )
 WHERE gate_pass_id IS NULL;

-- Trigger so a new HOA always has a gate pass without admin action.
CREATE OR REPLACE FUNCTION ensure_gate_pass()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE new_pass_id UUID;
BEGIN
  INSERT INTO visitor_passes (hoa_id, label, unit_number, valid_from, valid_until, max_uses, status)
  VALUES (NEW.id, 'Main Gate', '—', NOW() - INTERVAL '1 day', NOW() + INTERVAL '100 years', NULL, 'active')
  RETURNING id INTO new_pass_id;

  UPDATE hoa SET gate_pass_id = new_pass_id WHERE id = NEW.id;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_ensure_gate_pass ON hoa;
CREATE TRIGGER trg_ensure_gate_pass
AFTER INSERT ON hoa
FOR EACH ROW EXECUTE FUNCTION ensure_gate_pass();

-- Helper view: each HOA's gate pass row, with its access token for QR generation.
-- Read access via existing visitor_passes RLS (admins of the HOA, plus active
-- guards via the guard policy).
CREATE OR REPLACE VIEW hoa_gate_pass AS
SELECT h.id AS hoa_id,
       h.name AS hoa_name,
       vp.id AS pass_id,
       vp.access_token,
       vp.status
FROM hoa h
JOIN visitor_passes vp ON vp.id = h.gate_pass_id;

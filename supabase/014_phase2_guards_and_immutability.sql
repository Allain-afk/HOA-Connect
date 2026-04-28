-- ============================================================
-- Phase 2: Guard role + tamper-proof visitor logbook.
--
-- Single-gate community: no gate_label / multi-gate plumbing.
--
-- Adds:
--   * 'guard' value to profiles.role
--   * guard_assignments table (one row per active guard)
--   * audit columns + revocation on visitor_passes
--   * revoke_visitor_pass() SECURITY DEFINER function (admin-only)
--   * Tamper-evidence trigger on visitor_passes -> audit_log
--   * Hard append-only enforcement on visitor_logs:
--       - REVOKE INSERT/UPDATE/DELETE from authenticated
--       - SELECT policies for admins (all) and guards (their HOA)
--   * Hard write-protection on visitor_passes for non-admin clients:
--       - REVOKE UPDATE/DELETE from authenticated
--       - INSERT/SELECT policies for admins
--       - SELECT policy for guards (only currently-valid passes)
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- ----------------------------------------------------------------
-- 1. Extend profiles.role to include 'guard'
-- ----------------------------------------------------------------
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check
  CHECK (role IN ('admin','resident','guard'));

-- ----------------------------------------------------------------
-- 2. guard_assignments
-- ----------------------------------------------------------------
CREATE TABLE IF NOT EXISTS guard_assignments (
  user_id      UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hoa_id       UUID NOT NULL REFERENCES hoa(id),
  display_name TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('active','inactive')) DEFAULT 'active',
  created_by   UUID REFERENCES auth.users(id),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_guard_assignments_hoa ON guard_assignments(hoa_id, status);

ALTER TABLE guard_assignments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_manages_guards" ON guard_assignments;
CREATE POLICY "admin_manages_guards" ON guard_assignments
  FOR ALL
  USING (hoa_id IN (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (hoa_id IN (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "guard_reads_self" ON guard_assignments;
CREATE POLICY "guard_reads_self" ON guard_assignments
  FOR SELECT
  USING (user_id = auth.uid());

-- ----------------------------------------------------------------
-- 3. visitor_passes: audit + revocation columns
-- ----------------------------------------------------------------
ALTER TABLE visitor_passes
  ADD COLUMN IF NOT EXISTS revoked_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS revoked_by UUID REFERENCES auth.users(id);

-- ----------------------------------------------------------------
-- 4. revoke_visitor_pass(): admin-only revocation that can't lie
--    about who/when. SECURITY DEFINER so the audit columns are set
--    by the database, not the client.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION revoke_visitor_pass(pass_id UUID)
RETURNS visitor_passes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  caller_hoa UUID;
  updated_pass visitor_passes;
BEGIN
  SELECT hoa_id INTO caller_hoa
  FROM profiles
  WHERE id = auth.uid() AND role = 'admin';

  IF caller_hoa IS NULL THEN
    RAISE EXCEPTION 'Only HOA admins can revoke visitor passes';
  END IF;

  UPDATE visitor_passes
     SET status = 'revoked',
         revoked_at = NOW(),
         revoked_by = auth.uid()
   WHERE id = pass_id
     AND hoa_id = caller_hoa
     AND status = 'active'
   RETURNING * INTO updated_pass;

  IF updated_pass.id IS NULL THEN
    RAISE EXCEPTION 'Pass not found, already revoked, or not in your HOA';
  END IF;

  INSERT INTO audit_log (hoa_id, action, entity_type, entity_id, actor, metadata)
  VALUES (
    caller_hoa, 'revoke', 'visitor_pass', updated_pass.id::TEXT, auth.uid()::TEXT,
    jsonb_build_object('label', updated_pass.label, 'unit_number', updated_pass.unit_number)
  );

  RETURN updated_pass;
END $$;

REVOKE ALL ON FUNCTION revoke_visitor_pass(UUID) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION revoke_visitor_pass(UUID) TO authenticated;

-- ----------------------------------------------------------------
-- 5. Tamper-evidence: log every pass create/revoke to audit_log.
--    The function above already logs revocations; this trigger
--    captures direct INSERTs (admin creates) and any other status
--    transition that ever bypasses the function.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION audit_visitor_pass_change()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO audit_log (hoa_id, action, entity_type, entity_id, actor, metadata)
    VALUES (
      NEW.hoa_id, 'create', 'visitor_pass', NEW.id::TEXT,
      COALESCE(auth.uid()::TEXT, 'system'),
      jsonb_build_object('label', NEW.label, 'unit_number', NEW.unit_number,
                         'valid_from', NEW.valid_from, 'valid_until', NEW.valid_until)
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status IS DISTINCT FROM NEW.status THEN
    INSERT INTO audit_log (hoa_id, action, entity_type, entity_id, actor, metadata)
    VALUES (
      NEW.hoa_id, 'status_change', 'visitor_pass', NEW.id::TEXT,
      COALESCE(auth.uid()::TEXT, 'system'),
      jsonb_build_object('from', OLD.status, 'to', NEW.status)
    );
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_audit_visitor_pass_change ON visitor_passes;
CREATE TRIGGER trg_audit_visitor_pass_change
AFTER INSERT OR UPDATE ON visitor_passes
FOR EACH ROW EXECUTE FUNCTION audit_visitor_pass_change();

-- ----------------------------------------------------------------
-- 6. Append-only enforcement on visitor_logs.
--
-- The previous policies only restricted what rows could be SELECTED.
-- We additionally REVOKE the table-level INSERT/UPDATE/DELETE grants
-- so any attempt by ANY authenticated client returns a hard
-- "permission denied for table visitor_logs" instead of silently
-- affecting zero rows. Only the service role (used inside the
-- visitor-checkin-public edge function) can write.
-- ----------------------------------------------------------------
REVOKE INSERT, UPDATE, DELETE ON visitor_logs FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON visitor_logs FROM anon;

-- (Re)create SELECT policies. Drop then create so they're idempotent.
DROP POLICY IF EXISTS "admin_reads_visitor_logs" ON visitor_logs;
CREATE POLICY "admin_reads_visitor_logs" ON visitor_logs
  FOR SELECT
  USING (
    hoa_id IN (
      SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'
    )
  );

DROP POLICY IF EXISTS "guard_reads_visitor_logs" ON visitor_logs;
CREATE POLICY "guard_reads_visitor_logs" ON visitor_logs
  FOR SELECT
  USING (
    hoa_id IN (
      SELECT g.hoa_id FROM guard_assignments g
      WHERE g.user_id = auth.uid() AND g.status = 'active'
    )
  );

-- ----------------------------------------------------------------
-- 7. Write-protection on visitor_passes from non-admin clients.
--    Admins UPDATE only via revoke_visitor_pass() which is SECURITY
--    DEFINER, so we can revoke the direct table-level UPDATE/DELETE.
-- ----------------------------------------------------------------
REVOKE UPDATE, DELETE ON visitor_passes FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON visitor_passes FROM anon;

-- Admin INSERT + SELECT (recreated to be sure they exist; replaces
-- the older "admin_manages_visitor_passes" ALL policy).
DROP POLICY IF EXISTS "admin_manages_visitor_passes" ON visitor_passes;
DROP POLICY IF EXISTS "admin_inserts_visitor_passes" ON visitor_passes;
CREATE POLICY "admin_inserts_visitor_passes" ON visitor_passes
  FOR INSERT
  WITH CHECK (hoa_id IN (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "admin_reads_visitor_passes" ON visitor_passes;
CREATE POLICY "admin_reads_visitor_passes" ON visitor_passes
  FOR SELECT
  USING (hoa_id IN (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Guards see only currently-valid, active passes for their HOA.
DROP POLICY IF EXISTS "guard_reads_active_visitor_passes" ON visitor_passes;
CREATE POLICY "guard_reads_active_visitor_passes" ON visitor_passes
  FOR SELECT
  USING (
    status = 'active'
    AND NOW() BETWEEN valid_from AND valid_until
    AND hoa_id IN (
      SELECT g.hoa_id FROM guard_assignments g
      WHERE g.user_id = auth.uid() AND g.status = 'active'
    )
  );

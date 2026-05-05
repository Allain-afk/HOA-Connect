-- ============================================================
-- 017_maintenance_admin_response.sql
-- Adds admin response/feedback fields on maintenance_requests so
-- HOA admins can leave a note alongside a status change.
-- ============================================================

ALTER TABLE maintenance_requests
  ADD COLUMN IF NOT EXISTS admin_response    TEXT,
  ADD COLUMN IF NOT EXISTS admin_response_at TIMESTAMPTZ,
  ADD COLUMN IF NOT EXISTS admin_response_by UUID REFERENCES auth.users(id);

CREATE INDEX IF NOT EXISTS idx_maintenance_requests_status
  ON maintenance_requests(hoa_id, status, created_at DESC);

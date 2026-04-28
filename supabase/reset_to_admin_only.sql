-- ============================================================
-- Full reset: keep ONLY admin accounts (auth.users + profiles + hoa).
-- Wipes everything else: visitor logs, visitor passes, guard accounts,
-- residents, invoices, payments, notifications, maintenance requests,
-- community events, and audit history.
--
-- The hoa.gate_pass_id trigger from migration 015 will auto-recreate
-- the gate pass for each HOA the next time you visit /guardhouse — but
-- to keep a working gate immediately, we re-insert it at the end.
--
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

BEGIN;

-- ----------------------------------------------------------------
-- 1. Detach the gate pass FK so we can wipe visitor_passes safely.
-- ----------------------------------------------------------------
UPDATE hoa SET gate_pass_id = NULL;

-- ----------------------------------------------------------------
-- 2. Wipe all transactional / role-scoped data.
--    TRUNCATE ... CASCADE handles FK chains in one shot and
--    RESTART IDENTITY resets any sequences (e.g. audit_log).
-- ----------------------------------------------------------------
TRUNCATE TABLE
    visitor_logs,
    visitor_passes,
    guard_assignments,
    notifications,
    payments,
    invoices,
    residents,
    maintenance_requests,
    community_events,
    audit_log
RESTART IDENTITY CASCADE;

-- ----------------------------------------------------------------
-- 3. Remove every auth user that isn't an admin.
--    Uses the profiles.role join so we never delete an admin even
--    if they were briefly created with a different role earlier.
-- ----------------------------------------------------------------
DELETE FROM auth.users AS u
USING public.profiles AS p
WHERE u.id = p.id
  AND p.role <> 'admin';

-- Catch any auth rows that have no profile at all (orphans).
DELETE FROM auth.users
WHERE id NOT IN (SELECT id FROM public.profiles WHERE role = 'admin');

-- And remove non-admin profile rows themselves.
DELETE FROM public.profiles WHERE role <> 'admin';

-- ----------------------------------------------------------------
-- 4. Re-create the persistent gate pass for each remaining HOA so
--    the Guardhouse view has a QR ready to go again.
-- ----------------------------------------------------------------
INSERT INTO visitor_passes (hoa_id, label, unit_number, valid_from, valid_until, max_uses, status)
SELECT h.id, 'Main Gate', '—', NOW() - INTERVAL '1 day', NOW() + INTERVAL '100 years', NULL, 'active'
FROM hoa h;

UPDATE hoa h
   SET gate_pass_id = (
     SELECT vp.id FROM visitor_passes vp
     WHERE vp.hoa_id = h.id AND vp.label = 'Main Gate'
     ORDER BY vp.created_at DESC
     LIMIT 1
   );

COMMIT;

-- ----------------------------------------------------------------
-- Sanity check (run after the COMMIT to confirm)
-- ----------------------------------------------------------------
-- SELECT 'profiles' AS table_name, count(*) FROM profiles
-- UNION ALL SELECT 'auth.users',          count(*) FROM auth.users
-- UNION ALL SELECT 'visitor_logs',        count(*) FROM visitor_logs
-- UNION ALL SELECT 'visitor_passes',      count(*) FROM visitor_passes
-- UNION ALL SELECT 'guard_assignments',   count(*) FROM guard_assignments
-- UNION ALL SELECT 'residents',           count(*) FROM residents
-- UNION ALL SELECT 'invoices',            count(*) FROM invoices
-- UNION ALL SELECT 'payments',            count(*) FROM payments
-- UNION ALL SELECT 'notifications',       count(*) FROM notifications
-- UNION ALL SELECT 'audit_log',           count(*) FROM audit_log;
-- Expected: profiles == auth.users (just admins), visitor_passes == #HOAs,
--          everything else == 0.

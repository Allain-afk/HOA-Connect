-- ============================================================
-- HOA-Connect Fresh Reset
-- Preserves HOA rows and admin auth/profile records.
-- Removes residents, invoices, payments, notifications, audit history,
-- and every resident auth user/profile so the project starts clean.
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

BEGIN;

-- Remove resident-facing transactional data first.
TRUNCATE TABLE notifications, payments, invoices, residents RESTART IDENTITY;
TRUNCATE TABLE audit_log RESTART IDENTITY;

-- Remove every resident auth account, including resident profiles that are
-- no longer linked from the residents table.
DELETE FROM auth.users AS auth_user
USING public.profiles AS profile
WHERE auth_user.id = profile.id
  AND profile.role = 'resident';

COMMIT;

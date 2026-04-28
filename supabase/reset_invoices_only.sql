-- ============================================================
-- Reset invoices only.
-- Removes every invoice plus the rows that reference invoices
-- (payments + invoice-linked notifications). Keeps residents,
-- HOA, profiles, audit log, and unread non-invoice notifications.
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

BEGIN;

-- Notifications carry an invoice_id FK; clear them first so the
-- invoice DELETE doesn't fail / dangle.
DELETE FROM notifications WHERE invoice_id IS NOT NULL;

-- Payments FK to invoices.
DELETE FROM payments;

-- Finally the invoices themselves.
DELETE FROM invoices;

COMMIT;

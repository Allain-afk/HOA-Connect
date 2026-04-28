-- ============================================================
-- Enable Supabase Realtime for invoices/payments/residents.
-- Without this, postgres_changes events never reach the
-- admin dashboard or the resident portal subscriptions, even
-- though the client-side hooks are wired correctly. Only
-- `notifications` was added to the publication in 001_initial.
-- Run in: Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

-- REPLICA IDENTITY FULL ensures the full row (including hoa_id /
-- resident_id) appears in the WAL on UPDATE/DELETE so client-side
-- filters like `hoa_id=eq.<id>` actually match those events. The
-- reconcile_invoice_on_payment() trigger does an UPDATE on
-- invoices, so this is required for the admin dashboard to see
-- the status flip in real time.
ALTER TABLE invoices  REPLICA IDENTITY FULL;
ALTER TABLE payments  REPLICA IDENTITY FULL;
ALTER TABLE residents REPLICA IDENTITY FULL;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE invoices;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE payments;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;

    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE residents;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

-- ============================================================
-- HOA-Connect Mock Online Payment Methods
-- Adds payment_method values for resident mock QR checkout providers.
-- ============================================================

DO $$
DECLARE
  constraint_row RECORD;
BEGIN
  FOR constraint_row IN
    SELECT c.conname
    FROM pg_constraint c
    JOIN pg_class t ON t.oid = c.conrelid
    WHERE t.relname = 'payments'
      AND c.contype = 'c'
      AND pg_get_constraintdef(c.oid) ILIKE '%payment_method%'
  LOOP
    EXECUTE format('ALTER TABLE payments DROP CONSTRAINT IF EXISTS %I', constraint_row.conname);
  END LOOP;
END $$;

ALTER TABLE payments
ADD CONSTRAINT payments_payment_method_check
CHECK (payment_method IN (
  'cash',
  'gcash',
  'maya',
  'bpi',
  'bank_transfer',
  'paymongo',
  'xendit',
  'other'
));

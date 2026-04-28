-- Public mock-pay tokens: each invoice gets a unique UUID that anonymous
-- visitors can use to open the mock payment screen at /pay/<token>.

ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS payment_token UUID DEFAULT gen_random_uuid(),
  ADD COLUMN IF NOT EXISTS payment_token_used_at TIMESTAMPTZ;

UPDATE invoices SET payment_token = gen_random_uuid() WHERE payment_token IS NULL;

ALTER TABLE invoices ALTER COLUMN payment_token SET NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'invoices_payment_token_key'
  ) THEN
    ALTER TABLE invoices ADD CONSTRAINT invoices_payment_token_key UNIQUE (payment_token);
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_invoices_payment_token ON invoices(payment_token);

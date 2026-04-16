-- ============================================================
-- HOA-Connect Payment Remaining Guard
-- Enforces remaining-balance payment inserts at DB level.
-- ============================================================

CREATE OR REPLACE FUNCTION validate_invoice_payment_before_insert()
RETURNS TRIGGER AS $$
DECLARE
  v_total_due NUMERIC(10,2);
  v_invoice_hoa_id UUID;
  v_invoice_resident_id UUID;
  v_paid_so_far NUMERIC(10,2);
  v_remaining NUMERIC(10,2);
BEGIN
  IF NEW.amount_paid IS NULL OR NEW.amount_paid <= 0 THEN
    RAISE EXCEPTION 'Payment amount must be greater than zero.'
      USING ERRCODE = '23514';
  END IF;

  SELECT total_due, hoa_id, resident_id
  INTO v_total_due, v_invoice_hoa_id, v_invoice_resident_id
  FROM invoices
  WHERE id = NEW.invoice_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invoice % does not exist.', NEW.invoice_id
      USING ERRCODE = '23503';
  END IF;

  IF NEW.hoa_id IS DISTINCT FROM v_invoice_hoa_id THEN
    RAISE EXCEPTION 'Payment HOA does not match invoice HOA.'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.resident_id IS DISTINCT FROM v_invoice_resident_id THEN
    RAISE EXCEPTION 'Payment resident does not match invoice resident.'
      USING ERRCODE = '23514';
  END IF;

  SELECT COALESCE(SUM(amount_paid), 0)
  INTO v_paid_so_far
  FROM payments
  WHERE invoice_id = NEW.invoice_id;

  v_remaining := GREATEST(v_total_due - v_paid_so_far, 0);

  IF NEW.amount_paid > v_remaining THEN
    RAISE EXCEPTION 'Payment amount % exceeds remaining due %.', NEW.amount_paid, v_remaining
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS before_payment_insert_validate ON payments;
CREATE TRIGGER before_payment_insert_validate
  BEFORE INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION validate_invoice_payment_before_insert();

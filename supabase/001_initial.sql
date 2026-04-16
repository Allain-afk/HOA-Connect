-- ============================================================
-- HOA-Connect Phase 1 Schema
-- Paste this entire script in: Supabase Dashboard → SQL Editor → New Query → Run
-- ============================================================

-- HOA (single for MVP)
CREATE TABLE IF NOT EXISTS hoa (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name        TEXT NOT NULL,
  address     TEXT,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- User profiles (extends Supabase auth.users)
CREATE TABLE IF NOT EXISTS profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  hoa_id      UUID REFERENCES hoa(id),
  full_name   TEXT,
  role        TEXT CHECK(role IN ('admin', 'resident')) NOT NULL DEFAULT 'resident',
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO profiles (id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Residents / Units
CREATE TABLE IF NOT EXISTS residents (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id          UUID NOT NULL REFERENCES hoa(id),
  user_id         UUID REFERENCES auth.users(id),
  unit_number     TEXT NOT NULL,
  owner_name      TEXT NOT NULL,
  email           TEXT,
  phone           TEXT,
  requires_password_change BOOLEAN NOT NULL DEFAULT FALSE,
  password_changed_at TIMESTAMPTZ,
  monthly_dues    NUMERIC(10,2) NOT NULL DEFAULT 500.00,
  status          TEXT CHECK(status IN ('active', 'inactive')) DEFAULT 'active',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(hoa_id, unit_number)
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id          UUID NOT NULL REFERENCES hoa(id),
  resident_id     UUID NOT NULL REFERENCES residents(id),
  period_label    TEXT NOT NULL,
  period_month    SMALLINT NOT NULL,
  period_year     SMALLINT NOT NULL,
  amount_due      NUMERIC(10,2) NOT NULL,
  penalty_amount  NUMERIC(10,2) NOT NULL DEFAULT 0.00,
  total_due       NUMERIC(10,2) GENERATED ALWAYS AS (amount_due + penalty_amount) STORED,
  status          TEXT CHECK(status IN ('pending','paid','overdue','partial','void')) DEFAULT 'pending',
  due_date        DATE NOT NULL,
  issued_at       TIMESTAMPTZ DEFAULT NOW(),
  notified_at     TIMESTAMPTZ,
  external_ref    TEXT,
  payment_url     TEXT,
  UNIQUE(resident_id, period_month, period_year)
);

-- Payments
CREATE TABLE IF NOT EXISTS payments (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id          UUID NOT NULL REFERENCES hoa(id),
  invoice_id      UUID NOT NULL REFERENCES invoices(id),
  resident_id     UUID NOT NULL REFERENCES residents(id),
  amount_paid     NUMERIC(10,2) NOT NULL,
  payment_method  TEXT CHECK(payment_method IN ('cash','gcash','bank_transfer','paymongo','xendit','other')),
  reference_no    TEXT,
  paid_at         TIMESTAMPTZ DEFAULT NOW(),
  recorded_by     TEXT DEFAULT 'admin',
  notes           TEXT
);

-- Audit Log
CREATE TABLE IF NOT EXISTS audit_log (
  id          BIGSERIAL PRIMARY KEY,
  hoa_id      UUID,
  action      TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id   TEXT NOT NULL,
  actor       TEXT NOT NULL,
  metadata    JSONB,
  created_at  TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_invoices_resident ON invoices(resident_id);
CREATE INDEX IF NOT EXISTS idx_invoices_period   ON invoices(period_year, period_month);
CREATE INDEX IF NOT EXISTS idx_invoices_status   ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_invoices_hoa      ON invoices(hoa_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice  ON payments(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payments_resident ON payments(resident_id);
CREATE INDEX IF NOT EXISTS idx_audit_entity      ON audit_log(entity_type, entity_id);

-- ============================================================
-- AUTO-RECONCILIATION TRIGGER
-- Fires after every payment INSERT; updates invoice status automatically
-- ============================================================
CREATE OR REPLACE FUNCTION reconcile_invoice_on_payment()
RETURNS TRIGGER AS $$
DECLARE
  v_total_paid  NUMERIC(10,2);
  v_total_due   NUMERIC(10,2);
  v_old_status  TEXT;
  v_new_status  TEXT;
BEGIN
  SELECT COALESCE(SUM(amount_paid), 0)
  INTO v_total_paid
  FROM payments WHERE invoice_id = NEW.invoice_id;

  SELECT total_due, status
  INTO v_total_due, v_old_status
  FROM invoices WHERE id = NEW.invoice_id;

  IF v_total_paid >= v_total_due THEN
    v_new_status := 'paid';
  ELSIF v_total_paid > 0 THEN
    v_new_status := 'partial';
  ELSE
    v_new_status := v_old_status;
  END IF;

  IF v_new_status IS DISTINCT FROM v_old_status THEN
    UPDATE invoices SET status = v_new_status WHERE id = NEW.invoice_id;

    INSERT INTO audit_log (hoa_id, action, entity_type, entity_id, actor, metadata)
    VALUES (
      NEW.hoa_id, 'RECONCILED', 'invoice', NEW.invoice_id::TEXT, NEW.recorded_by,
      jsonb_build_object(
        'from_status', v_old_status,
        'to_status', v_new_status,
        'total_paid', v_total_paid,
        'total_due', v_total_due,
        'triggered_by_payment', NEW.id
      )
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS after_payment_insert ON payments;
CREATE TRIGGER after_payment_insert
  AFTER INSERT ON payments
  FOR EACH ROW EXECUTE FUNCTION reconcile_invoice_on_payment();

-- ============================================================
-- DASHBOARD RPC FUNCTIONS
-- ============================================================
CREATE OR REPLACE FUNCTION get_dashboard_summary(p_hoa_id UUID)
RETURNS JSON AS $$
DECLARE result JSON;
BEGIN
  SELECT json_build_object(
    'total_collected',  (SELECT COALESCE(SUM(amount_paid),0) FROM payments WHERE hoa_id = p_hoa_id),
    'pending_count',    (SELECT COUNT(*) FROM invoices WHERE hoa_id = p_hoa_id AND status = 'pending'),
    'overdue_count',    (SELECT COUNT(*) FROM invoices WHERE hoa_id = p_hoa_id AND status = 'overdue'),
    'partial_count',    (SELECT COUNT(*) FROM invoices WHERE hoa_id = p_hoa_id AND status = 'partial'),
    'paid_count',       (SELECT COUNT(*) FROM invoices WHERE hoa_id = p_hoa_id AND status = 'paid'),
    'void_count',       (SELECT COUNT(*) FROM invoices WHERE hoa_id = p_hoa_id AND status = 'void'),
    'collection_rate',  (
      SELECT CASE WHEN COUNT(*) = 0 THEN 0
             ELSE ROUND((COUNT(*) FILTER (WHERE status = 'paid'))::NUMERIC / COUNT(*) * 100, 1)
             END
      FROM invoices WHERE hoa_id = p_hoa_id AND status != 'void'
    )
  ) INTO result;
  RETURN result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION get_monthly_revenue(p_hoa_id UUID)
RETURNS TABLE(period TEXT, collected NUMERIC, expected NUMERIC) AS $$
  SELECT
    TO_CHAR(DATE_TRUNC('month', issued_at), 'Mon YYYY') AS period,
    COALESCE(SUM(CASE WHEN status = 'paid' THEN total_due END), 0) AS collected,
    COALESCE(SUM(CASE WHEN status != 'void' THEN total_due END), 0) AS expected
  FROM invoices
  WHERE hoa_id = p_hoa_id
    AND issued_at >= NOW() - INTERVAL '6 months'
  GROUP BY DATE_TRUNC('month', issued_at)
  ORDER BY DATE_TRUNC('month', issued_at);
$$ LANGUAGE sql SECURITY DEFINER;

-- ============================================================
-- ROW-LEVEL SECURITY
-- ============================================================
ALTER TABLE hoa        ENABLE ROW LEVEL SECURITY;
ALTER TABLE residents  ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices   ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments   ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_log  ENABLE ROW LEVEL SECURITY;

-- Admins: full access to their HOA's data
CREATE POLICY "admin_residents" ON residents
  FOR ALL USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "admin_invoices" ON invoices
  FOR ALL USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "admin_payments" ON payments
  FOR ALL USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

CREATE POLICY "admin_audit" ON audit_log
  FOR SELECT USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

-- Residents: can only read their own data
CREATE POLICY "resident_own_invoices" ON invoices
  FOR SELECT USING (
    resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1)
  );

CREATE POLICY "resident_own_payments" ON payments
  FOR SELECT USING (
    resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1)
  );

CREATE POLICY "resident_own_profile" ON residents
  FOR SELECT USING (user_id = auth.uid());

-- Profiles: users can read their own
CREATE POLICY "own_profile" ON profiles
  FOR ALL USING (id = auth.uid());
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

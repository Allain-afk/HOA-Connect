-- ============================================================
-- HOA-Connect Resident Notifications
-- Adds in-app notifications for resident balance due alerts.
-- ============================================================

CREATE TABLE IF NOT EXISTS notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  hoa_id UUID NOT NULL REFERENCES hoa(id),
  resident_id UUID NOT NULL REFERENCES residents(id),
  invoice_id UUID REFERENCES invoices(id),
  type TEXT NOT NULL CHECK(type IN ('balance_due', 'payment_posted', 'general')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  amount_due NUMERIC(10,2),
  due_date DATE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_resident_created ON notifications(resident_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_hoa_created      ON notifications(hoa_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_unread           ON notifications(resident_id, read_at);

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    BEGIN
      ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
    EXCEPTION
      WHEN duplicate_object THEN NULL;
    END;
  END IF;
END $$;

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "admin_notifications" ON notifications;
CREATE POLICY "admin_notifications" ON notifications
  FOR ALL
  USING (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'))
  WITH CHECK (hoa_id = (SELECT hoa_id FROM profiles WHERE id = auth.uid() AND role = 'admin'));

DROP POLICY IF EXISTS "resident_own_notifications" ON notifications;
CREATE POLICY "resident_own_notifications" ON notifications
  FOR SELECT
  USING (resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1));

DROP POLICY IF EXISTS "resident_mark_notifications_read" ON notifications;
CREATE POLICY "resident_mark_notifications_read" ON notifications
  FOR UPDATE
  USING (resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1))
  WITH CHECK (resident_id = (SELECT id FROM residents WHERE user_id = auth.uid() LIMIT 1));

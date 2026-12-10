BEGIN;
SET LOCAL lock_timeout = '10s';

-- Financial functions now execute as the caller and explicitly require a
-- same-HOA administrator, in addition to the underlying tables' RLS.
CREATE OR REPLACE FUNCTION public.get_dashboard_summary(p_hoa_id uuid)
RETURNS json LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE result json;
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_hoa_admin(p_hoa_id) THEN
    RAISE EXCEPTION 'HOA administrator access required' USING ERRCODE='42501';
  END IF;
  SELECT json_build_object(
    'total_collected',(SELECT coalesce(sum(amount_paid),0) FROM public.payments WHERE hoa_id=p_hoa_id),
    'pending_count',(SELECT count(*) FROM public.invoices WHERE hoa_id=p_hoa_id AND status='pending'),
    'overdue_count',(SELECT count(*) FROM public.invoices WHERE hoa_id=p_hoa_id AND status='overdue'),
    'partial_count',(SELECT count(*) FROM public.invoices WHERE hoa_id=p_hoa_id AND status='partial'),
    'paid_count',(SELECT count(*) FROM public.invoices WHERE hoa_id=p_hoa_id AND status='paid'),
    'void_count',(SELECT count(*) FROM public.invoices WHERE hoa_id=p_hoa_id AND status='void'),
    'collection_rate',(SELECT CASE WHEN count(*)=0 THEN 0 ELSE round(
      (count(*) FILTER (WHERE status='paid'))::numeric/count(*)*100,1) END
      FROM public.invoices WHERE hoa_id=p_hoa_id AND status <> 'void')) INTO result;
  RETURN result;
END $$;
CREATE OR REPLACE FUNCTION public.get_monthly_revenue(p_hoa_id uuid)
RETURNS TABLE(period text,collected numeric,expected numeric)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
  IF auth.uid() IS NULL OR NOT private.is_hoa_admin(p_hoa_id) THEN
    RAISE EXCEPTION 'HOA administrator access required' USING ERRCODE='42501';
  END IF;
  RETURN QUERY SELECT to_char(date_trunc('month',i.issued_at),'Mon YYYY'),
    coalesce(sum(CASE WHEN i.status='paid' THEN i.total_due END),0),
    coalesce(sum(CASE WHEN i.status<>'void' THEN i.total_due END),0)
  FROM public.invoices i WHERE i.hoa_id=p_hoa_id AND i.issued_at>=now()-interval '6 months'
  GROUP BY date_trunc('month',i.issued_at) ORDER BY date_trunc('month',i.issued_at);
END $$;
REVOKE ALL ON FUNCTION public.get_dashboard_summary(uuid),public.get_monthly_revenue(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.get_dashboard_summary(uuid),public.get_monthly_revenue(uuid) TO authenticated;

-- Reset the policies for all business tables to remove legacy permissive paths.
DO $$ DECLARE p record; t text; BEGIN
  FOR p IN SELECT tablename,policyname FROM pg_policies WHERE schemaname='public' AND tablename=ANY(
    ARRAY['residents','invoices','payments','notifications','maintenance_requests','community_events','audit_log'])
  LOOP EXECUTE format('DROP POLICY %I ON public.%I',p.policyname,p.tablename); END LOOP;
  FOREACH t IN ARRAY ARRAY['residents','invoices','payments','notifications','maintenance_requests','community_events']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
    EXECUTE format('CREATE POLICY admin_hoa_access ON public.%I FOR ALL TO authenticated USING (private.is_hoa_admin(hoa_id)) WITH CHECK (private.is_hoa_admin(hoa_id))',t);
  END LOOP;
END $$;
CREATE POLICY resident_self ON public.residents FOR SELECT TO authenticated USING (private.owns_resident(id,hoa_id));
CREATE POLICY resident_invoices ON public.invoices FOR SELECT TO authenticated USING (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_payments ON public.payments FOR SELECT TO authenticated USING (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_notifications ON public.notifications FOR SELECT TO authenticated USING (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_read_notification ON public.notifications FOR UPDATE TO authenticated
  USING (private.owns_resident(resident_id,hoa_id)) WITH CHECK (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_maintenance ON public.maintenance_requests FOR SELECT TO authenticated USING (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_submit_maintenance ON public.maintenance_requests FOR INSERT TO authenticated
  WITH CHECK (private.owns_resident(resident_id,hoa_id));
CREATE POLICY resident_community_posts ON public.community_events FOR SELECT TO authenticated USING (
  status='active' AND EXISTS (SELECT 1 FROM public.residents r WHERE private.owns_resident(r.id,hoa_id) AND r.hoa_id=community_events.hoa_id));
CREATE POLICY admin_audit_read ON public.audit_log FOR SELECT TO authenticated USING (private.is_hoa_admin(hoa_id));

-- Residents can mark a notification read, but cannot forge its message or HOA.
CREATE OR REPLACE FUNCTION private.protect_resident_content()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user='authenticated' AND NOT private.is_hoa_admin(NEW.hoa_id) THEN
    IF TG_TABLE_NAME='notifications' THEN
      IF (to_jsonb(NEW)-'read_at') IS DISTINCT FROM (to_jsonb(OLD)-'read_at') THEN
        RAISE EXCEPTION 'Only read_at may be changed' USING ERRCODE='42501';
      END IF;
    ELSIF NEW.status <> 'open' OR NEW.admin_response IS NOT NULL OR NEW.admin_response_at IS NOT NULL OR NEW.admin_response_by IS NOT NULL THEN
      RAISE EXCEPTION 'Administrator response fields are protected' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_notification_content ON public.notifications;
CREATE TRIGGER protect_notification_content BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION private.protect_resident_content();
DROP TRIGGER IF EXISTS protect_maintenance_response ON public.maintenance_requests;
CREATE TRIGGER protect_maintenance_response BEFORE INSERT ON public.maintenance_requests FOR EACH ROW EXECUTE FUNCTION private.protect_resident_content();

-- Enforce tenant consistency on NEW writes without deleting, rewriting, or
-- validating historical records. NOT VALID FKs still enforce new changes.
CREATE UNIQUE INDEX IF NOT EXISTS residents_id_hoa_unique ON public.residents(id,hoa_id);
CREATE UNIQUE INDEX IF NOT EXISTS invoices_id_hoa_resident_unique ON public.invoices(id,hoa_id,resident_id);
CREATE UNIQUE INDEX IF NOT EXISTS visitor_passes_id_hoa_unique ON public.visitor_passes(id,hoa_id);
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.invoices'::regclass AND conname='invoices_resident_tenant_fk') THEN
    ALTER TABLE public.invoices ADD CONSTRAINT invoices_resident_tenant_fk FOREIGN KEY(resident_id,hoa_id) REFERENCES public.residents(id,hoa_id) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.payments'::regclass AND conname='payments_invoice_tenant_fk') THEN
    ALTER TABLE public.payments ADD CONSTRAINT payments_invoice_tenant_fk FOREIGN KEY(invoice_id,hoa_id,resident_id) REFERENCES public.invoices(id,hoa_id,resident_id) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.notifications'::regclass AND conname='notifications_resident_tenant_fk') THEN
    ALTER TABLE public.notifications ADD CONSTRAINT notifications_resident_tenant_fk FOREIGN KEY(resident_id,hoa_id) REFERENCES public.residents(id,hoa_id) NOT VALID;
    ALTER TABLE public.notifications ADD CONSTRAINT notifications_invoice_tenant_fk FOREIGN KEY(invoice_id,hoa_id,resident_id) REFERENCES public.invoices(id,hoa_id,resident_id) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.maintenance_requests'::regclass AND conname='maintenance_resident_tenant_fk') THEN
    ALTER TABLE public.maintenance_requests ADD CONSTRAINT maintenance_resident_tenant_fk FOREIGN KEY(resident_id,hoa_id) REFERENCES public.residents(id,hoa_id) NOT VALID;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid='public.visitor_passes'::regclass AND conname='passes_resident_tenant_fk') THEN
    ALTER TABLE public.visitor_passes ADD CONSTRAINT passes_resident_tenant_fk FOREIGN KEY(resident_id,hoa_id) REFERENCES public.residents(id,hoa_id) NOT VALID;
    ALTER TABLE public.visitor_logs ADD CONSTRAINT logs_pass_tenant_fk FOREIGN KEY(pass_id,hoa_id) REFERENCES public.visitor_passes(id,hoa_id) NOT VALID;
    ALTER TABLE public.hoa ADD CONSTRAINT hoa_gate_tenant_fk FOREIGN KEY(gate_pass_id,id) REFERENCES public.visitor_passes(id,hoa_id) NOT VALID;
  END IF;
END $$;

-- Mock checkout is disabled at the DB and Edge layers by default. Its flag
-- lives in a non-exposed schema and can only be changed by the database owner.
CREATE TABLE IF NOT EXISTS private.security_settings (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  mock_payments_enabled boolean NOT NULL DEFAULT false
);
INSERT INTO private.security_settings(id) VALUES(true) ON CONFLICT DO NOTHING;
REVOKE ALL ON private.security_settings FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.mock_payments_enabled()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
  SELECT coalesce((SELECT mock_payments_enabled FROM private.security_settings WHERE id),false);
$$;
REVOKE ALL ON FUNCTION public.mock_payments_enabled() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.mock_payments_enabled() TO service_role;

CREATE OR REPLACE FUNCTION public.validate_invoice_payment_before_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE inv public.invoices%ROWTYPE; paid numeric;
BEGIN
  IF NEW.amount_paid IS NULL OR NEW.amount_paid <= 0 OR NEW.amount_paid::text IN ('NaN','Infinity','-Infinity') THEN
    RAISE EXCEPTION 'Payment amount must be finite and greater than zero' USING ERRCODE='23514';
  END IF;
  IF NEW.recorded_by IN ('mock-pay-public','resident-portal-mock') AND NOT public.mock_payments_enabled() THEN
    RAISE EXCEPTION 'Mock payments are disabled' USING ERRCODE='42501';
  END IF;
  SELECT * INTO inv FROM public.invoices WHERE id=NEW.invoice_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invoice not found' USING ERRCODE='23503'; END IF;
  IF inv.status IN ('void','paid') THEN RAISE EXCEPTION 'Invoice is not payable' USING ERRCODE='23514'; END IF;
  IF NEW.hoa_id IS DISTINCT FROM inv.hoa_id OR NEW.resident_id IS DISTINCT FROM inv.resident_id THEN
    RAISE EXCEPTION 'Payment does not match invoice tenant and resident' USING ERRCODE='23514';
  END IF;
  SELECT coalesce(sum(amount_paid),0) INTO paid FROM public.payments WHERE invoice_id=inv.id;
  IF NEW.amount_paid > greatest(inv.total_due-paid,0) THEN
    RAISE EXCEPTION 'Payment exceeds remaining balance' USING ERRCODE='23514';
  END IF;
  RETURN NEW;
END $$;
-- Financial ledger entries are append-only for API clients. Reconciliation
-- continues via the existing payment trigger; corrections require owner review.
REVOKE UPDATE,DELETE ON public.payments FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.validate_invoice_payment_before_insert() FROM PUBLIC,anon,authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;

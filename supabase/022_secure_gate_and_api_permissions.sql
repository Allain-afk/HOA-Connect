BEGIN;
SET LOCAL lock_timeout = '10s';

-- Invoker views require grants AND policies on both underlying tables.
ALTER VIEW public.hoa_gate_pass SET (security_invoker=true);
REVOKE ALL ON public.hoa_gate_pass FROM PUBLIC,anon;
GRANT SELECT ON public.hoa_gate_pass TO authenticated;
ALTER TABLE public.hoa ENABLE ROW LEVEL SECURITY;
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT tablename,policyname FROM pg_policies WHERE schemaname='public'
    AND tablename=ANY(ARRAY['hoa','visitor_passes','visitor_logs','guard_assignments'])
  LOOP EXECUTE format('DROP POLICY %I ON public.%I',p.policyname,p.tablename); END LOOP;
END $$;
CREATE POLICY member_reads_hoa ON public.hoa FOR SELECT TO authenticated USING (
  private.is_hoa_admin(id) OR private.is_active_guard(id)
  OR EXISTS (SELECT 1 FROM public.residents r WHERE r.hoa_id=hoa.id AND private.owns_resident(r.id,r.hoa_id)));
CREATE POLICY admin_guard_read ON public.guard_assignments FOR SELECT TO authenticated USING (private.is_hoa_admin(hoa_id));
CREATE POLICY admin_guard_update ON public.guard_assignments FOR UPDATE TO authenticated
  USING (private.is_hoa_admin(hoa_id)) WITH CHECK (private.is_hoa_admin(hoa_id));
CREATE POLICY guard_read_self ON public.guard_assignments FOR SELECT TO authenticated USING (user_id=auth.uid());
CREATE POLICY admin_pass_read ON public.visitor_passes FOR SELECT TO authenticated USING (private.is_hoa_admin(hoa_id));
CREATE POLICY admin_pass_insert ON public.visitor_passes FOR INSERT TO authenticated WITH CHECK (private.is_hoa_admin(hoa_id));
CREATE POLICY guard_pass_read ON public.visitor_passes FOR SELECT TO authenticated USING (
  private.is_active_guard(hoa_id) AND status='active' AND now() BETWEEN valid_from AND valid_until);
CREATE POLICY staff_log_read ON public.visitor_logs FOR SELECT TO authenticated USING (
  private.is_hoa_admin(hoa_id) OR private.is_active_guard(hoa_id));
REVOKE ALL ON public.visitor_logs FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.visitor_logs TO authenticated;
REVOKE ALL ON public.visitor_passes FROM PUBLIC,anon,authenticated;
GRANT SELECT,INSERT ON public.visitor_passes TO authenticated;
REVOKE ALL ON public.hoa FROM PUBLIC,anon,authenticated;
GRANT SELECT ON public.hoa TO authenticated;

-- Atomic pass evaluation and log insertion. The row lock serializes usage
-- checks so concurrent visitors cannot exceed a finite max_uses limit.
-- Only the verified Edge Function's service role can call this function.
CREATE OR REPLACE FUNCTION public.visitor_checkin(
  p_token uuid, p_action text, p_name text DEFAULT NULL, p_purpose text DEFAULT NULL,
  p_unit text DEFAULT NULL, p_vehicle text DEFAULT NULL, p_phone text DEFAULT NULL,
  p_user_agent text DEFAULT NULL
) RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE pass public.visitor_passes%ROWTYPE; entry public.visitor_logs%ROWTYPE;
  state text; community text;
BEGIN
  IF p_action NOT IN ('lookup','submit') OR p_action IS NULL THEN
    RAISE EXCEPTION 'Invalid action' USING ERRCODE='22023';
  END IF;
  SELECT * INTO pass FROM public.visitor_passes WHERE access_token=p_token FOR UPDATE;
  IF NOT FOUND THEN RETURN jsonb_build_object('ok',false,'error','Invalid or unknown QR code.'); END IF;
  SELECT name INTO community FROM public.hoa WHERE id=pass.hoa_id;
  state := CASE WHEN pass.status='revoked' THEN 'revoked'
    WHEN now()<pass.valid_from OR now()>pass.valid_until THEN 'expired'
    WHEN pass.max_uses IS NOT NULL AND (SELECT count(*) FROM public.visitor_logs
      WHERE pass_id=pass.id AND pass_status_at_entry='valid') >= pass.max_uses THEN 'exhausted'
    ELSE 'valid' END;
  IF p_action='lookup' THEN
    RETURN jsonb_build_object('ok',true,'hoa_name',community,'pass',jsonb_build_object(
      'label',pass.label,'unit_number',pass.unit_number,'valid_from',pass.valid_from,
      'valid_until',pass.valid_until,'max_uses',pass.max_uses,'status',state));
  END IF;
  IF nullif(trim(p_name),'') IS NULL OR length(p_name)>80
    OR p_purpose IS NULL OR p_purpose NOT IN ('delivery','meeting','guest','service','other')
    OR nullif(trim(p_unit),'') IS NULL OR length(p_unit)>20
    OR length(p_vehicle)>15 OR length(p_phone)>20 THEN
    RAISE EXCEPTION 'Invalid visitor details' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.visitor_logs(hoa_id,pass_id,visitor_name,purpose,unit_number,vehicle_plate,phone,
    pass_status_at_entry,recorded_via,user_agent)
  VALUES(pass.hoa_id,pass.id,trim(p_name),p_purpose,trim(p_unit),nullif(trim(p_vehicle),''),nullif(trim(p_phone),''),
    state,'qr-self-checkin',left(p_user_agent,500)) RETURNING * INTO entry;
  RETURN jsonb_build_object('ok',true,'log_id',entry.id,'entered_at',entry.entered_at,
    'status',state,'pass_label',pass.label,'unit_number',pass.unit_number);
END $$;
REVOKE ALL ON FUNCTION public.visitor_checkin(uuid,text,text,text,text,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.visitor_checkin(uuid,text,text,text,text,text,text,text) TO service_role;

-- Public QR endpoints are bearer-token APIs. Bound abuse per token+action with
-- a persistent DB counter, rather than an ineffective per-instance JS Map.
CREATE TABLE IF NOT EXISTS private.public_request_limits (
  bucket text PRIMARY KEY, window_start timestamptz NOT NULL, requests integer NOT NULL
);
REVOKE ALL ON private.public_request_limits FROM PUBLIC,anon,authenticated,service_role;
CREATE OR REPLACE FUNCTION public.allow_public_request(p_bucket text,p_limit integer,p_window_seconds integer)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE hits integer;
BEGIN
  IF length(p_bucket)>150 OR p_limit NOT BETWEEN 1 AND 1000 OR p_window_seconds NOT BETWEEN 1 AND 3600 THEN
    RETURN false;
  END IF;
  DELETE FROM private.public_request_limits WHERE window_start < now()-interval '1 day';
  INSERT INTO private.public_request_limits AS r(bucket,window_start,requests) VALUES(p_bucket,now(),1)
  ON CONFLICT(bucket) DO UPDATE SET
    requests=CASE WHEN r.window_start<=now()-make_interval(secs=>p_window_seconds) THEN 1 ELSE r.requests+1 END,
    window_start=CASE WHEN r.window_start<=now()-make_interval(secs=>p_window_seconds) THEN now() ELSE r.window_start END
  RETURNING requests INTO hits;
  RETURN hits<=p_limit;
END $$;
REVOKE ALL ON FUNCTION public.allow_public_request(text,integer,integer) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.allow_public_request(text,integer,integer) TO service_role;

-- Anonymous clients use Edge Functions, never direct business tables.
DO $$ DECLARE t text; f record; BEGIN
  FOREACH t IN ARRAY ARRAY['profiles','residents','invoices','payments','notifications','audit_log',
    'maintenance_requests','community_events','hoa','guard_assignments','visitor_passes','visitor_logs','keepalive']
  LOOP
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC,anon',t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role',t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY',t);
  END LOOP;
  -- Internal trigger functions must not be exposed as callable RPCs. Pin
  -- legacy function lookup to trusted schemas (public is not client-writable).
  FOR f IN SELECT p.oid::regprocedure AS signature,p.proname,p.prorettype
    FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace WHERE n.nspname='public'
    AND p.proname=ANY(ARRAY['handle_new_user','reconcile_invoice_on_payment','validate_invoice_payment_before_insert',
      'audit_visitor_pass_change','ensure_gate_pass','set_maintenance_requests_updated_at','set_community_events_updated_at'])
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC,anon,authenticated',f.signature);
    IF f.proname NOT IN ('handle_new_user','validate_invoice_payment_before_insert') THEN
      EXECUTE format('ALTER FUNCTION %s SET search_path = public, pg_temp',f.signature);
    END IF;
  END LOOP;
END $$;
REVOKE CREATE ON SCHEMA public FROM PUBLIC,anon,authenticated;
REVOKE ALL ON ALL FUNCTIONS IN SCHEMA private FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION private.protect_profile(),private.protect_resident_link(),private.protect_resident_content() FROM authenticated;
GRANT SELECT ON public.residents,public.invoices,public.payments,public.notifications,
  public.maintenance_requests,public.community_events,public.audit_log TO authenticated;
GRANT INSERT,UPDATE,DELETE ON public.invoices,public.community_events TO authenticated;
GRANT INSERT,UPDATE,DELETE ON public.notifications,public.maintenance_requests TO authenticated;
GRANT INSERT ON public.payments TO authenticated;

-- Heartbeat is a server-only operation; the server route requires CRON_SECRET.
REVOKE ALL ON FUNCTION public.ping_keepalive() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.ping_keepalive() TO service_role;
REVOKE ALL ON FUNCTION public.revoke_visitor_pass(uuid) FROM PUBLIC,anon;
ALTER FUNCTION public.revoke_visitor_pass(uuid) SET search_path = public, pg_temp;
NOTIFY pgrst,'reload schema';
COMMIT;

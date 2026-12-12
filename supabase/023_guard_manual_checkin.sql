BEGIN;
SET LOCAL lock_timeout = '10s';

-- Manual visitor check-in for guards (and HOA admins) when a visitor cannot scan
-- the gate QR code. Keeps visitor_logs append-only for authenticated clients
-- while validating caller authorization, HOA gate pass, and input bounds.
CREATE OR REPLACE FUNCTION public.guard_manual_visitor_checkin(
  p_name    text,
  p_purpose text,
  p_unit    text,
  p_vehicle text DEFAULT NULL,
  p_phone   text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_hoa_id uuid;
  pass     public.visitor_passes%ROWTYPE;
  entry    public.visitor_logs%ROWTYPE;
  state    text;
  v_name   text := nullif(trim(p_name), '');
  v_unit   text := nullif(trim(p_unit), '');
  v_purpose text := lower(trim(coalesce(p_purpose, '')));
  v_vehicle text := nullif(trim(coalesce(p_vehicle, '')), '');
  v_phone   text := nullif(trim(coalesce(p_phone, '')), '');
BEGIN
  SELECT p.hoa_id INTO v_hoa_id
  FROM public.profiles p
  WHERE p.id = auth.uid();

  IF auth.uid() IS NULL
    OR v_hoa_id IS NULL
    OR NOT (private.is_active_guard(v_hoa_id) OR private.is_hoa_admin(v_hoa_id))
  THEN
    RAISE EXCEPTION 'Active guard or HOA administrator access required.'
      USING ERRCODE = '42501';
  END IF;

  SELECT vp.* INTO pass
  FROM public.hoa h
  JOIN public.visitor_passes vp ON vp.id = h.gate_pass_id
  WHERE h.id = v_hoa_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Gate pass is not configured for this HOA.'
      USING ERRCODE = 'P0002';
  END IF;

  IF v_name IS NULL OR length(v_name) > 80
    OR v_purpose NOT IN ('delivery', 'meeting', 'guest', 'service', 'other')
    OR v_unit IS NULL OR length(v_unit) > 20
    OR (v_vehicle IS NOT NULL AND length(v_vehicle) > 15)
    OR (v_phone IS NOT NULL AND length(v_phone) > 20)
  THEN
    RAISE EXCEPTION 'Invalid visitor details'
      USING ERRCODE = '22023';
  END IF;

  state := CASE
    WHEN pass.status = 'revoked' THEN 'revoked'
    WHEN now() < pass.valid_from OR now() > pass.valid_until THEN 'expired'
    ELSE 'valid'
  END;

  INSERT INTO public.visitor_logs (
    hoa_id,
    pass_id,
    visitor_name,
    purpose,
    unit_number,
    vehicle_plate,
    phone,
    pass_status_at_entry,
    recorded_via
  )
  VALUES (
    v_hoa_id,
    pass.id,
    v_name,
    v_purpose,
    v_unit,
    v_vehicle,
    v_phone,
    state,
    'guard-manual'
  )
  RETURNING * INTO entry;

  RETURN jsonb_build_object(
    'ok', true,
    'log_id', entry.id,
    'entered_at', entry.entered_at,
    'status', state,
    'pass_label', pass.label,
    'unit_number', entry.unit_number,
    'recorded_via', entry.recorded_via
  );
END;
$$;

REVOKE ALL ON FUNCTION public.guard_manual_visitor_checkin(text, text, text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.guard_manual_visitor_checkin(text, text, text, text, text) TO authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;

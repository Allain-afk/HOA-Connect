-- ============================================================================
-- 019_keepalive.sql — Lightweight PostgreSQL heartbeat to prevent 7-day pause
-- ============================================================================
-- Supabase free-tier inactivity checks monitor real PostgreSQL table activity.
-- This creates a single-row table and a rate-limited SECURITY DEFINER RPC
-- invoked daily by Vercel Cron (/api/keepalive).
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.keepalive (
  id             SMALLINT PRIMARY KEY CHECK (id = 1),
  last_pinged_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ping_count     BIGINT NOT NULL DEFAULT 0
);

INSERT INTO public.keepalive (id, last_pinged_at, ping_count)
VALUES (1, NOW(), 0)
ON CONFLICT (id) DO NOTHING;

ALTER TABLE public.keepalive ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.ping_keepalive()
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.keepalive%ROWTYPE;
BEGIN
  UPDATE public.keepalive
     SET last_pinged_at = NOW(),
         ping_count = ping_count + 1
   WHERE id = 1
     AND last_pinged_at <= NOW() - INTERVAL '1 minute'
  RETURNING * INTO v_row;

  IF NOT FOUND THEN
    SELECT * INTO v_row
      FROM public.keepalive
     WHERE id = 1;

    IF NOT FOUND THEN
      INSERT INTO public.keepalive (id, last_pinged_at, ping_count)
      VALUES (1, NOW(), 1)
      ON CONFLICT (id) DO UPDATE
        SET last_pinged_at = EXCLUDED.last_pinged_at
      RETURNING * INTO v_row;
    END IF;
  END IF;

  RETURN json_build_object(
    'ok', TRUE,
    'last_pinged_at', v_row.last_pinged_at,
    'ping_count', v_row.ping_count
  );
END;
$$;

REVOKE ALL ON FUNCTION public.ping_keepalive() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ping_keepalive() TO anon, authenticated;

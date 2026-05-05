-- ============================================================================
-- 016_forgot_password.sql — DEMO-ONLY self-serve password reset
-- ============================================================================
-- Two functions used by the /forgot-password and /reset-password screens.
-- These intentionally allow ANY caller (including unauthenticated) to:
--   1) Check whether an email exists in auth.users
--   2) Reset the password for that email
--
-- ⚠️  INSECURE BY DESIGN — for the project proposal / demo only.
-- Anyone who knows another user's email can take over their account.
-- For production, replace with Supabase's email-link reset
-- (supabase.auth.resetPasswordForEmail) and DROP these functions.
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------
-- 1. email_exists(): does an account with this email exist?
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.email_exists(email_in TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  found BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM auth.users
    WHERE LOWER(email) = LOWER(TRIM(email_in))
  ) INTO found;
  RETURN found;
END $$;

REVOKE ALL ON FUNCTION public.email_exists(TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.email_exists(TEXT) TO anon, authenticated;

-- ----------------------------------------------------------------
-- 2. reset_password_for_email(): rewrite encrypted_password.
--    No verification, no email — DEMO ONLY.
-- ----------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.reset_password_for_email(
  email_in     TEXT,
  new_password TEXT
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  target_id UUID;
BEGIN
  IF length(new_password) < 8 THEN
    RAISE EXCEPTION 'Password must be at least 8 characters';
  END IF;

  SELECT id INTO target_id
  FROM auth.users
  WHERE LOWER(email) = LOWER(TRIM(email_in));

  IF target_id IS NULL THEN
    RAISE EXCEPTION 'No account found for that email';
  END IF;

  UPDATE auth.users
     SET encrypted_password = crypt(new_password, gen_salt('bf')),
         updated_at         = NOW()
   WHERE id = target_id;

  RETURN TRUE;
END $$;

REVOKE ALL ON FUNCTION public.reset_password_for_email(TEXT, TEXT) FROM PUBLIC;
GRANT  EXECUTE ON FUNCTION public.reset_password_for_email(TEXT, TEXT) TO anon, authenticated;

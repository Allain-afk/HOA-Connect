-- Apply after 019. Never re-run 016: it grants an account-takeover API.
-- No account/password data is rewritten by this migration.
BEGIN;
SET LOCAL lock_timeout = '10s';

-- Remove both explicit grants and PUBLIC's inherited execute privilege first.
DO $$
DECLARE f regprocedure;
BEGIN
  FOR f IN SELECT p.oid::regprocedure FROM pg_proc p
    JOIN pg_namespace n ON n.oid = p.pronamespace
    WHERE n.nspname = 'public' AND p.proname IN ('email_exists', 'reset_password_for_email')
  LOOP
    EXECUTE format('REVOKE ALL ON FUNCTION %s FROM PUBLIC, anon, authenticated, service_role', f);
    EXECUTE format('DROP FUNCTION %s', f);
  END LOOP;
END $$;

CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC, anon, authenticated;
GRANT USAGE ON SCHEMA private TO authenticated, service_role;

-- Authorization helpers live outside the exposed public API schema.
CREATE OR REPLACE FUNCTION private.is_hoa_admin(target_hoa uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid() AND p.role = 'admin' AND p.hoa_id = target_hoa);
$$;
CREATE OR REPLACE FUNCTION private.is_active_guard(target_hoa uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles p
    JOIN public.guard_assignments g ON g.user_id = p.id AND g.hoa_id = p.hoa_id
    WHERE p.id = auth.uid() AND p.role = 'guard' AND p.hoa_id = target_hoa AND g.status = 'active');
$$;
CREATE OR REPLACE FUNCTION private.owns_resident(target_resident uuid, target_hoa uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT EXISTS (SELECT 1 FROM public.residents r
    JOIN public.profiles p ON p.id = r.user_id AND p.hoa_id = r.hoa_id
    WHERE r.id = target_resident AND r.hoa_id = target_hoa AND r.user_id = auth.uid()
      AND p.role = 'resident' AND r.status = 'active');
$$;
REVOKE ALL ON FUNCTION private.is_hoa_admin(uuid), private.is_active_guard(uuid), private.owns_resident(uuid,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.is_hoa_admin(uuid), private.is_active_guard(uuid), private.owns_resident(uuid,uuid) TO authenticated, service_role;

-- Replace every old profile policy; permissive policies combine with OR.
DO $$ DECLARE p record; BEGIN
  FOR p IN SELECT policyname FROM pg_policies WHERE schemaname='public' AND tablename='profiles'
  LOOP EXECUTE format('DROP POLICY %I ON public.profiles',p.policyname); END LOOP;
END $$;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.profiles FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.profiles TO authenticated;
GRANT UPDATE(full_name) ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
CREATE POLICY profile_read_self ON public.profiles FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY profile_update_name ON public.profiles FOR UPDATE TO authenticated
  USING (id = auth.uid()) WITH CHECK (id = auth.uid());

-- Defense against future broad grants: role, id, HOA and timestamps are protected.
-- Role management remains in the admin-authorized provisioning Edge Functions
-- (service_role), or the database owner's audited maintenance process.
CREATE OR REPLACE FUNCTION private.protect_profile()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP <> 'UPDATE' THEN
      RAISE EXCEPTION 'Profiles are provisioned by authorized administrators' USING ERRCODE='42501';
    END IF;
    IF (to_jsonb(NEW) - 'full_name') IS DISTINCT FROM (to_jsonb(OLD) - 'full_name') THEN
      RAISE EXCEPTION 'Privileged profile attributes cannot be changed' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_profile_attributes ON public.profiles;
CREATE TRIGGER protect_profile_attributes BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION private.protect_profile();

-- Prevent a tenant admin from linking their resident to a different auth user
-- and then abusing the first-login password endpoint to take over that account.
REVOKE INSERT, UPDATE ON public.residents FROM PUBLIC, anon, authenticated;
GRANT INSERT(hoa_id,unit_number,owner_name,email,phone,monthly_dues,status,default_due_day),
  UPDATE(unit_number,owner_name,email,phone,monthly_dues,status,default_due_day)
  ON public.residents TO authenticated;
CREATE OR REPLACE FUNCTION private.protect_resident_link()
RETURNS trigger LANGUAGE plpgsql SET search_path = '' AS $$
BEGIN
  IF current_user IN ('anon','authenticated') THEN
    IF TG_OP='INSERT' THEN
      IF NEW.user_id IS NOT NULL OR NEW.requires_password_change OR NEW.password_changed_at IS NOT NULL THEN
        RAISE EXCEPTION 'Resident access is provisioned by the server' USING ERRCODE='42501';
      END IF;
    ELSIF NEW.user_id IS DISTINCT FROM OLD.user_id OR NEW.hoa_id IS DISTINCT FROM OLD.hoa_id
      OR NEW.requires_password_change IS DISTINCT FROM OLD.requires_password_change
      OR NEW.password_changed_at IS DISTINCT FROM OLD.password_changed_at THEN
      RAISE EXCEPTION 'Resident access attributes cannot be changed' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS protect_resident_access ON public.residents;
CREATE TRIGGER protect_resident_access BEFORE INSERT OR UPDATE ON public.residents
  FOR EACH ROW EXECUTE FUNCTION private.protect_resident_link();

REVOKE INSERT, UPDATE, DELETE ON public.guard_assignments FROM PUBLIC, anon, authenticated;
GRANT UPDATE(status,display_name) ON public.guard_assignments TO authenticated;

-- Ignore user-supplied role/HOA metadata during signup.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
BEGIN
  INSERT INTO public.profiles(id,full_name,role)
  VALUES (NEW.id,NEW.raw_user_meta_data->>'full_name','resident') ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

NOTIFY pgrst, 'reload schema';
COMMIT;

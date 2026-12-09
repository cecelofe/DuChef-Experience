-- DuChef V4 — Supabase Row Level Security
-- Uses auth.uid() and profiles.auth_user_id. Run AFTER FULL_SCHEMA.sql.
-- Helper functions are SECURITY DEFINER so policy evaluation does not recurse.
-- Never use service_role keys in the mobile/web client.

CREATE SCHEMA IF NOT EXISTS app_private;

-- Enable and force RLS on every application table before policies.
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target.tablename);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', target.tablename);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION app_private.current_profile_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.current_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((SELECT role::text FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1), 'anon')
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id WHERE p.auth_user_id = auth.uid() AND au.active)
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin_any(roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id
    WHERE p.auth_user_id = auth.uid() AND au.active AND au.admin_role::text = ANY (roles)
  )
$$;

CREATE OR REPLACE FUNCTION app_private.current_chef_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT c.id FROM public.chefs c JOIN public.profiles p ON p.id = c.profile_id
  WHERE p.auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_conversation(p_conversation uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = p_conversation
      AND (c.client_profile_id = app_private.current_profile_id() OR c.chef_id = app_private.current_chef_id() OR app_private.is_admin())
  )
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_booking(p_booking uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = p_booking
      AND (
        b.client_profile_id = app_private.current_profile_id()
        OR b.chef_id = app_private.current_chef_id()
        OR EXISTS (SELECT 1 FROM public.delivery_assignments da JOIN public.couriers co ON co.id = da.courier_id
                   WHERE da.booking_id = b.id AND co.profile_id = app_private.current_profile_id())
        OR app_private.is_admin()
      )
  )
$$;

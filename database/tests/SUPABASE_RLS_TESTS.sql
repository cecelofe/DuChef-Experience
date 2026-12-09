-- DuChef V4 — Supabase RLS behavioral test with a simulated JWT claim
-- Run in a DISPOSABLE Supabase project AFTER INSTALL_SUPABASE.sql + DEMO_SEED.sql.
-- The demo profile is linked to a synthetic auth subject for this test only.
-- Everything rolls back. Never run against production.

BEGIN;
SET LOCAL statement_timeout = '60s';

UPDATE public.profiles
SET auth_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
WHERE id = '11111111-1111-4111-8111-111111111111';

GRANT USAGE ON SCHEMA public, app_private, auth TO authenticated;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private TO authenticated;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

DO $$
DECLARE
  own_bookings integer;
  own_profile integer;
BEGIN
  SELECT count(*) INTO own_bookings FROM public.bookings;
  SELECT count(*) INTO own_profile FROM public.profiles;
  IF own_bookings < 1 OR own_profile <> 1 THEN
    RAISE EXCEPTION 'Supabase RLS: esperado 1 reserva e 1 perfil, obtido %, %', own_bookings, own_profile;
  END IF;
  RAISE NOTICE 'Supabase RLS: reservas próprias = %, perfis próprios = %', own_bookings, own_profile;
END $$;

SET LOCAL request.jwt.claim.sub = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';

DO $$
DECLARE
  leaked_bookings integer;
  leaked_profiles integer;
BEGIN
  SELECT count(*) INTO leaked_bookings FROM public.bookings;
  SELECT count(*) INTO leaked_profiles FROM public.profiles;
  IF leaked_bookings <> 0 OR leaked_profiles <> 0 THEN
    RAISE EXCEPTION 'Supabase RLS vazou dados: bookings=%, profiles=%', leaked_bookings, leaked_profiles;
  END IF;
  RAISE NOTICE 'Supabase RLS: nenhum dado de terceiros visível';
END $$;

RESET ROLE;
ROLLBACK;

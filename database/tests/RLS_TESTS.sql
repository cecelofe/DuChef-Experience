-- DuChef V4 — RLS structural and behavioral tests
-- Prerequisites: schema + DEMO_SEED loaded; run as a role allowed to CREATE ROLE
-- (or pre-create duchef_rls_test manually). All changes roll back.

BEGIN;
SET LOCAL statement_timeout = '60s';

DO $$
DECLARE
  missing_rls text;
  policy_count integer;
BEGIN
  SELECT string_agg(tablename, ', ') INTO missing_rls
  FROM pg_tables
  WHERE schemaname = 'public' AND rowsecurity = false;
  IF missing_rls IS NOT NULL THEN
    RAISE EXCEPTION 'Tabelas sem RLS: %', missing_rls;
  END IF;

  SELECT count(*) INTO policy_count FROM pg_policies WHERE schemaname = 'public';
  IF policy_count < 80 THEN
    RAISE EXCEPTION 'Poucas políticas RLS instaladas: %', policy_count;
  END IF;
  RAISE NOTICE 'RLS estrutural: % políticas ativas', policy_count;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'duchef_rls_test') THEN
    EXECUTE 'CREATE ROLE duchef_rls_test NOLOGIN';
  END IF;
END $$;

GRANT USAGE ON SCHEMA public TO duchef_rls_test;
GRANT USAGE ON SCHEMA app_private TO duchef_rls_test;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO duchef_rls_test;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private TO duchef_rls_test;

SET LOCAL ROLE duchef_rls_test;
SET LOCAL app.current_profile_id = '11111111-1111-4111-8111-111111111111';
SET LOCAL app.current_app_role = 'client';

DO $$
DECLARE
  own_bookings integer;
  own_profile integer;
BEGIN
  SELECT count(*) INTO own_bookings FROM public.bookings;
  IF own_bookings < 1 THEN
    RAISE EXCEPTION 'Cliente Camila deveria ver ao menos 1 reserva própria (viu %)', own_bookings;
  END IF;
  SELECT count(*) INTO own_profile FROM public.profiles;
  IF own_profile <> 1 THEN
    RAISE EXCEPTION 'Cliente deveria ver apenas o próprio perfil (viu %)', own_profile;
  END IF;
  RAISE NOTICE 'RLS cliente: reservas próprias = %, perfis próprios = %', own_bookings, own_profile;
END $$;

SET LOCAL app.current_profile_id = '99999999-9999-4999-8999-999999999999';
DO $$
DECLARE
  leaked_bookings integer;
  leaked_profiles integer;
BEGIN
  SELECT count(*) INTO leaked_bookings FROM public.bookings;
  SELECT count(*) INTO leaked_profiles FROM public.profiles;
  IF leaked_bookings <> 0 OR leaked_profiles <> 0 THEN
    RAISE EXCEPTION 'Isolamento falhou: bookings=%, profiles=%', leaked_bookings, leaked_profiles;
  END IF;
  RAISE NOTICE 'RLS isolamento: nenhum dado de terceiros visível';
END $$;

RESET ROLE;
ROLLBACK;

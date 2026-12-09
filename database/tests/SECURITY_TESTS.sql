-- DuChef V4 QA — negative and positive RLS/trigger tests (generic PostgreSQL)
-- Requires schema + POSTGRESQL_RLS + SECURITY_HARDENING + DEMO_SEED.
-- Everything rolls back. Run as a migration role allowed to create roles.

BEGIN;
SET LOCAL statement_timeout = '60s';

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'duchef_sec_test') THEN
    EXECUTE 'CREATE ROLE duchef_sec_test NOLOGIN';
  END IF;
END $$;

GRANT USAGE ON SCHEMA public, app_private TO duchef_sec_test;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO duchef_sec_test;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private TO duchef_sec_test;

-- Synthetic actors used only inside this transaction.
INSERT INTO public.profiles (id, name, email, role, city)
VALUES
  ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Chef Segurança QA', 'chef.qa@exemplo.com.br', 'pro', 'São Paulo'),
  ('ffffffff-ffff-4fff-8fff-ffffffffffff', 'Empresa QA', 'empresa.qa@exemplo.com.br', 'client', 'São Paulo'),
  ('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'Entregador QA', 'courier.qa@exemplo.com.br', 'courier', 'São Paulo')
ON CONFLICT (id) DO NOTHING;

UPDATE public.chefs SET profile_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
WHERE id = '22222222-2222-4222-8222-222222222222';

INSERT INTO public.companies (id, name, legal_name, city, status)
VALUES ('aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa', 'Empresa QA', 'Empresa QA Ltda', 'São Paulo', 'ativa')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.company_users (id, company_id, profile_id, name, email, company_role)
VALUES
  ('aaaaaaaa-2222-4222-8222-aaaaaaaaaaaa', 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
   '11111111-1111-4111-8111-111111111111', 'Camila Duarte', 'camila.duarte@exemplo.com.br', 'admin'),
  ('aaaaaaaa-3333-4333-8333-aaaaaaaaaaaa', 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
   'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'Chef Segurança QA', 'chef.qa@exemplo.com.br', 'solicitante')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.verification_profiles (chef_id, legal_name, document_type, document_masked)
VALUES ('22222222-2222-4222-8222-222222222222', 'Chef QA', 'CPF_DEMO', '***.***.***-**')
ON CONFLICT (chef_id) DO NOTHING;

INSERT INTO public.couriers (id, profile_id, name, city, vehicle, status)
VALUES ('cccccccc-1111-4111-8111-cccccccccccc', 'dddddddd-dddd-4ddd-8ddd-dddddddddddd',
        'Entregador QA', 'São Paulo', 'moto', 'em_entrega')
ON CONFLICT (id) DO NOTHING;
INSERT INTO public.delivery_assignments (id, booking_id, courier_id, status, pin_hash, city)
VALUES ('cccccccc-2222-4222-8222-cccccccccccc', '44444444-4444-4444-8444-444444444444',
        'cccccccc-1111-4111-8111-cccccccccccc', 'entregue', 'demo:1234', 'São Paulo')
ON CONFLICT (id) DO NOTHING;

SET LOCAL ROLE duchef_sec_test;
SET LOCAL app.current_app_role = 'client';
SET LOCAL app.current_profile_id = '11111111-1111-4111-8111-111111111111';

-- Company membership must not recurse and must isolate non-members.
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.company_users;
  IF n <> 2 THEN RAISE EXCEPTION 'company_users member view expected 2, got %', n; END IF;
  SET LOCAL app.current_profile_id = '99999999-9999-4999-8999-999999999999';
  SELECT count(*) INTO n FROM public.company_users;
  IF n <> 0 THEN RAISE EXCEPTION 'company_users leaked % rows to outsider', n; END IF;
END $$;

-- Restore the client and attempt forbidden changes.
SET LOCAL app.current_profile_id = '11111111-1111-4111-8111-111111111111';
DO $$
DECLARE blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = app_private.current_profile_id();
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'cliente alterou o próprio papel'; END IF;

  blocked := false;
  BEGIN
    UPDATE public.bookings SET total_cents = 1 WHERE id = '44444444-4444-4444-8444-444444444444';
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'cliente alterou total da reserva'; END IF;

  blocked := false;
  BEGIN
    INSERT INTO public.payments (booking_id, method, amount_cents, idempotency_key)
    VALUES ('44444444-4444-4444-8444-444444444444', 'pix_simulado', 100, 'qa-forbidden');
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'cliente inseriu pagamento diretamente'; END IF;
END $$;

-- Professional approval cannot be changed by the chef.
SET LOCAL app.current_profile_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
SET LOCAL app.current_app_role = 'pro';
DO $$
DECLARE blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.chefs SET approval_status = 'suspended'
    WHERE profile_id = app_private.current_profile_id();
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'chef alterou aprovação'; END IF;

  blocked := false;
  DECLARE affected integer := 0;
  BEGIN
    UPDATE public.verification_profiles SET sanitary_doc_status = 'aprovado'
    WHERE chef_id = app_private.current_chef_id();
    GET DIAGNOSTICS affected = ROW_COUNT;
    IF affected = 0 THEN blocked := true; END IF;
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'chef alterou verificação'; END IF;
END $$;

-- Courier sees an assignment only while it is actionable.
SET LOCAL app.current_profile_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
SET LOCAL app.current_app_role = 'courier';
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.delivery_assignments;
  IF n <> 0 THEN RAISE EXCEPTION 'entregador viu % assignment encerrado', n; END IF;
END $$;

RESET ROLE;
UPDATE public.delivery_assignments SET status = 'em_rota'
WHERE id = 'cccccccc-2222-4222-8222-cccccccccccc';
SET LOCAL ROLE duchef_sec_test;
SET LOCAL app.current_profile_id = 'dddddddd-dddd-4ddd-8ddd-dddddddddddd';
SET LOCAL app.current_app_role = 'courier';
DO $$
DECLARE n integer;
BEGIN
  SELECT count(*) INTO n FROM public.delivery_assignments;
  IF n <> 1 THEN RAISE EXCEPTION 'entregador não viu assignment ativo (viu %)', n; END IF;
END $$;

RESET ROLE;
ROLLBACK;

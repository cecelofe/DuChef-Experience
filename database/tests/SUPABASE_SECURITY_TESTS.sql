-- DuChef V4 QA — Supabase trigger/RLS negative tests with simulated JWT.
-- Run only in a disposable Supabase project after INSTALL_SUPABASE + DEMO_SEED.
-- All changes roll back.

BEGIN;
SET LOCAL statement_timeout = '60s';

UPDATE public.profiles SET auth_user_id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'
WHERE id = '11111111-1111-4111-8111-111111111111';

INSERT INTO public.profiles (id, auth_user_id, name, email, role, city)
VALUES ('eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee', 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
        'Chef Supabase QA', 'chef.supabase.qa@exemplo.com.br', 'pro', 'São Paulo')
ON CONFLICT (id) DO NOTHING;
UPDATE public.chefs SET profile_id = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee'
WHERE id = '22222222-2222-4222-8222-222222222222';

GRANT USAGE ON SCHEMA public, app_private, auth TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA app_private TO authenticated;

SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claim.sub = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';

DO $$
DECLARE blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.profiles SET role = 'admin' WHERE id = app_private.current_profile_id();
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Supabase: cliente alterou papel'; END IF;

  blocked := false;
  BEGIN
    UPDATE public.bookings SET total_cents = 1
    WHERE id = '44444444-4444-4444-8444-444444444444';
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Supabase: cliente alterou total'; END IF;

  blocked := false;
  BEGIN
    INSERT INTO public.payments (booking_id, method, amount_cents, idempotency_key)
    VALUES ('44444444-4444-4444-8444-444444444444', 'pix_simulado', 100, 'supabase-forbidden');
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Supabase: cliente inseriu pagamento'; END IF;
END $$;

SET LOCAL request.jwt.claim.sub = 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee';
DO $$
DECLARE blocked boolean := false;
BEGIN
  BEGIN
    UPDATE public.chefs SET approval_status = 'suspended'
    WHERE profile_id = app_private.current_profile_id();
  EXCEPTION WHEN OTHERS THEN blocked := true;
  END;
  IF NOT blocked THEN RAISE EXCEPTION 'Supabase: chef alterou aprovação'; END IF;
END $$;

RESET ROLE;
ROLLBACK;

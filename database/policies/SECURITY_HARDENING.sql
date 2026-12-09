-- DuChef V4 QA — RLS and privilege hardening
-- Run AFTER POSTGRESQL_RLS.sql or SUPABASE_RLS.sql.
-- The application identity must be set by a trusted backend; clients never set
-- app.current_profile_id / app.current_app_role themselves.

CREATE OR REPLACE FUNCTION app_private.is_company_member(p_company uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.company_users cu
    WHERE cu.company_id = p_company
      AND cu.profile_id = app_private.current_profile_id()
      AND cu.active
  )
$$;

CREATE OR REPLACE FUNCTION app_private.is_privileged_session()
RETURNS boolean LANGUAGE sql STABLE SET search_path = public, pg_temp AS $$
  SELECT current_user IN ('postgres', 'supabase_admin', 'service_role')
      OR EXISTS (SELECT 1 FROM pg_roles WHERE rolname = current_user AND rolsuper)
      OR app_private.is_admin()
$$;


-- A courier loses booking-derived access as soon as the assignment closes.
CREATE OR REPLACE FUNCTION app_private.can_access_booking(p_booking uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = p_booking
      AND (
        b.client_profile_id = app_private.current_profile_id()
        OR b.chef_id = app_private.current_chef_id()
        OR EXISTS (
          SELECT 1 FROM public.delivery_assignments da
          JOIN public.couriers co ON co.id = da.courier_id
          WHERE da.booking_id = b.id
            AND co.profile_id = app_private.current_profile_id()
            AND da.status IN ('pendente','aceita','retirada','em_rota')
        )
        OR app_private.is_admin()
      )
  )
$$;

-- Break the company_users self-reference recursion.
DROP POLICY IF EXISTS company_users_member_read ON public.company_users;
CREATE POLICY company_users_member_read ON public.company_users FOR SELECT
  USING (
    profile_id = app_private.current_profile_id()
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR app_private.is_company_member(company_id)
  );
DROP POLICY IF EXISTS company_users_admin_write ON public.company_users;
DROP POLICY IF EXISTS company_users_admin_write ON public.company_users;
CREATE POLICY company_users_admin_write ON public.company_users FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes']));

DROP POLICY IF EXISTS companies_member_read ON public.companies;
CREATE POLICY companies_member_read ON public.companies FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento'])
    OR app_private.is_company_member(id)
  );

DROP POLICY IF EXISTS cost_centers_admin_write ON public.cost_centers;
DROP POLICY IF EXISTS cost_centers_admin_write ON public.cost_centers;
CREATE POLICY cost_centers_admin_write ON public.cost_centers FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro']));

-- Admin registry is visible only to the roles that govern access.
DROP POLICY IF EXISTS admin_users_admin_read ON public.admin_users;
CREATE POLICY admin_users_admin_read ON public.admin_users FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']));

-- Professional approval and commercial fields are backoffice-only.
DROP POLICY IF EXISTS verification_chef_admin ON public.verification_profiles;
DROP POLICY IF EXISTS verification_chef_select ON public.verification_profiles;
CREATE POLICY verification_chef_select ON public.verification_profiles FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']));
DROP POLICY IF EXISTS verification_admin_write ON public.verification_profiles;
CREATE POLICY verification_admin_write ON public.verification_profiles FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));

DROP POLICY IF EXISTS verification_docs_access ON public.verification_documents;
DROP POLICY IF EXISTS verification_docs_select ON public.verification_documents;
CREATE POLICY verification_docs_select ON public.verification_documents FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']));
DROP POLICY IF EXISTS verification_docs_write ON public.verification_documents;
CREATE POLICY verification_docs_write ON public.verification_documents FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));

-- Daily schedule is managed by its chef, never by a client.
DROP POLICY IF EXISTS availability_chef_read ON public.availability_slots;
CREATE POLICY availability_chef_read ON public.availability_slots FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));
DROP POLICY IF EXISTS availability_chef_write ON public.availability_slots;
DROP POLICY IF EXISTS availability_chef_write ON public.availability_slots;
CREATE POLICY availability_chef_write ON public.availability_slots FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));

-- A courier keeps access only while the delivery is still actionable.
DROP POLICY IF EXISTS delivery_assignments_courier ON public.delivery_assignments;
CREATE POLICY delivery_assignments_courier ON public.delivery_assignments FOR SELECT
  USING (
    (
      courier_id IN (SELECT id FROM public.couriers WHERE profile_id = app_private.current_profile_id())
      AND status IN ('pendente','aceita','retirada','em_rota')
    )
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR (booking_id IS NOT NULL AND app_private.can_access_booking(booking_id))
  );

-- Services are public when active.
DROP POLICY IF EXISTS services_public_read ON public.services;
DROP POLICY IF EXISTS services_public_read ON public.services;
CREATE POLICY services_public_read ON public.services FOR SELECT USING (active OR app_private.is_admin());

-- Triggers protect fields that RLS alone cannot distinguish by column.
CREATE OR REPLACE FUNCTION app_private.protect_profile_admin_fields()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF app_private.is_privileged_session() THEN RETURN NEW; END IF;
  IF NEW.role IS DISTINCT FROM OLD.role
     OR NEW.auth_user_id IS DISTINCT FROM OLD.auth_user_id
     OR NEW.deleted_at IS DISTINCT FROM OLD.deleted_at
     OR NEW.anonymized_at IS DISTINCT FROM OLD.anonymized_at
     OR NEW.demo IS DISTINCT FROM OLD.demo THEN
    RAISE EXCEPTION 'Campos administrativos do perfil exigem backoffice';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protect_profile_admin_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_admin_fields
BEFORE UPDATE ON public.profiles FOR EACH ROW
EXECUTE FUNCTION app_private.protect_profile_admin_fields();

CREATE OR REPLACE FUNCTION app_private.protect_chef_admin_fields()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF app_private.is_privileged_session() THEN RETURN NEW; END IF;
  IF NEW.approval_status IS DISTINCT FROM OLD.approval_status
     OR NEW.commission_override_percent IS DISTINCT FROM OLD.commission_override_percent
     OR NEW.plan_id IS DISTINCT FROM OLD.plan_id
     OR NEW.demo IS DISTINCT FROM OLD.demo
     OR NEW.demo_curated IS DISTINCT FROM OLD.demo_curated
     OR NEW.archived_at IS DISTINCT FROM OLD.archived_at
     OR NEW.rating IS DISTINCT FROM OLD.rating
     OR NEW.review_count IS DISTINCT FROM OLD.review_count THEN
    RAISE EXCEPTION 'Aprovação, comissão e curadoria do chef exigem backoffice';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protect_chef_admin_fields ON public.chefs;
CREATE TRIGGER trg_protect_chef_admin_fields
BEFORE UPDATE ON public.chefs FOR EACH ROW
EXECUTE FUNCTION app_private.protect_chef_admin_fields();

CREATE OR REPLACE FUNCTION app_private.protect_booking_client_fields()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP <> 'UPDATE' OR app_private.is_privileged_session() THEN RETURN NEW; END IF;
  IF OLD.client_profile_id = app_private.current_profile_id()
     AND OLD.chef_id IS DISTINCT FROM app_private.current_chef_id() THEN
    IF NEW.subtotal_cents IS DISTINCT FROM OLD.subtotal_cents
       OR NEW.ingredients_cents IS DISTINCT FROM OLD.ingredients_cents
       OR NEW.travel_fee_cents IS DISTINCT FROM OLD.travel_fee_cents
       OR NEW.delivery_fee_cents IS DISTINCT FROM OLD.delivery_fee_cents
       OR NEW.addons_cents IS DISTINCT FROM OLD.addons_cents
       OR NEW.extra_expenses_cents IS DISTINCT FROM OLD.extra_expenses_cents
       OR NEW.commission_cents IS DISTINCT FROM OLD.commission_cents
       OR NEW.platform_fee_cents IS DISTINCT FROM OLD.platform_fee_cents
       OR NEW.discount_cents IS DISTINCT FROM OLD.discount_cents
       OR NEW.total_cents IS DISTINCT FROM OLD.total_cents
       OR NEW.chef_net_cents IS DISTINCT FROM OLD.chef_net_cents
       OR NEW.payment_status IS DISTINCT FROM OLD.payment_status THEN
      RAISE EXCEPTION 'Cliente não altera valores, comissão ou pagamento da reserva';
    END IF;
    IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status <> 'cancelado' THEN
      RAISE EXCEPTION 'Cliente só pode cancelar a própria reserva';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protect_booking_client_fields ON public.bookings;
CREATE TRIGGER trg_protect_booking_client_fields
BEFORE UPDATE ON public.bookings FOR EACH ROW
EXECUTE FUNCTION app_private.protect_booking_client_fields();

-- Functions with side effects must not be executable by every DB role.
REVOKE ALL ON FUNCTION public.anonymize_profile(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.purge_expired_live_positions(timestamptz) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.wallet_balance_from_ledger(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.apply_commission_rule(uuid, text, uuid, date) FROM PUBLIC;

-- Supabase: remove column-level updates that bypass the admin trigger.
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    REVOKE UPDATE (role, auth_user_id, deleted_at, anonymized_at, demo) ON public.profiles FROM authenticated;
    REVOKE INSERT (auth_user_id, deleted_at, anonymized_at, demo) ON public.profiles FROM authenticated;
  END IF;
END $$;

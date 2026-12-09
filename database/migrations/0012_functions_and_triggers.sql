-- DuChef V4 — 0012 domain functions and triggers
-- Monetary values are BIGINT centavos. No floating point money.

CREATE OR REPLACE FUNCTION public.prepare_booking_window()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.duration_hours IS NULL OR NEW.duration_hours <= 0 THEN
    NEW.duration_hours := 4;
  END IF;
  IF NEW.prep_minutes IS NULL THEN NEW.prep_minutes := 60; END IF;
  IF NEW.travel_minutes IS NULL THEN NEW.travel_minutes := 0; END IF;
  IF NEW.end_time IS NULL THEN
    NEW.end_time := NEW.start_time + make_interval(hours => NEW.duration_hours);
  END IF;
  NEW.window_start := ((NEW.service_date + NEW.start_time) AT TIME ZONE 'America/Sao_Paulo')
    - make_interval(mins => NEW.prep_minutes);
  IF NEW.end_time <= NEW.start_time THEN
    NEW.window_end := ((NEW.service_date + NEW.end_time + interval '1 day') AT TIME ZONE 'America/Sao_Paulo')
      + make_interval(mins => NEW.travel_minutes);
  ELSE
    NEW.window_end := ((NEW.service_date + NEW.end_time) AT TIME ZONE 'America/Sao_Paulo')
      + make_interval(mins => NEW.travel_minutes);
  END IF;
  RETURN NEW;
END $$;

CREATE OR REPLACE FUNCTION public.validate_booking_financials()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  gross_cents bigint;
BEGIN
  gross_cents := NEW.subtotal_cents + NEW.ingredients_cents + NEW.travel_fee_cents
    + NEW.delivery_fee_cents + NEW.addons_cents + NEW.extra_expenses_cents;
  IF NEW.commission_cents + NEW.chef_net_cents <> gross_cents THEN
    RAISE EXCEPTION 'Booking %: commission + net (%) != gross (%)',
      NEW.code, NEW.commission_cents + NEW.chef_net_cents, gross_cents;
  END IF;
  IF NEW.total_cents <> gross_cents + NEW.platform_fee_cents - NEW.discount_cents THEN
    RAISE EXCEPTION 'Booking %: total (%) != gross + platform_fee - discount (%)',
      NEW.code, NEW.total_cents, gross_cents + NEW.platform_fee_cents - NEW.discount_cents;
  END IF;
  IF NEW.status IN ('preparo','embalando','saiu_entrega','entregue','a_caminho','chegou','em_andamento','concluido')
     AND NEW.payment_status <> 'simulado_pago' THEN
    RAISE EXCEPTION 'Booking %: execution status requires simulated payment', NEW.code;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_prepare_booking_window ON public.bookings;
CREATE TRIGGER trg_prepare_booking_window
BEFORE INSERT OR UPDATE OF service_date, start_time, end_time, duration_hours, prep_minutes, travel_minutes
ON public.bookings FOR EACH ROW EXECUTE FUNCTION public.prepare_booking_window();

DROP TRIGGER IF EXISTS trg_validate_booking_financials ON public.bookings;
CREATE TRIGGER trg_validate_booking_financials
BEFORE INSERT OR UPDATE ON public.bookings
FOR EACH ROW EXECUTE FUNCTION public.validate_booking_financials();

CREATE OR REPLACE FUNCTION public.prevent_ledger_mutation()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'ledger_entries is append-only: use compensating adjustment entries';
END $$;

DROP TRIGGER IF EXISTS trg_ledger_no_update ON public.ledger_entries;
CREATE TRIGGER trg_ledger_no_update BEFORE UPDATE OR DELETE ON public.ledger_entries
FOR EACH ROW EXECUTE FUNCTION public.prevent_ledger_mutation();

CREATE OR REPLACE FUNCTION public.validate_review_eligibility()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  eligible boolean;
BEGIN
  IF NEW.status = 'visivel' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.bookings b
      WHERE b.id = NEW.booking_id
        AND b.chef_id = NEW.chef_id
        AND b.status = 'concluido'
    ) INTO eligible;
    IF NOT eligible THEN
      RAISE EXCEPTION 'Review % requires a completed booking for the same chef', NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_validate_review_eligibility ON public.reviews;
CREATE TRIGGER trg_validate_review_eligibility
BEFORE INSERT OR UPDATE OF status ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.validate_review_eligibility();

CREATE OR REPLACE FUNCTION public.refresh_chef_rating()
RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  target_chef uuid;
BEGIN
  target_chef := COALESCE(NEW.chef_id, OLD.chef_id);
  UPDATE public.chefs c
  SET rating = COALESCE((
        SELECT round(avg(r.rating)::numeric, 2)
        FROM public.reviews r
        WHERE r.chef_id = target_chef AND r.status = 'visivel'
      ), 0),
      review_count = (
        SELECT count(*) FROM public.reviews r
        WHERE r.chef_id = target_chef AND r.status = 'visivel'
      ),
      updated_at = now()
  WHERE c.id = target_chef;
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_refresh_chef_rating ON public.reviews;
CREATE TRIGGER trg_refresh_chef_rating
AFTER INSERT OR UPDATE OF status OR DELETE ON public.reviews
FOR EACH ROW EXECUTE FUNCTION public.refresh_chef_rating();

CREATE OR REPLACE FUNCTION public.touch_conversation_after_message()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.conversations
  SET last_message_at = NEW.created_at, updated_at = now()
  WHERE id = NEW.conversation_id;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_touch_conversation ON public.messages;
CREATE TRIGGER trg_touch_conversation AFTER INSERT ON public.messages
FOR EACH ROW EXECUTE FUNCTION public.touch_conversation_after_message();

CREATE OR REPLACE FUNCTION public.enforce_wallet_nonnegative()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.balance_cents < 0 OR NEW.pending_cents < 0 THEN
    RAISE EXCEPTION 'Wallet % cannot be negative', NEW.id;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_wallet_nonnegative ON public.wallets;
CREATE TRIGGER trg_wallet_nonnegative BEFORE INSERT OR UPDATE ON public.wallets
FOR EACH ROW EXECUTE FUNCTION public.enforce_wallet_nonnegative();

CREATE OR REPLACE FUNCTION public.apply_commission_rule(
  p_chef_id uuid,
  p_modality_id text,
  p_category_id uuid,
  p_date date DEFAULT current_date
) RETURNS numeric LANGUAGE sql STABLE AS $$
  SELECT COALESCE(
    (SELECT commission_percent FROM public.commission_rules
      WHERE scope = 'chef' AND scope_id = p_chef_id::text AND active
        AND effective_from <= p_date AND (effective_to IS NULL OR effective_to >= p_date)
      ORDER BY priority DESC LIMIT 1),
    (SELECT commission_percent FROM public.commission_rules
      WHERE scope = 'modality' AND scope_id = p_modality_id AND active
        AND effective_from <= p_date AND (effective_to IS NULL OR effective_to >= p_date)
      ORDER BY priority DESC LIMIT 1),
    (SELECT commission_percent FROM public.commission_rules
      WHERE scope = 'category' AND scope_id = p_category_id::text AND active
        AND effective_from <= p_date AND (effective_to IS NULL OR effective_to >= p_date)
      ORDER BY priority DESC LIMIT 1),
    (SELECT commission_percent FROM public.commission_rules
      WHERE scope = 'platform' AND active
        AND effective_from <= p_date AND (effective_to IS NULL OR effective_to >= p_date)
      ORDER BY priority DESC LIMIT 1),
    10
  );
$$;

CREATE OR REPLACE FUNCTION public.wallet_balance_from_ledger(p_wallet_id uuid)
RETURNS bigint LANGUAGE sql STABLE AS $$
  SELECT COALESCE(sum(
    CASE WHEN l.direction = 'credit' THEN l.amount_cents ELSE -l.amount_cents END
  ), 0)::bigint
  FROM public.wallets w
  JOIN public.ledger_entries l
    ON l.account_type = w.owner_type AND l.account_id = w.owner_id
  WHERE w.id = p_wallet_id;
$$;

CREATE OR REPLACE FUNCTION public.purge_expired_live_positions(p_now timestamptz DEFAULT now())
RETURNS bigint LANGUAGE plpgsql AS $$
DECLARE
  deleted bigint;
BEGIN
  DELETE FROM public.live_positions WHERE expires_at < p_now;
  GET DIAGNOSTICS deleted = ROW_COUNT;
  UPDATE public.live_sessions
  SET origin_lat = NULL, origin_lng = NULL, destination_lat = NULL, destination_lng = NULL,
      route_waypoints = '[]'::jsonb, status = 'encerrada', updated_at = now()
  WHERE retention_expires_at < p_now AND status <> 'encerrada';
  RETURN deleted;
END $$;

CREATE OR REPLACE FUNCTION public.anonymize_profile(p_profile uuid)
RETURNS void LANGUAGE plpgsql AS $$
BEGIN
  UPDATE public.profiles
  SET name = 'Usuário Anonimizado (LGPD)',
      email = ('anonimizado+' || p_profile::text || '@duchef.invalid')::citext,
      phone = NULL,
      neighborhood = NULL,
      anonymized_at = now(),
      updated_at = now()
  WHERE id = p_profile;
  UPDATE public.addresses SET street = 'Endereço removido', number = NULL, complement = NULL,
    instructions = NULL, archived_at = now()
  WHERE profile_id = p_profile;
END $$;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0012', 'booking window/financial triggers, append-only ledger, review eligibility, wallets, commission precedence and retention functions')
ON CONFLICT (version) DO NOTHING;

-- DuChef V4 — integrity tests (read-only; raise on failure)
-- Run after schema + optional DEMO_SEED. Safe to run in a transaction.

BEGIN;
SET LOCAL statement_timeout = '60s';

DO $$
DECLARE
  failures integer := 0;
  detail text;
BEGIN
  SELECT count(*) INTO failures FROM public.bookings b
  LEFT JOIN public.chefs c ON c.id = b.chef_id
  WHERE c.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'bookings com chef inexistente: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.booking_items bi
  LEFT JOIN public.bookings b ON b.id = bi.booking_id
  WHERE b.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'booking_items órfãos: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.proposals p
  LEFT JOIN public.chefs c ON c.id = p.chef_id
  WHERE c.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'proposals com chef inexistente: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.cart_order_items ci
  LEFT JOIN public.cart_orders co ON co.id = ci.order_id
  WHERE co.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'cart_order_items órfãos: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.delivery_assignments da
  LEFT JOIN public.couriers c ON c.id = da.courier_id
  WHERE c.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'delivery_assignments com entregador inexistente: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.reviews r
  LEFT JOIN public.bookings b ON b.id = r.booking_id
  WHERE b.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'reviews sem booking válido: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.ledger_entries l
  LEFT JOIN public.payments p ON p.id = l.payment_id
  WHERE l.payment_id IS NOT NULL AND p.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'ledger com pagamento inexistente: %', failures; END IF;

  SELECT count(*) INTO failures FROM (
    SELECT code FROM public.bookings GROUP BY code HAVING count(*) > 1
  ) duplicated;
  IF failures > 0 THEN RAISE EXCEPTION 'códigos de booking duplicados: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.bookings b
  WHERE b.total_cents < 0 OR b.chef_net_cents < 0 OR b.commission_cents < 0;
  IF failures > 0 THEN RAISE EXCEPTION 'valores negativos em bookings: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.live_positions lp
  WHERE lp.latitude NOT BETWEEN -90 AND 90 OR lp.longitude NOT BETWEEN -180 AND 180;
  IF failures > 0 THEN RAISE EXCEPTION 'coordenadas Live inválidas: %', failures; END IF;

  SELECT count(*) INTO failures FROM public.inventory_items i
  LEFT JOIN public.chefs c ON c.id = i.chef_id
  WHERE c.id IS NULL;
  IF failures > 0 THEN RAISE EXCEPTION 'inventory_items sem chef: %', failures; END IF;

  RAISE NOTICE 'INTEGRITY_TESTS: OK';
END $$;

ROLLBACK;

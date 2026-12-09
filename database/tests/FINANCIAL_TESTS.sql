-- DuChef V4 — financial invariants (run after schema + optional DEMO_SEED)
-- Read-only; any violation raises and rolls back.

BEGIN;
SET LOCAL statement_timeout = '60s';

DO $$
DECLARE
  bad integer;
  expected bigint;
BEGIN
  SELECT count(*) INTO bad FROM public.bookings b
  WHERE b.commission_cents + b.chef_net_cents <>
    (b.subtotal_cents + b.ingredients_cents + b.travel_fee_cents + b.delivery_fee_cents
      + b.addons_cents + b.extra_expenses_cents);
  IF bad > 0 THEN RAISE EXCEPTION '% bookings violam comissão + líquido = bruto', bad; END IF;

  SELECT count(*) INTO bad FROM public.bookings b
  WHERE b.total_cents <>
    (b.subtotal_cents + b.ingredients_cents + b.travel_fee_cents + b.delivery_fee_cents
      + b.addons_cents + b.extra_expenses_cents)
    + b.platform_fee_cents - b.discount_cents;
  IF bad > 0 THEN RAISE EXCEPTION '% bookings violam total = bruto + taxa - desconto', bad; END IF;

  SELECT count(*) INTO bad FROM public.bookings b
  WHERE b.status IN ('preparo','embalando','saiu_entrega','entregue','a_caminho','chegou','em_andamento','concluido')
    AND b.payment_status <> 'simulado_pago';
  IF bad > 0 THEN RAISE EXCEPTION '% bookings em execução sem pagamento simulado', bad; END IF;

  SELECT count(*) INTO bad FROM public.payouts p
  WHERE p.commission_cents + p.net_cents <> p.gross_cents;
  IF bad > 0 THEN RAISE EXCEPTION '% payouts violam comissão + líquido = bruto', bad; END IF;

  SELECT count(*) INTO bad FROM public.payouts p
  JOIN public.bookings b ON b.id = p.booking_id
  WHERE p.net_cents <> b.chef_net_cents AND b.status <> 'cancelado';
  IF bad > 0 THEN RAISE EXCEPTION '% payouts divergem do líquido da reserva', bad; END IF;

  SELECT count(*) INTO bad FROM public.wallets w
  WHERE w.balance_cents < 0 OR w.pending_cents < 0;
  IF bad > 0 THEN RAISE EXCEPTION '% carteiras negativas', bad; END IF;

  -- Integer-only money: confirm no floating columns in monetary names.
  SELECT count(*) INTO bad
  FROM information_schema.columns
  WHERE table_schema = 'public'
    AND (column_name LIKE '%_cents' OR column_name IN ('amount','value'))
    AND data_type IN ('real','double precision','numeric')
    AND table_name NOT IN ('coupons','commission_rules','plans');
  IF bad > 0 THEN RAISE EXCEPTION '% colunas monetárias usam ponto flutuante', bad; END IF;

  RAISE NOTICE 'FINANCIAL_TESTS: OK';
END $$;

ROLLBACK;

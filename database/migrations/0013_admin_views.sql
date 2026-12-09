-- DuChef V4 — 0013 administrative and reporting views
-- security_invoker keeps RLS of the querying role active (PostgreSQL 15+/Supabase).

CREATE OR REPLACE VIEW public.v_admin_gmv
WITH (security_invoker = true) AS
SELECT
  date_trunc('month', b.service_date)::date AS month,
  c.city,
  COALESCE(b.modality_id, 'desconhecida') AS modality,
  count(*) FILTER (WHERE b.status <> 'cancelado') AS bookings,
  COALESCE(sum(b.total_cents) FILTER (WHERE b.status <> 'cancelado'), 0)::bigint AS gmv_cents,
  COALESCE(sum(b.commission_cents + b.platform_fee_cents - b.discount_cents)
    FILTER (WHERE b.status <> 'cancelado'), 0)::bigint AS platform_revenue_cents,
  COALESCE(sum(b.chef_net_cents) FILTER (WHERE b.status <> 'cancelado'), 0)::bigint AS chef_net_cents,
  COALESCE(round(avg(b.total_cents) FILTER (WHERE b.status <> 'cancelado')), 0)::bigint AS avg_ticket_cents,
  count(*) FILTER (WHERE b.status = 'cancelado') AS cancellations
FROM public.bookings b
JOIN public.chefs c ON c.id = b.chef_id
GROUP BY 1, 2, 3;

CREATE OR REPLACE VIEW public.v_admin_pending_payouts
WITH (security_invoker = true) AS
SELECT
  p.id, p.chef_id, c.display_name AS chef_name, p.booking_code,
  p.gross_cents, p.commission_cents, p.net_cents, p.status, p.created_at
FROM public.payouts p
JOIN public.chefs c ON c.id = p.chef_id
WHERE p.status IN ('pendente','processando');

CREATE OR REPLACE VIEW public.v_admin_chef_performance
WITH (security_invoker = true) AS
SELECT
  c.id AS chef_id, c.display_name, c.city, c.approval_status,
  COALESCE(b.bookings, 0) AS bookings,
  COALESCE(b.net_cents, 0)::bigint AS net_cents,
  COALESCE(r.avg_rating, 0) AS avg_rating,
  COALESCE(r.visible_reviews, 0) AS visible_reviews,
  COALESCE(t.open_tickets, 0) AS open_tickets
FROM public.chefs c
LEFT JOIN LATERAL (
  SELECT count(*) AS bookings, sum(b.chef_net_cents) AS net_cents
  FROM public.bookings b
  WHERE b.chef_id = c.id AND b.status <> 'cancelado'
) b ON true
LEFT JOIN LATERAL (
  SELECT round(avg(r.rating)::numeric, 2) AS avg_rating, count(*) AS visible_reviews
  FROM public.reviews r
  WHERE r.chef_id = c.id AND r.status = 'visivel'
) r ON true
LEFT JOIN LATERAL (
  SELECT count(*) AS open_tickets
  FROM public.support_tickets t
  JOIN public.bookings b ON b.id = t.booking_id
  WHERE b.chef_id = c.id AND t.status IN ('aberto','respondido')
) t ON true;

CREATE OR REPLACE VIEW public.v_admin_support_queue
WITH (security_invoker = true) AS
SELECT
  t.id, t.subject, t.requester_name, t.requester_role, t.priority, t.status,
  t.created_at, t.due_at,
  (SELECT count(*) FROM public.ticket_messages m WHERE m.ticket_id = t.id) AS messages,
  (SELECT max(m.created_at) FROM public.ticket_messages m WHERE m.ticket_id = t.id) AS last_message_at,
  CASE
    WHEN t.due_at IS NOT NULL AND t.due_at < now() AND t.status <> 'fechado' THEN true
    ELSE false
  END AS overdue
FROM public.support_tickets t;

CREATE OR REPLACE VIEW public.v_admin_inventory_risk
WITH (security_invoker = true) AS
SELECT
  i.id, i.chef_id, c.display_name AS chef_name, i.name, i.category, i.unit,
  i.quantity, i.min_quantity, i.unit_cost_cents,
  (i.quantity <= i.min_quantity) AS below_minimum,
  min(l.expires_at) AS nearest_expiry,
  (min(l.expires_at) IS NOT NULL AND min(l.expires_at) <= current_date + 7) AS expires_soon
FROM public.inventory_items i
JOIN public.chefs c ON c.id = i.chef_id
LEFT JOIN public.inventory_lots l ON l.item_id = i.id AND l.quantity > 0
GROUP BY i.id, i.chef_id, c.display_name, i.name, i.category, i.unit,
         i.quantity, i.min_quantity, i.unit_cost_cents;

CREATE OR REPLACE VIEW public.v_admin_company_limits
WITH (security_invoker = true) AS
SELECT
  cc.id, cc.company_id, co.name AS company_name, cc.label,
  cc.monthly_limit_cents, cc.used_cents,
  (cc.monthly_limit_cents - cc.used_cents) AS remaining_cents,
  round((cc.used_cents::numeric / NULLIF(cc.monthly_limit_cents,0)) * 100, 1) AS used_percent
FROM public.cost_centers cc
JOIN public.companies co ON co.id = cc.company_id;

CREATE OR REPLACE VIEW public.v_admin_reviews_moderation
WITH (security_invoker = true) AS
SELECT
  r.id, r.chef_id, c.display_name AS chef_name, r.author_name, r.rating,
  r.comment, r.status, r.created_at,
  count(rr.id) FILTER (WHERE rr.status = 'aberto') AS open_reports
FROM public.reviews r
JOIN public.chefs c ON c.id = r.chef_id
LEFT JOIN public.review_reports rr ON rr.review_id = r.id
GROUP BY r.id, r.chef_id, c.display_name, r.author_name, r.rating, r.comment, r.status, r.created_at;

CREATE OR REPLACE VIEW public.v_admin_live_sessions
WITH (security_invoker = true) AS
SELECT
  s.id, s.booking_id, b.code AS booking_code, s.modality, s.mode, s.status,
  s.destination_label, s.eta_minutes, s.distance_km, s.retention_expires_at,
  s.created_at, s.ended_at, s.end_reason
FROM public.live_sessions s
JOIN public.bookings b ON b.id = s.booking_id;

CREATE OR REPLACE VIEW public.v_admin_financial_reconciliation
WITH (security_invoker = true) AS
SELECT
  b.id AS booking_id, b.code, b.status,
  (b.subtotal_cents + b.ingredients_cents + b.travel_fee_cents + b.delivery_fee_cents
    + b.addons_cents + b.extra_expenses_cents) AS gross_cents,
  b.commission_cents, b.chef_net_cents,
  COALESCE(p.net_cents, 0)::bigint AS payout_net_cents,
  COALESCE(round(avg(le.amount_cents) FILTER (WHERE le.entry_type = 'sale')), 0)::bigint AS ledger_sale_reference,
  (b.commission_cents + b.chef_net_cents) =
    (b.subtotal_cents + b.ingredients_cents + b.travel_fee_cents + b.delivery_fee_cents
      + b.addons_cents + b.extra_expenses_cents) AS financial_ok,
  (p.id IS NULL OR p.net_cents = b.chef_net_cents) AS payout_ok
FROM public.bookings b
LEFT JOIN public.payouts p ON p.booking_id = b.id
LEFT JOIN public.payments pay ON pay.booking_id = b.id
LEFT JOIN public.ledger_entries le ON le.payment_id = pay.id
GROUP BY b.id, b.code, b.status, b.subtotal_cents, b.ingredients_cents, b.travel_fee_cents,
         b.delivery_fee_cents, b.addons_cents, b.extra_expenses_cents, b.commission_cents,
         b.chef_net_cents, p.id, p.net_cents;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0013', 'admin GMV, payouts, chef performance, support, inventory, company limits, reviews, live and reconciliation views')
ON CONFLICT (version) DO NOTHING;

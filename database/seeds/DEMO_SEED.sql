-- DuChef V4 — OPTIONAL demo seed (never load automatically in production)
-- All names, addresses and documents are synthetic. Requires REFERENCE_DATA.sql first.

BEGIN;

INSERT INTO public.profiles (id, name, email, phone, role, city, neighborhood, demo)
VALUES ('11111111-1111-4111-8111-111111111111', 'Camila Duarte', 'camila.duarte@exemplo.com.br', '(11) 90000-0000', 'client', 'São Paulo', 'Jardins', true)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.chefs (
  id, profile_id, display_name, specialty, bio, city, neighborhood, approval_status,
  rating, review_count, years_experience, completed_events, starting_price_cents, max_guests,
  verified_dietary_tags, demo
) VALUES (
  '22222222-2222-4222-8222-222222222222', NULL, 'Chef Demo Lorenzo', 'Cozinha Italiana',
  'Perfil demonstrativo sintético.', 'São Paulo', 'Jardins', 'approved',
  5, 0, 10, 100, 12500, 18, ARRAY['Sem Lactose'], true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.menus (id, chef_id, title, subtitle, price_per_guest_cents, min_guests, duration_hours, dietary_tags, courses)
VALUES ('33333333-3333-4333-8333-333333333333', '22222222-2222-4222-8222-222222222222',
  'Noite na Toscana', 'Menu demonstrativo em 3 tempos', 12500, 2, 4,
  ARRAY['Personalização sob consulta'], ARRAY['Burrata', 'Tagliolini', 'Tiramisù'])
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.bookings (
  id, code, client_profile_id, client_name, chef_id, menu_id, modality_id, flow_kind,
  status, payment_status, service_date, start_time, end_time, duration_hours,
  prep_minutes, travel_minutes, guests, address_snapshot, dietary_notes, allergies,
  ingredient_provider, subtotal_cents, ingredients_cents, travel_fee_cents,
  delivery_fee_cents, addons_cents, extra_expenses_cents, tip_cents,
  platform_fee_cents, commission_cents, discount_cents, total_cents, chef_net_cents,
  payment_method, demo
) VALUES (
  '44444444-4444-4444-8444-444444444444', 'DC-DEMO-0001',
  '11111111-1111-4111-8111-111111111111', 'Camila Duarte',
  '22222222-2222-4222-8222-222222222222', '33333333-3333-4333-8333-333333333333',
  'chef_em_casa', 'presencial', 'concluido', 'simulado_pago',
  current_date - 10, '19:00', '23:00', 4, 60, 30, 4,
  'Alameda Demo, 100 · Jardins, São Paulo', 'Sem restrições.', ARRAY[]::text[],
  'chef', 50000, 14400, 2500, 0, 0, 0, 0,
  3345, 6690, 0, 70245, 60210, 'pix_simulado', true
) ON CONFLICT (id) DO NOTHING;

INSERT INTO public.reviews (id, booking_id, chef_id, client_profile, author_name, author_city, rating, comment, status)
VALUES ('55555555-5555-4555-8555-555555555555',
  '44444444-4444-4444-8444-444444444444',
  '22222222-2222-4222-8222-222222222222',
  '11111111-1111-4111-8111-111111111111', 'Camila Duarte', 'São Paulo', 5,
  'Avaliação demonstrativa de um atendimento concluído.', 'visivel')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.coupons (id, code, description, discount_type, value, min_order_cents, active, created_by)
VALUES ('66666666-6666-4666-8666-666666666666', 'DUCHEF15', 'Cupom demonstrativo 15%', 'percent', 15, 40000, true,
  '11111111-1111-4111-8111-111111111111')
ON CONFLICT (id) DO NOTHING;

COMMIT;

-- DuChef V4 — reference data (safe to load in any environment)
-- No personal data, no real documents, no credentials.

BEGIN;

INSERT INTO public.service_modalities (id, label, flow_kind, supports_recurrence, supports_delivery, supports_pickup, base_delivery_fee_cents, default_radius_km)
VALUES
  ('chef_em_casa', 'Chef particular em casa', 'presencial', false, false, false, 0, 18),
  ('churrasqueiro', 'Churrasqueiro', 'presencial', false, false, false, 0, 25),
  ('cozinheiro_residencial', 'Cozinheiro residencial', 'presencial', true, false, false, 0, 15),
  ('festas_eventos', 'Chef para festas e eventos', 'presencial', false, false, false, 0, 30),
  ('jantar_romantico', 'Jantar romântico', 'presencial', false, false, false, 0, 15),
  ('buffet', 'Buffet completo', 'presencial', false, false, false, 0, 30),
  ('confeitaria', 'Confeitaria', 'presencial', false, true, true, 1800, 15),
  ('refeicoes_personalizadas', 'Refeições personalizadas', 'presencial', true, true, true, 1800, 12),
  ('marmitas', 'Marmitas', 'entrega', true, true, true, 2400, 10),
  ('entregas_gastronomicas', 'Entregas gastronômicas', 'entrega', false, true, true, 1800, 12),
  ('experiencias_culinarias', 'Experiências culinárias', 'presencial', false, false, false, 0, 25),
  ('aulas_gastronomia', 'Aulas de gastronomia', 'presencial', false, false, false, 0, 15),
  ('contratacao_recorrente', 'Contratação recorrente', 'presencial', true, false, false, 0, 18)
ON CONFLICT (id) DO UPDATE SET label = EXCLUDED.label, flow_kind = EXCLUDED.flow_kind;

INSERT INTO public.categories (id, slug, name, short_name, description, icon, home_primary, active, sort_order)
VALUES
  ('e55905dd-ba86-4823-8000-000000000000', 'chef-em-casa', 'Chef em casa', 'Chef em casa', 'Chef particular preparando na sua cozinha.', 'restaurant-outline', true, true, 1),
  ('f50e4a1a-7825-46fc-8000-000000000000', 'churrasqueiro', 'Churrasqueiro', 'Churrasqueiro', 'Parrilla, fogo de chão e cortes.', 'flame-outline', true, true, 2),
  ('8a4f4a92-3345-4ba4-8000-000000000000', 'festas-e-eventos', 'Festas e eventos', 'Eventos', 'Aniversários, recepções e corporativos.', 'people-outline', true, true, 3),
  ('69a86774-4f47-4112-8000-000000000000', 'jantar-romantico', 'Jantar romântico', 'Romântico', 'Menus a dois com serviço discreto.', 'heart-outline', true, true, 4),
  ('ea421ae6-f92a-4bc4-8000-000000000000', 'refeicoes-da-semana', 'Refeições da semana', 'Da semana', 'Marmitas e cozinha residencial.', 'calendar-outline', true, true, 5),
  ('f0e032ee-9335-4a74-8000-000000000000', 'confeitaria', 'Confeitaria', 'Confeitaria', 'Bolos, sobremesas e pâtisserie.', 'ice-cream-outline', true, true, 6),
  ('479d1876-e0c7-4168-8000-000000000000', 'outros-servicos', 'Outros serviços', 'Outros', 'Aulas, degustações e consultorias.', 'apps-outline', true, true, 7),
  ('584a9571-ccb5-4a33-8000-000000000000', 'gastronomia-italiana', 'Cozinha Italiana', 'Italiana', 'Massas, risotos e forno.', 'restaurant-outline', false, true, 8),
  ('c238886b-5d26-4f01-8000-000000000000', 'gastronomia-japonesa', 'Cozinha Japonesa', 'Japonesa', 'Sushi, sashimi e omakase.', 'fish-outline', false, true, 9),
  ('1e73fa74-2074-4e9a-8000-000000000000', 'gastronomia-brasileira', 'Cozinha Brasileira', 'Brasileira', 'Sabores regionais contemporâneos.', 'restaurant-outline', false, true, 10),
  ('9c834e71-9293-4333-8000-000000000000', 'gastronomia-francesa', 'Cozinha Francesa', 'Francesa', 'Técnica clássica e menu empratado.', 'wine-outline', false, true, 11),
  ('12b136f9-8823-434b-8000-000000000000', 'alimentacao-saudavel', 'Alimentação Saudável', 'Saudável', 'Menus equilibrados e funcionais.', 'leaf-outline', false, true, 12),
  ('0a102210-70d7-4c0e-8000-000000000000', 'plant-based', 'Plant-Based', 'Vegano', 'Cozinha vegetal criativa.', 'leaf-outline', false, true, 13),
  ('a862fe85-0891-4cd7-8000-000000000000', 'frutos-do-mar', 'Frutos do Mar', 'Frutos do mar', 'Peixes, crustáceos e ostras.', 'water-outline', false, true, 14),
  ('de9e7c56-2bde-4980-8000-000000000000', 'cozinha-afetiva', 'Cozinha Residencial', 'Residencial', 'Comida de família e afeto.', 'home-outline', false, true, 15)
ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name, active = EXCLUDED.active;

INSERT INTO public.allergens (name, description) VALUES
  ('Glúten', 'Trigo, centeio, cevada e aveia'),
  ('Lactose', 'Leite e derivados'),
  ('Ovos', 'Ovos e derivados'),
  ('Peixes', 'Peixes e derivados'),
  ('Crustáceos', 'Camarão, lagosta e caranguejo'),
  ('Moluscos', 'Ostras, mexilhões e lulas'),
  ('Amendoim', 'Amendoim e derivados'),
  ('Castanhas', 'Castanhas, nozes e amêndoas'),
  ('Soja', 'Soja e derivados'),
  ('Gergelim', 'Gergelim e derivados'),
  ('Mostarda', 'Mostarda e derivados'),
  ('Aipo', 'Aipo e derivados'),
  ('Sulfitos', 'Conservantes à base de enxofre'),
  ('Vegetariano', 'Restrição declarada, não alergênico oficial')
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.plans (id, name, audience, monthly_price_cents, commission_percent, features) VALUES
  ('plan-free', 'DuChef Free', 'pro', 0, 12, ARRAY['Perfil demonstrativo', 'Agenda local', 'Propostas demo']),
  ('plan-pro', 'DuChef Pro', 'pro', 4900, 9, ARRAY['Menor comissão', 'CRM demo', 'Relatórios locais']),
  ('plan-elite', 'DuChef Elite', 'pro', 9900, 7, ARRAY['Prioridade em ofertas', 'Equipes demo', 'Suporte estendido']),
  ('club-essencial', 'Clube Essencial', 'client', 1990, 0, ARRAY['5% OFF demo', 'Prioridade em ofertas']),
  ('club-premium', 'Clube Premium', 'client', 3990, 0, ARRAY['10% OFF demo', 'Chef fixo com desconto']),
  ('club-familia', 'Clube Família', 'client', 5990, 0, ARRAY['12% OFF refeições semanais', 'Planejamento familiar'])
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, monthly_price_cents = EXCLUDED.monthly_price_cents;

INSERT INTO public.commission_rules (scope, scope_id, commission_percent, service_fee_percent, priority, active, effective_from)
SELECT 'platform', NULL, 10, 5, 0, true, current_date
WHERE NOT EXISTS (
  SELECT 1 FROM public.commission_rules WHERE scope = 'platform' AND active
);
COMMIT;

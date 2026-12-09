-- DuChef V4 — INSTALL for Supabase SQL Editor (generated; plain SQL)
-- Includes schema, Supabase RLS, hardening and reference data. Demo seed excluded.

-- DuChef V4 — FULL SCHEMA (generated from migrations; do not edit)
-- Target: PostgreSQL 15+ / Supabase. No demo seed included.

-- ===== migrations/0001_extensions_and_types.sql =====
-- DuChef V4 — 0001 extensions, schemas, migration ledger and enum types
-- Target: PostgreSQL 14+ / Supabase Postgres
-- This file contains no data and no external service calls.

CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS btree_gist;
CREATE EXTENSION IF NOT EXISTS citext;

CREATE TABLE IF NOT EXISTS public.schema_migrations (
  version       text PRIMARY KEY,
  description   text NOT NULL,
  applied_at    timestamptz NOT NULL DEFAULT now(),
  applied_by    text NOT NULL DEFAULT current_user
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
    CREATE TYPE public.user_role AS ENUM ('client', 'pro', 'admin', 'courier');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'admin_role') THEN
    CREATE TYPE public.admin_role AS ENUM (
      'super_admin', 'operacoes', 'financeiro', 'atendimento', 'marketing',
      'verificacao', 'seguranca', 'auditoria', 'suporte_seguranca'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
    CREATE TYPE public.approval_status AS ENUM ('pending', 'approved', 'suspended', 'rejected');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_flow_kind') THEN
    CREATE TYPE public.booking_flow_kind AS ENUM ('presencial', 'entrega');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
    CREATE TYPE public.booking_status AS ENUM (
      'solicitado', 'proposta_recebida', 'aceito', 'pago_simulado', 'preparo',
      'embalando', 'saiu_entrega', 'entregue', 'a_caminho', 'chegou',
      'em_andamento', 'concluido', 'cancelado', 'reembolsado'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payment_status') THEN
    CREATE TYPE public.payment_status AS ENUM ('pendente', 'simulado_pago', 'reembolsado_demo', 'falhou');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'proposal_status') THEN
    CREATE TYPE public.proposal_status AS ENUM ('solicitado', 'enviada', 'aceita', 'recusada', 'expirada');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'event_status') THEN
    CREATE TYPE public.event_status AS ENUM ('planejado', 'confirmado', 'concluido', 'cancelado');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'courier_status') THEN
    CREATE TYPE public.courier_status AS ENUM ('disponivel', 'em_entrega', 'offline', 'suspenso');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'delivery_status') THEN
    CREATE TYPE public.delivery_status AS ENUM (
      'pendente', 'aceita', 'recusada', 'retirada', 'em_rota', 'entregue', 'falha', 'cancelada'
    );
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ticket_status') THEN
    CREATE TYPE public.ticket_status AS ENUM ('aberto', 'respondido', 'fechado', 'reaberto');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'ticket_priority') THEN
    CREATE TYPE public.ticket_priority AS ENUM ('baixa', 'media', 'alta', 'critica');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'review_status') THEN
    CREATE TYPE public.review_status AS ENUM ('pendente', 'visivel', 'oculta', 'removida');
  END IF;
END $$;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0001', 'extensions, schema_migrations and enum types')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0002_identity_and_access.sql =====
-- DuChef V4 — 0002 identity, profiles, admin roles and permission matrix

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END $$;

CREATE TABLE IF NOT EXISTS public.profiles (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id   uuid UNIQUE, -- Supabase: references auth.users(id); generic PostgreSQL: managed by app/auth service
  name           text NOT NULL CHECK (length(trim(name)) >= 2),
  email          citext NOT NULL,
  phone          text,
  role           public.user_role NOT NULL DEFAULT 'client',
  city           text,
  neighborhood   text,
  avatar_url     text,
  demo           boolean NOT NULL DEFAULT true,
  anonymized_at  timestamptz,
  deleted_at     timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS profiles_email_unique ON public.profiles (lower(email::text));
CREATE INDEX IF NOT EXISTS profiles_city_idx ON public.profiles (city);

CREATE TABLE IF NOT EXISTS public.admin_users (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE RESTRICT,
  admin_role    public.admin_role NOT NULL,
  active        boolean NOT NULL DEFAULT true,
  granted_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (profile_id, admin_role)
);

CREATE TABLE IF NOT EXISTS public.admin_permissions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_role  public.admin_role NOT NULL,
  resource    text NOT NULL,
  action      text NOT NULL CHECK (action IN ('read','create','update','delete','approve','export')),
  allowed     boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (admin_role, resource, action)
);

CREATE TABLE IF NOT EXISTS public.admin_audit_logs (
  id            bigserial PRIMARY KEY,
  actor_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role    public.admin_role,
  action        text NOT NULL,
  entity_type   text NOT NULL,
  entity_id     text NOT NULL,
  summary       text NOT NULL,
  metadata      jsonb NOT NULL DEFAULT '{}'::jsonb,
  ip_hash       text,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_audit_logs_created_idx ON public.admin_audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_logs_entity_idx ON public.admin_audit_logs (entity_type, entity_id);

CREATE TABLE IF NOT EXISTS public.admin_actions (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  timestamp   timestamptz NOT NULL DEFAULT now(),
  actor_role  text NOT NULL,
  action      text NOT NULL,
  entity      text NOT NULL,
  entity_id   text NOT NULL,
  summary     text NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_actions_timestamp_idx ON public.admin_actions (timestamp DESC);

CREATE TABLE IF NOT EXISTS public.notification_preferences (
  profile_id      uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
  bookings        boolean NOT NULL DEFAULT true,
  proposals       boolean NOT NULL DEFAULT true,
  payments        boolean NOT NULL DEFAULT true,
  live_tracking   boolean NOT NULL DEFAULT true,
  delays          boolean NOT NULL DEFAULT true,
  support         boolean NOT NULL DEFAULT true,
  marketing       boolean NOT NULL DEFAULT false,
  updated_at      timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0002', 'profiles, admin roles, permissions, audit and notification preferences')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0003_marketplace_catalog.sql =====
-- DuChef V4 — 0003 marketplace catalog and chef profiles

CREATE TABLE IF NOT EXISTS public.categories (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug         text NOT NULL UNIQUE,
  name         text NOT NULL,
  short_name   text NOT NULL,
  description  text,
  icon         text,
  image_url    text,
  home_primary boolean NOT NULL DEFAULT false,
  active       boolean NOT NULL DEFAULT true,
  sort_order   integer NOT NULL DEFAULT 0,
  archived_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS categories_active_idx ON public.categories (active, home_primary, sort_order);

CREATE TABLE IF NOT EXISTS public.chefs (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id                  uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  display_name                text NOT NULL,
  specialty                   text NOT NULL,
  bio                         text,
  avatar_url                  text,
  cover_url                   text,
  city                        text NOT NULL,
  neighborhood                text,
  distance_km                 numeric(6,2) NOT NULL DEFAULT 0 CHECK (distance_km >= 0),
  map_x                       numeric(5,2),
  map_y                       numeric(5,2),
  demo_curated                boolean NOT NULL DEFAULT true,
  approval_status             public.approval_status NOT NULL DEFAULT 'pending',
  rating                      numeric(3,2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
  review_count                integer NOT NULL DEFAULT 0 CHECK (review_count >= 0),
  years_experience            integer NOT NULL DEFAULT 0 CHECK (years_experience >= 0),
  completed_events            integer NOT NULL DEFAULT 0 CHECK (completed_events >= 0),
  response_time               text,
  available_today             boolean NOT NULL DEFAULT false,
  recommended                 boolean NOT NULL DEFAULT false,
  starting_price_cents        bigint NOT NULL CHECK (starting_price_cents >= 0),
  max_guests                  integer NOT NULL DEFAULT 12 CHECK (max_guests >= 1),
  service_area_km             numeric(6,2) NOT NULL DEFAULT 10 CHECK (service_area_km >= 0),
  verified_dietary_tags       text[] NOT NULL DEFAULT '{}',
  ingredient_policy           text,
  languages                   text[] NOT NULL DEFAULT '{Português}',
  credentials                 text[] NOT NULL DEFAULT '{}',
  commission_override_percent numeric(5,2) CHECK (commission_override_percent BETWEEN 0 AND 50),
  plan_id                     text,
  demo                        boolean NOT NULL DEFAULT true,
  archived_at                 timestamptz,
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chefs_city_idx ON public.chefs (city, approval_status);
CREATE INDEX IF NOT EXISTS chefs_status_idx ON public.chefs (approval_status);
CREATE INDEX IF NOT EXISTS chefs_demo_idx ON public.chefs (demo);

CREATE TABLE IF NOT EXISTS public.chef_categories (
  chef_id     uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  PRIMARY KEY (chef_id, category_id)
);

CREATE TABLE IF NOT EXISTS public.menus (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id               uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  title                 text NOT NULL,
  subtitle              text,
  price_per_guest_cents bigint NOT NULL CHECK (price_per_guest_cents >= 0),
  min_guests            integer NOT NULL DEFAULT 2 CHECK (min_guests >= 1),
  duration_hours        numeric(4,1) NOT NULL DEFAULT 4 CHECK (duration_hours > 0),
  dietary_tags          text[] NOT NULL DEFAULT '{}',
  courses               text[] NOT NULL DEFAULT '{}',
  ingredients_summary   text[] NOT NULL DEFAULT '{}',
  cross_contamination_risks text[] NOT NULL DEFAULT '{}',
  storage_instructions  text,
  active                boolean NOT NULL DEFAULT true,
  archived_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS menus_chef_idx ON public.menus (chef_id, active);

CREATE TABLE IF NOT EXISTS public.dishes (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id          uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  category_id      uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  menu_id          uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  name             text NOT NULL,
  description      text,
  image_url        text,
  course           text,
  price_cents      bigint NOT NULL CHECK (price_cents >= 0),
  prep_minutes     integer NOT NULL DEFAULT 20 CHECK (prep_minutes >= 0),
  dietary_tags     text[] NOT NULL DEFAULT '{}',
  active           boolean NOT NULL DEFAULT true,
  archived_at      timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS dishes_chef_idx ON public.dishes (chef_id, active);
CREATE INDEX IF NOT EXISTS dishes_menu_idx ON public.dishes (menu_id);

CREATE TABLE IF NOT EXISTS public.ingredients (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        citext NOT NULL UNIQUE,
  category    text,
  unit        text NOT NULL DEFAULT 'g',
  demo        boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.allergens (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name        citext NOT NULL UNIQUE,
  description text
);

CREATE TABLE IF NOT EXISTS public.dish_ingredients (
  dish_id       uuid NOT NULL REFERENCES public.dishes(id) ON DELETE CASCADE,
  ingredient_id uuid NOT NULL REFERENCES public.ingredients(id) ON DELETE RESTRICT,
  quantity      text,
  unit          text,
  note          text,
  PRIMARY KEY (dish_id, ingredient_id)
);

CREATE TABLE IF NOT EXISTS public.dish_allergens (
  dish_id     uuid NOT NULL REFERENCES public.dishes(id) ON DELETE CASCADE,
  allergen_id uuid NOT NULL REFERENCES public.allergens(id) ON DELETE RESTRICT,
  PRIMARY KEY (dish_id, allergen_id)
);

CREATE TABLE IF NOT EXISTS public.experiences (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id               uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  category_id           uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  title                 text NOT NULL,
  subtitle              text,
  description           text,
  image_url             text,
  price_per_guest_cents bigint NOT NULL CHECK (price_per_guest_cents >= 0),
  min_guests            integer NOT NULL DEFAULT 2 CHECK (min_guests >= 1),
  max_guests            integer NOT NULL CHECK (max_guests >= min_guests),
  duration_hours        numeric(4,1),
  rating                numeric(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  location_label        text,
  included              text[] NOT NULL DEFAULT '{}',
  active                boolean NOT NULL DEFAULT true,
  archived_at           timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS experiences_chef_idx ON public.experiences (chef_id, active);

CREATE TABLE IF NOT EXISTS public.service_modalities (
  id                    text PRIMARY KEY,
  label                 text NOT NULL,
  flow_kind             public.booking_flow_kind NOT NULL,
  supports_recurrence   boolean NOT NULL DEFAULT false,
  supports_delivery     boolean NOT NULL DEFAULT false,
  supports_pickup       boolean NOT NULL DEFAULT false,
  base_delivery_fee_cents bigint NOT NULL DEFAULT 0 CHECK (base_delivery_fee_cents >= 0),
  default_radius_km     numeric(6,2) NOT NULL DEFAULT 10,
  active                boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.services (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id     uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  modality_id text NOT NULL REFERENCES public.service_modalities(id) ON DELETE RESTRICT,
  title       text NOT NULL,
  description text,
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS services_chef_idx ON public.services (chef_id, active);

CREATE TABLE IF NOT EXISTS public.availability_slots (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id     uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  starts_at   timestamptz NOT NULL,
  ends_at     timestamptz NOT NULL,
  status      text NOT NULL DEFAULT 'disponivel' CHECK (status IN ('disponivel','bloqueado','reservado')),
  source      text NOT NULL DEFAULT 'manual' CHECK (source IN ('manual','importado','recorrencia','reserva')),
  note        text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at > starts_at),
  CONSTRAINT availability_slots_no_overlap
    EXCLUDE USING gist (chef_id WITH =, tstzrange(starts_at, ends_at, '[)') WITH &&)
);
CREATE INDEX IF NOT EXISTS availability_slots_chef_idx ON public.availability_slots (chef_id, starts_at);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0003', 'catalog: categories, chefs, menus, dishes, ingredients, allergens, experiences, services and availability')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0004_customers_families_companies.sql =====
-- DuChef V4 — 0004 customers, addresses, families and corporate accounts

CREATE TABLE IF NOT EXISTS public.addresses (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id        uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id        uuid,
  label             text NOT NULL DEFAULT 'Casa',
  street            text NOT NULL,
  number            text,
  complement        text,
  neighborhood      text,
  city              text NOT NULL,
  state             char(2),
  postal_code       text,
  latitude          numeric(9,6),
  longitude         numeric(9,6),
  instructions      text,
  is_default        boolean NOT NULL DEFAULT false,
  demo              boolean NOT NULL DEFAULT true,
  archived_at       timestamptz,
  created_at        timestamptz NOT NULL DEFAULT now(),
  updated_at        timestamptz NOT NULL DEFAULT now(),
  CHECK (profile_id IS NOT NULL OR company_id IS NOT NULL),
  CHECK (latitude IS NULL OR (latitude BETWEEN -90 AND 90)),
  CHECK (longitude IS NULL OR (longitude BETWEEN -180 AND 180))
);
CREATE INDEX IF NOT EXISTS addresses_profile_idx ON public.addresses (profile_id) WHERE archived_at IS NULL;

CREATE TABLE IF NOT EXISTS public.families (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_profile uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_name    text,
  label         text NOT NULL,
  city          text,
  preferences   text[] NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (owner_profile IS NOT NULL OR owner_name IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.family_members (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id     uuid NOT NULL REFERENCES public.families(id) ON DELETE CASCADE,
  name          text NOT NULL,
  age_group     text NOT NULL DEFAULT 'adulto' CHECK (age_group IN ('adulto','crianca','idoso')),
  restrictions  text[] NOT NULL DEFAULT '{}',
  preferences   text[] NOT NULL DEFAULT '{}',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS family_members_family_idx ON public.family_members (family_id);

CREATE TABLE IF NOT EXISTS public.companies (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name               text NOT NULL,
  legal_name         text NOT NULL,
  city               text NOT NULL,
  segment            text,
  responsible_name   text,
  email              citext,
  status             text NOT NULL DEFAULT 'em_analise' CHECK (status IN ('ativa','suspensa','em_analise')),
  approval_required  boolean NOT NULL DEFAULT true,
  demo               boolean NOT NULL DEFAULT true,
  archived_at        timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS companies_city_idx ON public.companies (city, status);

CREATE TABLE IF NOT EXISTS public.company_users (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  profile_id  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  name        text NOT NULL,
  email       citext NOT NULL,
  company_role text NOT NULL DEFAULT 'solicitante' CHECK (company_role IN ('admin','aprovador','solicitante')),
  active      boolean NOT NULL DEFAULT true,
  created_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, email)
);

CREATE TABLE IF NOT EXISTS public.cost_centers (
  id                  uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id          uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  label               text NOT NULL,
  monthly_limit_cents bigint NOT NULL CHECK (monthly_limit_cents >= 0),
  used_cents          bigint NOT NULL DEFAULT 0 CHECK (used_cents >= 0),
  active              boolean NOT NULL DEFAULT true,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now(),
  UNIQUE (company_id, label),
  CHECK (used_cents <= monthly_limit_cents)
);

CREATE TABLE IF NOT EXISTS public.company_branches (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id  uuid NOT NULL REFERENCES public.companies(id) ON DELETE CASCADE,
  name        text NOT NULL,
  address_id  uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  created_at  timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.addresses
  DROP CONSTRAINT IF EXISTS addresses_company_fk;
ALTER TABLE public.addresses
  ADD CONSTRAINT addresses_company_fk FOREIGN KEY (company_id) REFERENCES public.companies(id) ON DELETE CASCADE;

CREATE TABLE IF NOT EXISTS public.favorite_chefs (
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  chef_id    uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (profile_id, chef_id)
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0004', 'customers, addresses, families, company accounts, users, cost centers and favorites')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0005_proposals_and_recurrence.sql =====
-- DuChef V4 — 0005 proposals, negotiation and recurring services

CREATE TABLE IF NOT EXISTS public.proposals (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code                  text NOT NULL UNIQUE,
  chef_id               uuid NOT NULL REFERENCES public.chefs(id) ON DELETE RESTRICT,
  client_profile_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name           text NOT NULL,
  service_type          text NOT NULL,
  menu_id               uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  menu_title            text,
  duration_hours        numeric(4,1),
  service_date          date NOT NULL,
  start_time            time NOT NULL,
  guests                integer NOT NULL CHECK (guests >= 1),
  address_id            uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  address_snapshot      text,
  dietary_notes         text,
  allergies             text[] NOT NULL DEFAULT '{}',
  ingredient_provider   text NOT NULL DEFAULT 'chef' CHECK (ingredient_provider IN ('chef','cliente','conjunto')),
  estimated_total_cents bigint NOT NULL CHECK (estimated_total_cents >= 0),
  chef_note             text,
  status                public.proposal_status NOT NULL DEFAULT 'solicitado',
  accepted_booking_id   uuid,
  accepted_at           timestamptz,
  expires_at            timestamptz,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (start_time >= '00:00'::time AND start_time < '24:00'::time)
);
CREATE INDEX IF NOT EXISTS proposals_chef_idx ON public.proposals (chef_id, status);
CREATE INDEX IF NOT EXISTS proposals_client_idx ON public.proposals (client_profile_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.proposal_items (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  proposal_id uuid NOT NULL REFERENCES public.proposals(id) ON DELETE CASCADE,
  dish_id     uuid REFERENCES public.dishes(id) ON DELETE SET NULL,
  description text NOT NULL,
  quantity    integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0)
);

CREATE TABLE IF NOT EXISTS public.recurring_plans (
  id                          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code                        text NOT NULL UNIQUE,
  chef_id                     uuid NOT NULL REFERENCES public.chefs(id) ON DELETE RESTRICT,
  client_profile_id           uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name                 text NOT NULL,
  modality_id                 text NOT NULL REFERENCES public.service_modalities(id) ON DELETE RESTRICT,
  menu_title                  text,
  frequency                   text NOT NULL CHECK (frequency IN ('semanal','quinzenal','mensal','refeicoes_semana','entregas_recorrentes','evento_repetido')),
  start_date                  date NOT NULL,
  start_time                  time NOT NULL,
  guests                      integer NOT NULL DEFAULT 1 CHECK (guests >= 1),
  estimated_per_occurrence_cents bigint NOT NULL DEFAULT 0 CHECK (estimated_per_occurrence_cents >= 0),
  status                      text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','pausada','cancelada')),
  created_at                  timestamptz NOT NULL DEFAULT now(),
  updated_at                  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS recurring_plans_client_idx ON public.recurring_plans (client_profile_id, status);

CREATE TABLE IF NOT EXISTS public.recurring_occurrences (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id       uuid NOT NULL REFERENCES public.recurring_plans(id) ON DELETE CASCADE,
  occurrence_date date NOT NULL,
  occurrence_time time NOT NULL,
  status        text NOT NULL DEFAULT 'agendada' CHECK (status IN ('agendada','pausada','cancelada','convertida_demo')),
  conflict_reason text,
  booking_id    uuid,
  UNIQUE (plan_id, occurrence_date, occurrence_time)
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0005', 'proposals, proposal items and recurring service plans')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0006_operations.sql =====
-- DuChef V4 — 0006 bookings, cart orders, events/teams, deliveries, live, chat and support

CREATE TABLE IF NOT EXISTS public.bookings (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code                  text NOT NULL UNIQUE,
  client_profile_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name           text NOT NULL,
  chef_id               uuid NOT NULL REFERENCES public.chefs(id) ON DELETE RESTRICT,
  menu_id               uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  proposal_id           uuid REFERENCES public.proposals(id) ON DELETE SET NULL,
  modality_id           text REFERENCES public.service_modalities(id) ON DELETE SET NULL,
  flow_kind             public.booking_flow_kind NOT NULL DEFAULT 'presencial',
  status                public.booking_status NOT NULL DEFAULT 'solicitado',
  payment_status        public.payment_status NOT NULL DEFAULT 'pendente',
  service_date          date NOT NULL,
  start_time            time NOT NULL,
  end_time              time NOT NULL,
  window_start          timestamptz NOT NULL,
  window_end            timestamptz NOT NULL,
  duration_hours        numeric(4,1) NOT NULL CHECK (duration_hours > 0),
  prep_minutes          integer NOT NULL DEFAULT 60 CHECK (prep_minutes >= 0),
  travel_minutes        integer NOT NULL DEFAULT 0 CHECK (travel_minutes >= 0),
  guests                integer NOT NULL CHECK (guests >= 1),
  address_id            uuid REFERENCES public.addresses(id) ON DELETE SET NULL,
  address_snapshot      text NOT NULL,
  dietary_notes         text,
  allergies             text[] NOT NULL DEFAULT '{}',
  food_safety           jsonb NOT NULL DEFAULT '{}'::jsonb,
  dietary_confirmation_required boolean NOT NULL DEFAULT false,
  dietary_confirmed_by_chef     boolean NOT NULL DEFAULT false,
  dietary_confirmed_at          timestamptz,
  ingredient_provider   text NOT NULL DEFAULT 'chef' CHECK (ingredient_provider IN ('chef','cliente','conjunto')),
  subtotal_cents        bigint NOT NULL CHECK (subtotal_cents >= 0),
  ingredients_cents     bigint NOT NULL DEFAULT 0 CHECK (ingredients_cents >= 0),
  travel_fee_cents      bigint NOT NULL DEFAULT 0 CHECK (travel_fee_cents >= 0),
  delivery_fee_cents    bigint NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  addons_cents          bigint NOT NULL DEFAULT 0 CHECK (addons_cents >= 0),
  extra_expenses_cents  bigint NOT NULL DEFAULT 0 CHECK (extra_expenses_cents >= 0),
  tip_cents             bigint NOT NULL DEFAULT 0 CHECK (tip_cents >= 0),
  platform_fee_cents    bigint NOT NULL DEFAULT 0 CHECK (platform_fee_cents >= 0),
  commission_cents      bigint NOT NULL DEFAULT 0 CHECK (commission_cents >= 0),
  discount_cents        bigint NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  total_cents           bigint NOT NULL CHECK (total_cents >= 0),
  chef_net_cents        bigint NOT NULL CHECK (chef_net_cents >= 0),
  coupon_id             uuid,
  payment_method        text,
  cancellation_reason   text,
  cancelled_at          timestamptz,
  completed_at          timestamptz,
  reviewed              boolean NOT NULL DEFAULT false,
  demo                  boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (end_time <> start_time),
  CHECK (window_end > window_start),
  CONSTRAINT bookings_no_chef_overlap
    EXCLUDE USING gist (chef_id WITH =, tstzrange(window_start, window_end, '[)') WITH &&)
    WHERE (status <> 'cancelado')
);
CREATE INDEX IF NOT EXISTS bookings_client_idx ON public.bookings (client_profile_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bookings_chef_idx ON public.bookings (chef_id, service_date);
CREATE INDEX IF NOT EXISTS bookings_status_idx ON public.bookings (status, payment_status);

ALTER TABLE public.proposals
  DROP CONSTRAINT IF EXISTS proposals_accepted_booking_fk;
ALTER TABLE public.proposals
  ADD CONSTRAINT proposals_accepted_booking_fk FOREIGN KEY (accepted_booking_id) REFERENCES public.bookings(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.booking_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  dish_id         uuid REFERENCES public.dishes(id) ON DELETE SET NULL,
  description     text NOT NULL,
  quantity        integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0)
);

CREATE TABLE IF NOT EXISTS public.cart_orders (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code               text NOT NULL UNIQUE,
  client_profile_id  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  client_name        text NOT NULL,
  city               text,
  status             text NOT NULL DEFAULT 'confirmado' CHECK (status IN ('confirmado','em_preparo','saiu_entrega','entregue','cancelado')),
  fulfillment_mode   text NOT NULL DEFAULT 'entrega_chef' CHECK (fulfillment_mode IN ('entrega_chef','entrega_parceiro_demo','retirada')),
  payment_status     public.payment_status NOT NULL DEFAULT 'pendente',
  address_snapshot   text,
  subtotal_cents     bigint NOT NULL CHECK (subtotal_cents >= 0),
  delivery_fee_cents bigint NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  service_fee_cents  bigint NOT NULL DEFAULT 0 CHECK (service_fee_cents >= 0),
  discount_cents     bigint NOT NULL DEFAULT 0 CHECK (discount_cents >= 0),
  total_cents        bigint NOT NULL CHECK (total_cents >= 0),
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cart_orders_client_idx ON public.cart_orders (client_profile_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.cart_order_items (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id         uuid NOT NULL REFERENCES public.cart_orders(id) ON DELETE CASCADE,
  dish_id          uuid REFERENCES public.dishes(id) ON DELETE SET NULL,
  name             text NOT NULL,
  quantity         integer NOT NULL CHECK (quantity > 0),
  unit_price_cents bigint NOT NULL CHECK (unit_price_cents >= 0)
);

CREATE TABLE IF NOT EXISTS public.events (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code               text NOT NULL UNIQUE,
  client_profile_id  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  company_id         uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  client_name        text NOT NULL,
  kind               text NOT NULL CHECK (kind IN ('aniversario','casamento','churrasco','confraternizacao','jantar','corporativo')),
  title              text NOT NULL,
  city               text NOT NULL,
  event_date         date NOT NULL,
  start_time         time NOT NULL,
  guests             integer NOT NULL CHECK (guests >= 1),
  budget_cents       bigint NOT NULL CHECK (budget_cents >= 0),
  status             public.event_status NOT NULL DEFAULT 'planejado',
  notes              text,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS events_client_idx ON public.events (client_profile_id, event_date);

CREATE TABLE IF NOT EXISTS public.event_teams (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id      uuid NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  lead_chef_id  uuid REFERENCES public.chefs(id) ON DELETE SET NULL,
  status        text NOT NULL DEFAULT 'formacao' CHECK (status IN ('formacao','confirmada','concluida','cancelada')),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.event_team_roles (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id            uuid NOT NULL REFERENCES public.event_teams(id) ON DELETE CASCADE,
  role               text NOT NULL,
  professional_id    uuid REFERENCES public.chefs(id) ON DELETE SET NULL,
  professional_name  text NOT NULL,
  status             text NOT NULL DEFAULT 'pendente' CHECK (status IN ('confirmado','pendente','substituido')),
  fee_cents          bigint NOT NULL DEFAULT 0 CHECK (fee_cents >= 0)
);

CREATE TABLE IF NOT EXISTS public.contracts (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id       uuid REFERENCES public.events(id) ON DELETE SET NULL,
  booking_id     uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  company_id     uuid REFERENCES public.companies(id) ON DELETE SET NULL,
  status         text NOT NULL DEFAULT 'demo' CHECK (status IN ('demo','assinado_demo','cancelado','concluido')),
  terms_version  text,
  amount_cents   bigint NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(event_id, booking_id) >= 1)
);

CREATE TABLE IF NOT EXISTS public.couriers (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id     uuid UNIQUE REFERENCES public.profiles(id) ON DELETE SET NULL,
  name           text NOT NULL,
  phone          text,
  city           text NOT NULL,
  vehicle        text NOT NULL CHECK (vehicle IN ('moto','carro','bicicleta')),
  status         public.courier_status NOT NULL DEFAULT 'disponivel',
  rating         numeric(3,2) NOT NULL DEFAULT 0 CHECK (rating BETWEEN 0 AND 5),
  deliveries     integer NOT NULL DEFAULT 0 CHECK (deliveries >= 0),
  earnings_cents bigint NOT NULL DEFAULT 0 CHECK (earnings_cents >= 0),
  active         boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.delivery_assignments (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  cart_order_id   uuid REFERENCES public.cart_orders(id) ON DELETE SET NULL,
  event_id        uuid REFERENCES public.events(id) ON DELETE SET NULL,
  courier_id      uuid NOT NULL REFERENCES public.couriers(id) ON DELETE RESTRICT,
  status          public.delivery_status NOT NULL DEFAULT 'pendente',
  pin_hash        text NOT NULL,
  attempts        integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  notes           text,
  city            text,
  legacy_order_code text,
  assigned_at     timestamptz NOT NULL DEFAULT now(),
  picked_up_at    timestamptz,
  delivered_at    timestamptz,
  updated_at      timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(booking_id, cart_order_id, event_id) + (legacy_order_code IS NOT NULL)::int = 1)
);
CREATE INDEX IF NOT EXISTS delivery_assignments_courier_idx ON public.delivery_assignments (courier_id, status);

CREATE TABLE IF NOT EXISTS public.delivery_attempts (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  assignment_id   uuid NOT NULL REFERENCES public.delivery_assignments(id) ON DELETE CASCADE,
  outcome         text NOT NULL CHECK (outcome IN ('entregue','destinatario_ausente','reagendado','recusado')),
  note            text,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.live_sessions (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id            uuid NOT NULL REFERENCES public.bookings(id) ON DELETE CASCADE,
  modality              text NOT NULL CHECK (modality IN ('chef_a_caminho','entrega_refeicao','entrega_encomenda')),
  mode                  text NOT NULL CHECK (mode IN ('demo','real_gps')),
  status                text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','pausada','encerrada')),
  access_token_hash     text NOT NULL,
  publisher_token_hash  text NOT NULL,
  participant_ids       uuid[] NOT NULL DEFAULT '{}',
  origin_lat            numeric(9,6),
  origin_lng            numeric(9,6),
  destination_lat       numeric(9,6),
  destination_lng       numeric(9,6),
  destination_label     text,
  route_waypoints       jsonb NOT NULL DEFAULT '[]'::jsonb,
  eta_minutes           integer CHECK (eta_minutes >= 0),
  distance_km           numeric(8,2) CHECK (distance_km >= 0),
  map_illustrative      boolean NOT NULL DEFAULT true,
  gps_awaiting_fix      boolean NOT NULL DEFAULT false,
  retention_expires_at  timestamptz NOT NULL,
  ended_at              timestamptz,
  end_reason            text,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now(),
  CHECK (retention_expires_at > created_at)
);
CREATE INDEX IF NOT EXISTS live_sessions_booking_idx ON public.live_sessions (booking_id, status);
CREATE INDEX IF NOT EXISTS live_sessions_retention_idx ON public.live_sessions (retention_expires_at);

CREATE TABLE IF NOT EXISTS public.live_positions (
  id            bigserial PRIMARY KEY,
  session_id    uuid NOT NULL REFERENCES public.live_sessions(id) ON DELETE CASCADE,
  latitude      numeric(9,6) NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude     numeric(9,6) NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  accuracy_m    numeric(8,2) CHECK (accuracy_m >= 0),
  source        text NOT NULL CHECK (source IN ('demo','real_gps')),
  captured_at   timestamptz NOT NULL,
  expires_at    timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS live_positions_session_idx ON public.live_positions (session_id, captured_at DESC);

CREATE TABLE IF NOT EXISTS public.conversations (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id         uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  chef_id            uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  client_profile_id  uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  client_name        text NOT NULL,
  status             text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','arquivada','bloqueada')),
  last_message_at    timestamptz,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS conversations_chef_idx ON public.conversations (chef_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS conversations_client_idx ON public.conversations (client_profile_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS public.conversation_participants (
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  profile_id      uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  participant_role text NOT NULL CHECK (participant_role IN ('client','pro','admin')),
  joined_at       timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (conversation_id, profile_id)
);

CREATE TABLE IF NOT EXISTS public.messages (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id uuid NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_profile  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  sender_role     text NOT NULL CHECK (sender_role IN ('client','pro','system')),
  kind            text NOT NULL DEFAULT 'text' CHECK (kind IN ('text','image','voice','proposal','menu','status_update','extra_expense','change_request')),
  body            text,
  attachment_url  text,
  metadata        jsonb NOT NULL DEFAULT '{}'::jsonb,
  read_at         timestamptz,
  delivered_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS messages_conversation_idx ON public.messages (conversation_id, created_at);

CREATE TABLE IF NOT EXISTS public.support_tickets (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_profile  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  requester_name     text NOT NULL,
  requester_role     text NOT NULL CHECK (requester_role IN ('Cliente','Chef','Entregador','Empresa')),
  booking_id         uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  cart_order_id      uuid REFERENCES public.cart_orders(id) ON DELETE SET NULL,
  subject            text NOT NULL,
  category           text,
  priority           public.ticket_priority NOT NULL DEFAULT 'media',
  status             public.ticket_status NOT NULL DEFAULT 'aberto',
  assigned_admin     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_at             timestamptz,
  reopened_count     integer NOT NULL DEFAULT 0 CHECK (reopened_count >= 0),
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  closed_at          timestamptz
);
CREATE INDEX IF NOT EXISTS support_tickets_status_idx ON public.support_tickets (status, priority, created_at DESC);

CREATE TABLE IF NOT EXISTS public.ticket_messages (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id      uuid NOT NULL REFERENCES public.support_tickets(id) ON DELETE CASCADE,
  author_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_role    text NOT NULL CHECK (author_role IN ('admin','client','pro','system')),
  author_name    text NOT NULL,
  body           text NOT NULL,
  internal       boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ticket_messages_ticket_idx ON public.ticket_messages (ticket_id, created_at);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0006', 'bookings, cart orders, events/teams, deliveries, live sessions, chat and support')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0007_finance_promotions.sql =====
-- DuChef V4 — 0007 payments, immutable ledger, payouts, refunds, coupons, loyalty and plans

CREATE TABLE IF NOT EXISTS public.payments (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id         uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  cart_order_id      uuid REFERENCES public.cart_orders(id) ON DELETE SET NULL,
  subscription_id    uuid,
  provider           text NOT NULL DEFAULT 'demo' CHECK (provider IN ('demo','asaas','stripe','pagarme')),
  method             text NOT NULL CHECK (method IN ('cartao_simulado','pix_simulado','apple_pay_simulado','credit_card','pix','boleto')),
  amount_cents       bigint NOT NULL CHECK (amount_cents > 0),
  currency           char(3) NOT NULL DEFAULT 'BRL',
  status             text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','autorizado','capturado','falhou','reembolsado','cancelado')),
  provider_reference text,
  idempotency_key    text NOT NULL UNIQUE,
  metadata           jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(booking_id, cart_order_id, subscription_id) = 1)
);
CREATE INDEX IF NOT EXISTS payments_booking_idx ON public.payments (booking_id);
CREATE INDEX IF NOT EXISTS payments_status_idx ON public.payments (status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id               bigserial PRIMARY KEY,
  payment_id       uuid REFERENCES public.payments(id) ON DELETE RESTRICT,
  account_type     text NOT NULL CHECK (account_type IN ('platform','chef','client','courier','company','tax','gateway')),
  account_id       text NOT NULL,
  direction        text NOT NULL CHECK (direction IN ('debit','credit')),
  amount_cents     bigint NOT NULL CHECK (amount_cents > 0),
  currency         char(3) NOT NULL DEFAULT 'BRL',
  entry_type       text NOT NULL CHECK (entry_type IN ('sale','commission','service_fee','delivery_fee','tip','extra_expense','refund','payout','withdrawal','adjustment','discount','loyalty')),
  reference        text NOT NULL,
  metadata         jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at       timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ledger_reference_idx ON public.ledger_entries (reference);
CREATE INDEX IF NOT EXISTS ledger_account_idx ON public.ledger_entries (account_type, account_id, created_at DESC);
CREATE INDEX IF NOT EXISTS ledger_payment_idx ON public.ledger_entries (payment_id);

CREATE TABLE IF NOT EXISTS public.wallets (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_type     text NOT NULL CHECK (owner_type IN ('chef','courier','company','platform')),
  owner_id       text NOT NULL,
  balance_cents  bigint NOT NULL DEFAULT 0 CHECK (balance_cents >= 0),
  pending_cents  bigint NOT NULL DEFAULT 0 CHECK (pending_cents >= 0),
  currency       char(3) NOT NULL DEFAULT 'BRL',
  updated_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner_type, owner_id)
);

CREATE TABLE IF NOT EXISTS public.commission_rules (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  scope                 text NOT NULL CHECK (scope IN ('platform','chef','modality','category')),
  scope_id              text,
  commission_percent    numeric(5,2) NOT NULL CHECK (commission_percent BETWEEN 0 AND 35),
  service_fee_percent   numeric(5,2) NOT NULL DEFAULT 5 CHECK (service_fee_percent BETWEEN 0 AND 25),
  priority              integer NOT NULL DEFAULT 0,
  active                boolean NOT NULL DEFAULT true,
  effective_from        date NOT NULL DEFAULT current_date,
  effective_to          date,
  created_at            timestamptz NOT NULL DEFAULT now(),
  CHECK ((scope = 'platform' AND scope_id IS NULL) OR (scope <> 'platform' AND scope_id IS NOT NULL)),
  CHECK (effective_to IS NULL OR effective_to >= effective_from)
);

CREATE TABLE IF NOT EXISTS public.payouts (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id          uuid NOT NULL REFERENCES public.chefs(id) ON DELETE RESTRICT,
  booking_id       uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  booking_code     text NOT NULL,
  gross_cents      bigint NOT NULL CHECK (gross_cents >= 0),
  commission_cents bigint NOT NULL CHECK (commission_cents >= 0),
  net_cents        bigint NOT NULL CHECK (net_cents >= 0),
  status           text NOT NULL DEFAULT 'pendente' CHECK (status IN ('pendente','processando','pago','falhou')),
  idempotency_key  text UNIQUE,
  paid_at          timestamptz,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now(),
  CHECK (commission_cents + net_cents = gross_cents)
);
CREATE INDEX IF NOT EXISTS payouts_chef_status_idx ON public.payouts (chef_id, status);

CREATE TABLE IF NOT EXISTS public.refunds (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payment_id     uuid NOT NULL REFERENCES public.payments(id) ON DELETE RESTRICT,
  booking_id     uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  amount_cents   bigint NOT NULL CHECK (amount_cents > 0),
  status         text NOT NULL DEFAULT 'solicitado' CHECK (status IN ('solicitado','aprovado','processando','concluido','recusado')),
  reason         text,
  idempotency_key text UNIQUE,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.disputes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id     uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  booking_code   text,
  client_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  chef_id        uuid REFERENCES public.chefs(id) ON DELETE SET NULL,
  client_name    text,
  chef_name      text,
  amount_cents   bigint NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  reason         text NOT NULL,
  status         text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','mediacao','resolvida','cancelada')),
  resolution     text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.withdrawals (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  wallet_id      uuid NOT NULL REFERENCES public.wallets(id) ON DELETE RESTRICT,
  amount_cents   bigint NOT NULL CHECK (amount_cents > 0),
  bank_label     text NOT NULL,
  status         text NOT NULL DEFAULT 'processando' CHECK (status IN ('processando','concluido','falhou')),
  demo           boolean NOT NULL DEFAULT true,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.coupons (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code               text NOT NULL UNIQUE,
  description        text,
  discount_type      text NOT NULL CHECK (discount_type IN ('percent','fixed')),
  value              numeric(10,2) NOT NULL CHECK (value > 0),
  min_order_cents    bigint NOT NULL DEFAULT 0 CHECK (min_order_cents >= 0),
  max_discount_cents bigint CHECK (max_discount_cents IS NULL OR max_discount_cents >= 0),
  global_limit       integer CHECK (global_limit IS NULL OR global_limit > 0),
  per_user_limit     integer CHECK (per_user_limit IS NULL OR per_user_limit > 0),
  starts_at          timestamptz,
  ends_at            timestamptz,
  active             boolean NOT NULL DEFAULT true,
  funding_rule       text NOT NULL DEFAULT 'platform' CHECK (funding_rule IN ('platform','split_50_50')),
  allowed_categories uuid[] NOT NULL DEFAULT '{}',
  allowed_chefs      uuid[] NOT NULL DEFAULT '{}',
  created_by         uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  CHECK (discount_type <> 'percent' OR value <= 100),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.coupon_redemptions (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  coupon_id      uuid NOT NULL REFERENCES public.coupons(id) ON DELETE RESTRICT,
  booking_id     uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  cart_order_id  uuid REFERENCES public.cart_orders(id) ON DELETE SET NULL,
  profile_id     uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  discount_cents bigint NOT NULL CHECK (discount_cents >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  CHECK (num_nonnulls(booking_id, cart_order_id) = 1)
);

ALTER TABLE public.bookings DROP CONSTRAINT IF EXISTS bookings_coupon_fk;
ALTER TABLE public.bookings ADD CONSTRAINT bookings_coupon_fk FOREIGN KEY (coupon_id) REFERENCES public.coupons(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS public.loyalty_accounts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  owner_name    text,
  points        integer NOT NULL DEFAULT 0 CHECK (points >= 0),
  level         text NOT NULL DEFAULT 'Bronze' CHECK (level IN ('Bronze','Prata','Ouro','Diamante')),
  updated_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (profile_id IS NOT NULL OR owner_name IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS public.loyalty_entries (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id    uuid NOT NULL REFERENCES public.loyalty_accounts(id) ON DELETE CASCADE,
  points        integer NOT NULL,
  entry_type    text NOT NULL CHECK (entry_type IN ('credito','resgate','expiracao','ajuste')),
  reason        text NOT NULL,
  reference     text,
  expires_at    timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS loyalty_entries_account_idx ON public.loyalty_entries (account_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.gift_cards (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code            text NOT NULL UNIQUE,
  amount_cents    bigint NOT NULL CHECK (amount_cents > 0),
  balance_cents   bigint NOT NULL CHECK (balance_cents >= 0 AND balance_cents <= amount_cents),
  recipient_name  text NOT NULL,
  recipient_email citext,
  status          text NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo','utilizado','expirado','cancelado')),
  expires_at      timestamptz NOT NULL,
  created_by      uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at      timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.gift_card_transactions (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gift_card_id uuid NOT NULL REFERENCES public.gift_cards(id) ON DELETE CASCADE,
  amount_cents bigint NOT NULL CHECK (amount_cents <> 0),
  description  text NOT NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.plans (
  id               text PRIMARY KEY,
  name             text NOT NULL,
  audience         text NOT NULL CHECK (audience IN ('pro','client','company')),
  monthly_price_cents bigint NOT NULL CHECK (monthly_price_cents >= 0),
  commission_percent numeric(5,2) NOT NULL DEFAULT 10,
  features         text[] NOT NULL DEFAULT '{}',
  active           boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.subscriptions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  plan_id       text NOT NULL REFERENCES public.plans(id) ON DELETE RESTRICT,
  profile_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_id    uuid REFERENCES public.companies(id) ON DELETE CASCADE,
  status        text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','pausada','cancelada','expirada')),
  started_at    timestamptz NOT NULL DEFAULT now(),
  renews_at     timestamptz,
  canceled_at   timestamptz,
  demo          boolean NOT NULL DEFAULT true,
  CHECK (num_nonnulls(profile_id, company_id) = 1)
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0007', 'payments, immutable ledger, wallets, commissions, payouts, refunds, disputes, coupons, loyalty and subscriptions')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0008_inventory_reviews.sql =====
-- DuChef V4 — 0008 inventory, recipes, equipment, reviews and moderation

CREATE TABLE IF NOT EXISTS public.inventory_items (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id         uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  name            text NOT NULL,
  category        text NOT NULL CHECK (category IN ('Hortifruti','Proteínas','Laticínios','Mercearia','Bebidas','Equipamentos')),
  unit            text NOT NULL DEFAULT 'un',
  quantity        numeric(12,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_quantity    numeric(12,3) NOT NULL DEFAULT 0 CHECK (min_quantity >= 0),
  unit_cost_cents bigint NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
  supplier        text,
  archived_at     timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS inventory_chef_idx ON public.inventory_items (chef_id, category);

CREATE TABLE IF NOT EXISTS public.inventory_lots (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id       uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  lot_code      text NOT NULL,
  quantity      numeric(12,3) NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  expires_at    date,
  received_at   date NOT NULL DEFAULT current_date,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (item_id, lot_code)
);
CREATE INDEX IF NOT EXISTS inventory_lots_expiry_idx ON public.inventory_lots (expires_at);

CREATE TABLE IF NOT EXISTS public.stock_movements (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  item_id       uuid NOT NULL REFERENCES public.inventory_items(id) ON DELETE CASCADE,
  lot_id        uuid REFERENCES public.inventory_lots(id) ON DELETE SET NULL,
  movement_type text NOT NULL CHECK (movement_type IN ('entrada','saida','ajuste','perda','consumo')),
  quantity      numeric(12,3) NOT NULL,
  unit_cost_cents bigint NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
  reference     text,
  note          text,
  created_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  CHECK (quantity <> 0)
);
CREATE INDEX IF NOT EXISTS stock_movements_item_idx ON public.stock_movements (item_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.waste_logs (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id        uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  item_id        uuid REFERENCES public.inventory_items(id) ON DELETE SET NULL,
  booking_id     uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  item_name      text NOT NULL,
  wasted_qty     text NOT NULL,
  estimated_loss_cents bigint NOT NULL DEFAULT 0 CHECK (estimated_loss_cents >= 0),
  reason         text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.recipes (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id        uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  menu_id        uuid REFERENCES public.menus(id) ON DELETE SET NULL,
  name           text NOT NULL,
  yield_portions integer NOT NULL DEFAULT 1 CHECK (yield_portions > 0),
  prep_minutes   integer NOT NULL DEFAULT 0 CHECK (prep_minutes >= 0),
  steps          text[] NOT NULL DEFAULT '{}',
  allergens      text[] NOT NULL DEFAULT '{}',
  notes          text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS recipes_chef_idx ON public.recipes (chef_id);

CREATE TABLE IF NOT EXISTS public.recipe_ingredients (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recipe_id       uuid NOT NULL REFERENCES public.recipes(id) ON DELETE CASCADE,
  ingredient_id   uuid REFERENCES public.ingredients(id) ON DELETE SET NULL,
  name            text NOT NULL,
  quantity        text,
  unit_cost_cents bigint NOT NULL DEFAULT 0 CHECK (unit_cost_cents >= 0),
  allergens       text[] NOT NULL DEFAULT '{}'
);

CREATE TABLE IF NOT EXISTS public.equipment (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id        uuid REFERENCES public.chefs(id) ON DELETE CASCADE,
  name           text NOT NULL,
  category       text,
  quantity       integer NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  condition      text NOT NULL DEFAULT 'bom' CHECK (condition IN ('novo','bom','desgastado','manutencao')),
  owned          boolean NOT NULL DEFAULT true,
  rental_cost_cents bigint NOT NULL DEFAULT 0 CHECK (rental_cost_cents >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shopping_lists (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id     uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  booking_id  uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  title       text NOT NULL,
  status      text NOT NULL DEFAULT 'aberta' CHECK (status IN ('aberta','concluida','cancelada')),
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.shopping_items (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  list_id      uuid NOT NULL REFERENCES public.shopping_lists(id) ON DELETE CASCADE,
  name         text NOT NULL,
  quantity     text,
  category     text,
  estimated_cost_cents bigint NOT NULL DEFAULT 0 CHECK (estimated_cost_cents >= 0),
  checked      boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.reviews (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id      uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE RESTRICT,
  chef_id         uuid NOT NULL REFERENCES public.chefs(id) ON DELETE RESTRICT,
  client_profile  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  author_name     text NOT NULL,
  author_city     text,
  rating          numeric(2,1) NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment         text,
  event_type      text,
  tags            text[] NOT NULL DEFAULT '{}',
  status          public.review_status NOT NULL DEFAULT 'pendente',
  moderation_reason text,
  moderated_by    uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  moderated_at    timestamptz,
  created_at      timestamptz NOT NULL DEFAULT now(),
  updated_at      timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reviews_chef_status_idx ON public.reviews (chef_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.review_reports (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  review_id    uuid NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
  reporter_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reason       text NOT NULL,
  status       text NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','em_analise','resolvido','recusado')),
  resolution   text,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now()
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0008', 'inventory, lots, stock movements, waste, recipes, equipment, shopping lists, reviews and moderation')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0009_marketing_settings_privacy.sql =====
-- DuChef V4 — 0009 marketing, notifications, platform settings, documents, privacy

CREATE TABLE IF NOT EXISTS public.campaigns (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title        text NOT NULL,
  subtitle     text,
  campaign_type text NOT NULL CHECK (campaign_type IN ('banner','offer','featured','notice')),
  status       text NOT NULL DEFAULT 'ativa' CHECK (status IN ('ativa','pausada','encerrada')),
  start_date   date NOT NULL,
  end_date     date NOT NULL,
  segment_city text NOT NULL DEFAULT 'Todas',
  cta_label    text,
  route        text,
  image_url    text,
  priority     integer NOT NULL DEFAULT 0,
  created_by   uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);
CREATE INDEX IF NOT EXISTS campaigns_active_idx ON public.campaigns (status, start_date, end_date);

CREATE TABLE IF NOT EXISTS public.featured_content (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slot         text NOT NULL CHECK (slot IN ('home_banner','home_category','home_chef','home_experience')),
  entity_type  text NOT NULL,
  entity_id    uuid,
  sort_order   integer NOT NULL DEFAULT 0,
  active       boolean NOT NULL DEFAULT true,
  starts_at    timestamptz,
  ends_at      timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.notifications (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid REFERENCES public.profiles(id) ON DELETE CASCADE,
  audience      text NOT NULL CHECK (audience IN ('client','pro','admin','all')),
  title         text NOT NULL,
  body          text NOT NULL,
  route         text,
  read_at       timestamptz,
  delivered_at  timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS notifications_profile_idx ON public.notifications (profile_id, read_at, created_at DESC);

CREATE TABLE IF NOT EXISTS public.verification_profiles (
  chef_id              uuid PRIMARY KEY REFERENCES public.chefs(id) ON DELETE CASCADE,
  legal_name           text NOT NULL,
  document_type        text NOT NULL CHECK (document_type IN ('CPF_DEMO','CNPJ_DEMO')),
  document_masked      text NOT NULL,
  training             text,
  certifications       text[] NOT NULL DEFAULT '{}',
  sanitary_doc_status  text NOT NULL DEFAULT 'nao_enviado' CHECK (sanitary_doc_status IN ('nao_enviado','pendente_demo','revisado_demo','correcao_solicitada','aprovado','rejeitado','vencido')),
  bank_info_masked     text,
  service_area_km      numeric(6,2) NOT NULL DEFAULT 10,
  expires_at           date,
  reviewer_note        text,
  reviewed_by          uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at          timestamptz,
  terms_accepted_at    timestamptz,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.verification_documents (
  id           uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  chef_id      uuid NOT NULL REFERENCES public.chefs(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  file_label   text NOT NULL,
  demo_file    boolean NOT NULL DEFAULT true,
  status       text NOT NULL DEFAULT 'pendente_demo',
  expires_at   date,
  reviewed_by  uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at  timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  CHECK (demo_file = true)
);

CREATE TABLE IF NOT EXISTS public.consents (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  consent_key   text NOT NULL CHECK (consent_key IN ('termos_uso','politica_privacidade','localizacao_foreground','notificacoes','marketing')),
  version       text NOT NULL,
  granted       boolean NOT NULL,
  recorded_at   timestamptz NOT NULL DEFAULT now(),
  revoked_at    timestamptz,
  UNIQUE (profile_id, consent_key, version)
);

CREATE TABLE IF NOT EXISTS public.data_export_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status        text NOT NULL DEFAULT 'solicitado' CHECK (status IN ('solicitado','processando','concluido','falhou')),
  format        text NOT NULL DEFAULT 'json' CHECK (format IN ('json','csv')),
  requested_at  timestamptz NOT NULL DEFAULT now(),
  completed_at  timestamptz,
  expires_at    timestamptz,
  file_reference text
);

CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id    uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status        text NOT NULL DEFAULT 'solicitado' CHECK (status IN ('solicitado','anonimizado','recusado')),
  requested_at  timestamptz NOT NULL DEFAULT now(),
  processed_at  timestamptz,
  note          text
);

CREATE TABLE IF NOT EXISTS public.platform_settings (
  id                   text PRIMARY KEY DEFAULT 'current',
  platform_name        text NOT NULL DEFAULT 'DuChef',
  support_email        text,
  cities               text[] NOT NULL DEFAULT '{}',
  commission_percent   numeric(5,2) NOT NULL DEFAULT 10 CHECK (commission_percent BETWEEN 0 AND 35),
  client_service_fee_percent numeric(5,2) NOT NULL DEFAULT 5 CHECK (client_service_fee_percent BETWEEN 0 AND 25),
  auto_approve_demo    boolean NOT NULL DEFAULT false,
  maintenance_mode     boolean NOT NULL DEFAULT false,
  discount_funding_rule text NOT NULL DEFAULT 'platform' CHECK (discount_funding_rule IN ('platform','split_50_50')),
  cancellation_policy  text,
  refund_policy        text,
  privacy_version      text NOT NULL DEFAULT '2026-12',
  terms_version        text NOT NULL DEFAULT '2026-12',
  demo_center_enabled  boolean NOT NULL DEFAULT true,
  feature_flags        jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at           timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.platform_settings_versions (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version       integer NOT NULL UNIQUE CHECK (version > 0),
  summary       text NOT NULL,
  settings      jsonb NOT NULL,
  actor_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.audit_logs (
  id            bigserial PRIMARY KEY,
  actor_profile uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  actor_role    text,
  action        text NOT NULL,
  entity_type   text NOT NULL,
  entity_id     text NOT NULL,
  summary       text NOT NULL,
  metadata      jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at    timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS audit_logs_entity_idx ON public.audit_logs (entity_type, entity_id);
CREATE INDEX IF NOT EXISTS audit_logs_created_idx ON public.audit_logs (created_at DESC);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0009', 'campaigns, featured content, notifications, verification, consents, privacy requests, platform settings and audit')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0010_idempotency_outbox.sql =====
-- DuChef V4 — 0010 idempotency, outbox and integration jobs

CREATE TABLE IF NOT EXISTS public.idempotency_keys (
  key            text PRIMARY KEY,
  scope          text NOT NULL,
  request_hash   text NOT NULL,
  response_status integer,
  response_body  jsonb,
  locked_at      timestamptz,
  completed_at   timestamptz,
  expires_at     timestamptz NOT NULL,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idempotency_expiry_idx ON public.idempotency_keys (expires_at);

CREATE TABLE IF NOT EXISTS public.outbox_events (
  id             bigserial PRIMARY KEY,
  event_type     text NOT NULL,
  aggregate_type text NOT NULL,
  aggregate_id   text NOT NULL,
  payload        jsonb NOT NULL,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','processing','processed','failed','dead')),
  attempts       integer NOT NULL DEFAULT 0 CHECK (attempts >= 0),
  available_at   timestamptz NOT NULL DEFAULT now(),
  locked_at      timestamptz,
  processed_at   timestamptz,
  last_error     text,
  created_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS outbox_pending_idx ON public.outbox_events (status, available_at) WHERE status IN ('pending','failed');

CREATE TABLE IF NOT EXISTS public.integration_jobs (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider       text NOT NULL,
  job_type       text NOT NULL,
  status         text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','running','succeeded','failed','cancelled')),
  payload        jsonb NOT NULL DEFAULT '{}'::jsonb,
  attempts       integer NOT NULL DEFAULT 0,
  scheduled_at   timestamptz NOT NULL DEFAULT now(),
  started_at     timestamptz,
  finished_at    timestamptz,
  last_error     text,
  created_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.webhook_receipts (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  provider       text NOT NULL,
  external_id    text NOT NULL,
  signature_hash text,
  payload        jsonb NOT NULL,
  processed      boolean NOT NULL DEFAULT false,
  processed_at   timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (provider, external_id)
);

INSERT INTO public.schema_migrations (version, description)
VALUES ('0010', 'idempotency keys, transactional outbox, integration jobs and webhook receipts')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0011_indexes_and_triggers.sql =====
-- DuChef V4 — 0011 secondary indexes, constraints and updated_at triggers

CREATE INDEX IF NOT EXISTS bookings_date_status_idx ON public.bookings (service_date, status);
CREATE INDEX IF NOT EXISTS bookings_payment_idx ON public.bookings (payment_status) WHERE status <> 'cancelado';
CREATE INDEX IF NOT EXISTS cart_orders_status_idx ON public.cart_orders (status, created_at DESC);
CREATE INDEX IF NOT EXISTS events_date_status_idx ON public.events (event_date, status);
CREATE INDEX IF NOT EXISTS proposals_date_status_idx ON public.proposals (service_date, status);
CREATE INDEX IF NOT EXISTS reviews_rating_idx ON public.reviews (chef_id, rating) WHERE status = 'visivel';
CREATE INDEX IF NOT EXISTS messages_unread_idx ON public.messages (conversation_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS support_tickets_assignee_idx ON public.support_tickets (assigned_admin, status);
CREATE INDEX IF NOT EXISTS payments_created_idx ON public.payments (created_at DESC);
CREATE INDEX IF NOT EXISTS ledger_created_idx ON public.ledger_entries (created_at DESC);
CREATE INDEX IF NOT EXISTS payouts_status_idx ON public.payouts (status, created_at DESC);
CREATE INDEX IF NOT EXISTS inventory_expiry_idx ON public.inventory_lots (expires_at) WHERE expires_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS notifications_unread_idx ON public.notifications (profile_id) WHERE read_at IS NULL;
CREATE INDEX IF NOT EXISTS audit_actor_idx ON public.audit_logs (actor_profile, created_at DESC);
CREATE INDEX IF NOT EXISTS admin_audit_role_idx ON public.admin_audit_logs (actor_role, created_at DESC);

-- Attach updated_at maintenance to every table that exposes updated_at.
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN
    SELECT table_name
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND column_name = 'updated_at'
      AND table_name NOT LIKE 'pg_%'
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%1$s_updated_at ON public.%1$I', target.table_name);
    EXECUTE format(
      'CREATE TRIGGER trg_%1$s_updated_at BEFORE UPDATE ON public.%1$I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      target.table_name
    );
  END LOOP;
END $$;

INSERT INTO public.schema_migrations (version, description)
VALUES ('0011', 'secondary indexes and updated_at triggers')
ON CONFLICT (version) DO NOTHING;

-- ===== migrations/0012_functions_and_triggers.sql =====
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

-- ===== migrations/0013_admin_views.sql =====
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


-- ===== SUPABASE RLS =====
-- DuChef V4 — Supabase RLS (generated; do not edit)
-- DuChef V4 — Supabase Row Level Security
-- Uses auth.uid() and profiles.auth_user_id. Run AFTER FULL_SCHEMA.sql.
-- Helper functions are SECURITY DEFINER so policy evaluation does not recurse.
-- Never use service_role keys in the mobile/web client.

CREATE SCHEMA IF NOT EXISTS app_private;

-- Enable and force RLS on every application table before policies.
DO $$
DECLARE
  target record;
BEGIN
  FOR target IN SELECT tablename FROM pg_tables WHERE schemaname = 'public'
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', target.tablename);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', target.tablename);
  END LOOP;
END $$;

CREATE OR REPLACE FUNCTION app_private.current_profile_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT id FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.current_role()
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT COALESCE((SELECT role::text FROM public.profiles WHERE auth_user_id = auth.uid() LIMIT 1), 'anon')
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id WHERE p.auth_user_id = auth.uid() AND au.active)
$$;

CREATE OR REPLACE FUNCTION app_private.is_admin_any(roles text[])
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.admin_users au JOIN public.profiles p ON p.id = au.profile_id
    WHERE p.auth_user_id = auth.uid() AND au.active AND au.admin_role::text = ANY (roles)
  )
$$;

CREATE OR REPLACE FUNCTION app_private.current_chef_id()
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT c.id FROM public.chefs c JOIN public.profiles p ON p.id = c.profile_id
  WHERE p.auth_user_id = auth.uid() LIMIT 1
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_conversation(p_conversation uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.conversations c
    WHERE c.id = p_conversation
      AND (c.client_profile_id = app_private.current_profile_id() OR c.chef_id = app_private.current_chef_id() OR app_private.is_admin())
  )
$$;

CREATE OR REPLACE FUNCTION app_private.can_access_booking(p_booking uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public, pg_temp AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.id = p_booking
      AND (
        b.client_profile_id = app_private.current_profile_id()
        OR b.chef_id = app_private.current_chef_id()
        OR EXISTS (SELECT 1 FROM public.delivery_assignments da JOIN public.couriers co ON co.id = da.courier_id
                   WHERE da.booking_id = b.id AND co.profile_id = app_private.current_profile_id())
        OR app_private.is_admin()
      )
  )
$$;

-- BEGIN SHARED POLICIES
-- Public catalog: active records readable by everyone.
DROP POLICY IF EXISTS categories_public_read ON public.categories;
CREATE POLICY categories_public_read ON public.categories FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS categories_admin_write ON public.categories;
CREATE POLICY categories_admin_write ON public.categories FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','marketing']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','marketing']));

DROP POLICY IF EXISTS chefs_public_read ON public.chefs;
CREATE POLICY chefs_public_read ON public.chefs FOR SELECT
  USING (approval_status = 'approved' OR profile_id = app_private.current_profile_id() OR app_private.is_admin());
DROP POLICY IF EXISTS chefs_self_update ON public.chefs;
CREATE POLICY chefs_self_update ON public.chefs FOR UPDATE
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));

DROP POLICY IF EXISTS menus_public_read ON public.menus;
CREATE POLICY menus_public_read ON public.menus FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS dishes_public_read ON public.dishes;
CREATE POLICY dishes_public_read ON public.dishes FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS experiences_public_read ON public.experiences;
CREATE POLICY experiences_public_read ON public.experiences FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS modalities_public_read ON public.service_modalities;
CREATE POLICY modalities_public_read ON public.service_modalities FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS availability_chef_read ON public.availability_slots;
CREATE POLICY availability_chef_read ON public.availability_slots FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin());

-- Profiles.
DROP POLICY IF EXISTS profiles_self_read ON public.profiles;
CREATE POLICY profiles_self_read ON public.profiles FOR SELECT
  USING (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','financeiro']));
DROP POLICY IF EXISTS profiles_self_update ON public.profiles;
CREATE POLICY profiles_self_update ON public.profiles FOR UPDATE
  USING (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

DROP POLICY IF EXISTS admin_users_admin_read ON public.admin_users;
CREATE POLICY admin_users_admin_read ON public.admin_users FOR SELECT USING (app_private.is_admin());
DROP POLICY IF EXISTS admin_users_super_write ON public.admin_users;
CREATE POLICY admin_users_super_write ON public.admin_users FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

DROP POLICY IF EXISTS admin_permissions_read ON public.admin_permissions;
CREATE POLICY admin_permissions_read ON public.admin_permissions FOR SELECT USING (app_private.is_admin());
DROP POLICY IF EXISTS admin_permissions_super_write ON public.admin_permissions;
CREATE POLICY admin_permissions_super_write ON public.admin_permissions FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

-- Families and addresses.
DROP POLICY IF EXISTS families_owner ON public.families;
CREATE POLICY families_owner ON public.families FOR ALL
  USING (owner_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (owner_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS family_members_owner ON public.family_members;
CREATE POLICY family_members_owner ON public.family_members FOR ALL
  USING (EXISTS (SELECT 1 FROM public.families f WHERE f.id = family_id AND (f.owner_profile = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.families f WHERE f.id = family_id AND (f.owner_profile = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS addresses_owner ON public.addresses;
CREATE POLICY addresses_owner ON public.addresses FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

-- Corporate accounts.
DROP POLICY IF EXISTS companies_member_read ON public.companies;
CREATE POLICY companies_member_read ON public.companies FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = companies.id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );
DROP POLICY IF EXISTS companies_admin_write ON public.companies;
CREATE POLICY companies_admin_write ON public.companies FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes']));
DROP POLICY IF EXISTS company_users_member_read ON public.company_users;
CREATE POLICY company_users_member_read ON public.company_users FOR SELECT
  USING (
    profile_id = app_private.current_profile_id()
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = company_users.company_id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );
DROP POLICY IF EXISTS cost_centers_member_read ON public.cost_centers;
CREATE POLICY cost_centers_member_read ON public.cost_centers FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro'])
    OR EXISTS (SELECT 1 FROM public.company_users cu WHERE cu.company_id = cost_centers.company_id AND cu.profile_id = app_private.current_profile_id() AND cu.active)
  );

-- Proposals.
DROP POLICY IF EXISTS proposals_participant ON public.proposals;
CREATE POLICY proposals_participant ON public.proposals FOR SELECT
  USING (
    client_profile_id = app_private.current_profile_id()
    OR chef_id = app_private.current_chef_id()
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento'])
  );
DROP POLICY IF EXISTS proposals_client_insert ON public.proposals;
CREATE POLICY proposals_client_insert ON public.proposals FOR INSERT
  WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS proposals_participant_update ON public.proposals;
CREATE POLICY proposals_participant_update ON public.proposals FOR UPDATE
  USING (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin());

-- Bookings.
DROP POLICY IF EXISTS bookings_participant_read ON public.bookings;
CREATE POLICY bookings_participant_read ON public.bookings FOR SELECT USING (app_private.can_access_booking(id));
DROP POLICY IF EXISTS bookings_client_insert ON public.bookings;
CREATE POLICY bookings_client_insert ON public.bookings FOR INSERT
  WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS bookings_participant_update ON public.bookings;
CREATE POLICY bookings_participant_update ON public.bookings FOR UPDATE
  USING (app_private.can_access_booking(id))
  WITH CHECK (app_private.can_access_booking(id));

-- Cart orders.
DROP POLICY IF EXISTS cart_orders_owner ON public.cart_orders;
CREATE POLICY cart_orders_owner ON public.cart_orders FOR ALL
  USING (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento']))
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','atendimento']));
DROP POLICY IF EXISTS cart_items_owner ON public.cart_order_items;
CREATE POLICY cart_items_owner ON public.cart_order_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.cart_orders o WHERE o.id = order_id AND (o.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.cart_orders o WHERE o.id = order_id AND (o.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));

-- Events/teams.
DROP POLICY IF EXISTS events_participant ON public.events;
CREATE POLICY events_participant ON public.events FOR SELECT
  USING (client_profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS events_client_insert ON public.events;
CREATE POLICY events_client_insert ON public.events FOR INSERT WITH CHECK (client_profile_id = app_private.current_profile_id());
DROP POLICY IF EXISTS event_teams_read ON public.event_teams;
CREATE POLICY event_teams_read ON public.event_teams FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND (e.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS team_roles_read ON public.event_team_roles;
CREATE POLICY team_roles_read ON public.event_team_roles FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.event_teams t JOIN public.events e ON e.id = t.event_id WHERE t.id = team_id AND (e.client_profile_id = app_private.current_profile_id() OR app_private.is_admin())));

-- Conversations and messages.
DROP POLICY IF EXISTS conversations_participant ON public.conversations;
CREATE POLICY conversations_participant ON public.conversations FOR ALL
  USING (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (client_profile_id = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS messages_participant ON public.messages;
CREATE POLICY messages_participant ON public.messages FOR ALL
  USING (app_private.can_access_conversation(conversation_id))
  WITH CHECK (app_private.can_access_conversation(conversation_id));

-- Support.
DROP POLICY IF EXISTS tickets_requester_admin ON public.support_tickets;
CREATE POLICY tickets_requester_admin ON public.support_tickets FOR ALL
  USING (requester_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','suporte_seguranca']))
  WITH CHECK (requester_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','suporte_seguranca']));
DROP POLICY IF EXISTS ticket_messages_access ON public.ticket_messages;
CREATE POLICY ticket_messages_access ON public.ticket_messages FOR ALL
  USING (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND (t.requester_profile = app_private.current_profile_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.support_tickets t WHERE t.id = ticket_id AND (t.requester_profile = app_private.current_profile_id() OR app_private.is_admin())));

-- Reviews.
DROP POLICY IF EXISTS reviews_public_read ON public.reviews;
CREATE POLICY reviews_public_read ON public.reviews FOR SELECT
  USING (status = 'visivel' OR client_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS reviews_client_insert ON public.reviews;
CREATE POLICY reviews_client_insert ON public.reviews FOR INSERT
  WITH CHECK (client_profile = app_private.current_profile_id());
DROP POLICY IF EXISTS reviews_admin_update ON public.reviews;
CREATE POLICY reviews_admin_update ON public.reviews FOR UPDATE
  USING (app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));

-- Finance.
DROP POLICY IF EXISTS payments_participant ON public.payments;
CREATE POLICY payments_participant ON public.payments FOR SELECT
  USING (
    app_private.is_admin_any(ARRAY['super_admin','operacoes','financeiro','auditoria'])
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND (b.client_profile_id = app_private.current_profile_id() OR b.chef_id = app_private.current_chef_id()))
  );
DROP POLICY IF EXISTS ledger_finance_read ON public.ledger_entries;
CREATE POLICY ledger_finance_read ON public.ledger_entries FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR account_id = app_private.current_chef_id()::text);
DROP POLICY IF EXISTS payouts_chef_admin ON public.payouts;
CREATE POLICY payouts_chef_admin ON public.payouts FOR SELECT
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));
DROP POLICY IF EXISTS wallets_owner_admin ON public.wallets;
CREATE POLICY wallets_owner_admin ON public.wallets FOR SELECT
  USING (owner_id = app_private.current_chef_id()::text OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));

-- Loyalty, gift cards, coupons.
DROP POLICY IF EXISTS loyalty_self_admin ON public.loyalty_accounts;
CREATE POLICY loyalty_self_admin ON public.loyalty_accounts FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','atendimento']));
DROP POLICY IF EXISTS loyalty_entries_self_admin ON public.loyalty_entries;
CREATE POLICY loyalty_entries_self_admin ON public.loyalty_entries FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.loyalty_accounts la WHERE la.id = account_id AND (la.profile_id = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS gift_cards_recipient_admin ON public.gift_cards;
CREATE POLICY gift_cards_recipient_admin ON public.gift_cards FOR SELECT
  USING (created_by = app_private.current_profile_id() OR recipient_email = (SELECT email FROM public.profiles WHERE id = app_private.current_profile_id()) OR app_private.is_admin_any(ARRAY['super_admin','financeiro']));
DROP POLICY IF EXISTS coupons_public_read ON public.coupons;
CREATE POLICY coupons_public_read ON public.coupons FOR SELECT USING (active OR app_private.is_admin());

-- Chef operations.
DROP POLICY IF EXISTS inventory_chef_admin ON public.inventory_items;
CREATE POLICY inventory_chef_admin ON public.inventory_items FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));
DROP POLICY IF EXISTS recipes_chef_admin ON public.recipes;
CREATE POLICY recipes_chef_admin ON public.recipes FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes']));

-- Live.
DROP POLICY IF EXISTS live_participant ON public.live_sessions;
CREATE POLICY live_participant ON public.live_sessions FOR SELECT
  USING (app_private.can_access_booking(booking_id) OR app_private.is_admin_any(ARRAY['super_admin','operacoes','seguranca']));
DROP POLICY IF EXISTS live_positions_participant ON public.live_positions;
CREATE POLICY live_positions_participant ON public.live_positions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.live_sessions s WHERE s.id = session_id AND (app_private.can_access_booking(s.booking_id) OR app_private.is_admin())));

-- Marketing and settings.
DROP POLICY IF EXISTS campaigns_public_read ON public.campaigns;
CREATE POLICY campaigns_public_read ON public.campaigns FOR SELECT USING (status = 'ativa' OR app_private.is_admin());
DROP POLICY IF EXISTS campaigns_marketing_write ON public.campaigns;
CREATE POLICY campaigns_marketing_write ON public.campaigns FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']));
DROP POLICY IF EXISTS platform_settings_read ON public.platform_settings;
CREATE POLICY platform_settings_read ON public.platform_settings FOR SELECT USING (true);
DROP POLICY IF EXISTS platform_settings_super_write ON public.platform_settings;
CREATE POLICY platform_settings_super_write ON public.platform_settings FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin'])) WITH CHECK (app_private.is_admin_any(ARRAY['super_admin']));

-- Verification, consents and privacy.
DROP POLICY IF EXISTS verification_chef_admin ON public.verification_profiles;
CREATE POLICY verification_chef_admin ON public.verification_profiles FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));
DROP POLICY IF EXISTS consents_self_admin ON public.consents;
CREATE POLICY consents_self_admin ON public.consents FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));
DROP POLICY IF EXISTS data_exports_self_admin ON public.data_export_requests;
CREATE POLICY data_exports_self_admin ON public.data_export_requests FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));

-- Audit.
DROP POLICY IF EXISTS audit_admin_read ON public.audit_logs;
CREATE POLICY audit_admin_read ON public.audit_logs FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria','financeiro','operacoes']));
DROP POLICY IF EXISTS admin_audit_read ON public.admin_audit_logs;
CREATE POLICY admin_audit_read ON public.admin_audit_logs FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']));
DROP POLICY IF EXISTS audit_append ON public.audit_logs;
CREATE POLICY audit_append ON public.audit_logs FOR INSERT WITH CHECK (true);

-- Notifications.
DROP POLICY IF EXISTS notifications_owner ON public.notifications;
CREATE POLICY notifications_owner ON public.notifications FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','atendimento']));
DROP POLICY IF EXISTS notification_prefs_owner ON public.notification_preferences;
CREATE POLICY notification_prefs_owner ON public.notification_preferences FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin())
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin());
-- Remaining private child tables (default deny becomes explicit least privilege).
DROP POLICY IF EXISTS booking_items_access ON public.booking_items;
CREATE POLICY booking_items_access ON public.booking_items FOR ALL
  USING (app_private.can_access_booking(booking_id)) WITH CHECK (app_private.can_access_booking(booking_id));
DROP POLICY IF EXISTS proposal_items_access ON public.proposal_items;
CREATE POLICY proposal_items_access ON public.proposal_items FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.proposals p WHERE p.id = proposal_id AND (p.client_profile_id = app_private.current_profile_id() OR p.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS recurring_occurrences_access ON public.recurring_occurrences;
CREATE POLICY recurring_occurrences_access ON public.recurring_occurrences FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.recurring_plans rp WHERE rp.id = plan_id AND (rp.client_profile_id = app_private.current_profile_id() OR rp.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS conversation_participants_access ON public.conversation_participants;
CREATE POLICY conversation_participants_access ON public.conversation_participants FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin())
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin());
DROP POLICY IF EXISTS couriers_self_admin ON public.couriers;
CREATE POLICY couriers_self_admin ON public.couriers FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS delivery_assignments_courier ON public.delivery_assignments;
CREATE POLICY delivery_assignments_courier ON public.delivery_assignments FOR SELECT
  USING (
    courier_id IN (SELECT id FROM public.couriers WHERE profile_id = app_private.current_profile_id())
    OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento'])
    OR (booking_id IS NOT NULL AND app_private.can_access_booking(booking_id))
  );
DROP POLICY IF EXISTS delivery_attempts_access ON public.delivery_attempts;
CREATE POLICY delivery_attempts_access ON public.delivery_attempts FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.delivery_assignments da WHERE da.id = assignment_id AND (
    da.courier_id IN (SELECT id FROM public.couriers WHERE profile_id = app_private.current_profile_id())
    OR app_private.is_admin()
    OR (da.booking_id IS NOT NULL AND app_private.can_access_booking(da.booking_id))
  )));
DROP POLICY IF EXISTS inventory_lots_chef ON public.inventory_lots;
CREATE POLICY inventory_lots_chef ON public.inventory_lots FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS stock_movements_chef ON public.stock_movements;
CREATE POLICY stock_movements_chef ON public.stock_movements FOR ALL
  USING (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.inventory_items i WHERE i.id = item_id AND (i.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS waste_chef_admin ON public.waste_logs;
CREATE POLICY waste_chef_admin ON public.waste_logs FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS recipe_ingredients_access ON public.recipe_ingredients;
CREATE POLICY recipe_ingredients_access ON public.recipe_ingredients FOR ALL
  USING (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.recipes r WHERE r.id = recipe_id AND (r.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS equipment_chef_admin ON public.equipment;
CREATE POLICY equipment_chef_admin ON public.equipment FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS shopping_lists_chef ON public.shopping_lists;
CREATE POLICY shopping_lists_chef ON public.shopping_lists FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin())
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin());
DROP POLICY IF EXISTS shopping_items_access ON public.shopping_items;
CREATE POLICY shopping_items_access ON public.shopping_items FOR ALL
  USING (EXISTS (SELECT 1 FROM public.shopping_lists sl WHERE sl.id = list_id AND (sl.chef_id = app_private.current_chef_id() OR app_private.is_admin())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.shopping_lists sl WHERE sl.id = list_id AND (sl.chef_id = app_private.current_chef_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS gift_card_transactions_access ON public.gift_card_transactions;
CREATE POLICY gift_card_transactions_access ON public.gift_card_transactions FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.gift_cards gc WHERE gc.id = gift_card_id AND (gc.created_by = app_private.current_profile_id() OR app_private.is_admin())));
DROP POLICY IF EXISTS review_reports_moderation ON public.review_reports;
CREATE POLICY review_reports_moderation ON public.review_reports FOR ALL
  USING (reporter_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']))
  WITH CHECK (reporter_profile = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento']));
DROP POLICY IF EXISTS verification_docs_access ON public.verification_documents;
CREATE POLICY verification_docs_access ON public.verification_documents FOR ALL
  USING (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao','seguranca']))
  WITH CHECK (chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','verificacao']));
DROP POLICY IF EXISTS deletion_requests_self_admin ON public.account_deletion_requests;
CREATE POLICY deletion_requests_self_admin ON public.account_deletion_requests FOR ALL
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']))
  WITH CHECK (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','seguranca']));
DROP POLICY IF EXISTS settings_versions_admin ON public.platform_settings_versions;
CREATE POLICY settings_versions_admin ON public.platform_settings_versions FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria','operacoes']));
DROP POLICY IF EXISTS admin_actions_read ON public.admin_actions;
CREATE POLICY admin_actions_read ON public.admin_actions FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','seguranca','auditoria']));
DROP POLICY IF EXISTS admin_actions_append ON public.admin_actions;
CREATE POLICY admin_actions_append ON public.admin_actions FOR INSERT WITH CHECK (app_private.is_admin());
DROP POLICY IF EXISTS contracts_participant ON public.contracts;
CREATE POLICY contracts_participant ON public.contracts FOR SELECT
  USING (
    app_private.is_admin()
    OR EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.client_profile_id = app_private.current_profile_id())
    OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND app_private.can_access_booking(b.id))
    OR EXISTS (SELECT 1 FROM public.companies co JOIN public.company_users cu ON cu.company_id = co.id WHERE co.id = company_id AND cu.profile_id = app_private.current_profile_id())
  );
DROP POLICY IF EXISTS refunds_participant ON public.refunds;
CREATE POLICY refunds_participant ON public.refunds FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR EXISTS (SELECT 1 FROM public.bookings b WHERE b.id = booking_id AND app_private.can_access_booking(b.id)));
DROP POLICY IF EXISTS disputes_participant ON public.disputes;
CREATE POLICY disputes_participant ON public.disputes FOR SELECT
  USING (client_profile = app_private.current_profile_id() OR chef_id = app_private.current_chef_id() OR app_private.is_admin_any(ARRAY['super_admin','operacoes','atendimento','seguranca']));
DROP POLICY IF EXISTS withdrawals_admin ON public.withdrawals;
CREATE POLICY withdrawals_admin ON public.withdrawals FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','auditoria']) OR EXISTS (SELECT 1 FROM public.wallets w WHERE w.id = wallet_id AND w.owner_id = app_private.current_chef_id()::text));
DROP POLICY IF EXISTS commission_rules_read ON public.commission_rules;
CREATE POLICY commission_rules_read ON public.commission_rules FOR SELECT
  USING (app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes','auditoria']));
DROP POLICY IF EXISTS plans_public_read ON public.plans;
CREATE POLICY plans_public_read ON public.plans FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS subscriptions_owner_admin ON public.subscriptions;
CREATE POLICY subscriptions_owner_admin ON public.subscriptions FOR SELECT
  USING (profile_id = app_private.current_profile_id() OR app_private.is_admin_any(ARRAY['super_admin','financeiro','operacoes']));
DROP POLICY IF EXISTS featured_content_public ON public.featured_content;
CREATE POLICY featured_content_public ON public.featured_content FOR SELECT USING (active OR app_private.is_admin());
DROP POLICY IF EXISTS featured_content_admin_write ON public.featured_content;
CREATE POLICY featured_content_admin_write ON public.featured_content FOR ALL
  USING (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']))
  WITH CHECK (app_private.is_admin_any(ARRAY['super_admin','marketing','operacoes']));
-- END SHARED POLICIES

INSERT INTO public.schema_migrations (version, description)
VALUES ('0014', 'PostgreSQL generic RLS: helpers, default deny and resource policies')
ON CONFLICT (version) DO NOTHING;


-- ===== SECURITY HARDENING =====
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

-- ===== REFERENCE DATA =====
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
  ('66e834cc-3e84-5ad8-a4e5-395f49ea2e45', 'chef-em-casa', 'Chef em casa', 'Chef em casa', 'Chef particular preparando na sua cozinha.', 'restaurant-outline', true, true, 1),
  ('1714522d-1102-54fc-af14-6418b59a2566', 'churrasqueiro', 'Churrasqueiro', 'Churrasqueiro', 'Parrilla, fogo de chão e cortes.', 'flame-outline', true, true, 2),
  ('5e2d9e0a-5561-595a-911c-417eb114ad43', 'festas-e-eventos', 'Festas e eventos', 'Eventos', 'Aniversários, recepções e corporativos.', 'people-outline', true, true, 3),
  ('ddbf6320-21aa-5f27-89e0-148501950db6', 'jantar-romantico', 'Jantar romântico', 'Romântico', 'Menus a dois com serviço discreto.', 'heart-outline', true, true, 4),
  ('934c1d24-c1ac-5c29-9382-01620cde2967', 'refeicoes-da-semana', 'Refeições da semana', 'Da semana', 'Marmitas e cozinha residencial.', 'calendar-outline', true, true, 5),
  ('a46377c3-1c75-5e92-b293-1ee0022b3bbb', 'confeitaria', 'Confeitaria', 'Confeitaria', 'Bolos, sobremesas e pâtisserie.', 'ice-cream-outline', true, true, 6),
  ('3ca3915b-8b4a-595c-953c-90cd26141c74', 'outros-servicos', 'Outros serviços', 'Outros', 'Aulas, degustações e consultorias.', 'apps-outline', true, true, 7),
  ('e890fed4-d155-5a1e-bd3f-71eb17bd6f04', 'gastronomia-italiana', 'Cozinha Italiana', 'Italiana', 'Massas, risotos e forno.', 'restaurant-outline', false, true, 8),
  ('401579e3-f64f-5b58-9bee-e802ea502268', 'gastronomia-japonesa', 'Cozinha Japonesa', 'Japonesa', 'Sushi, sashimi e omakase.', 'fish-outline', false, true, 9),
  ('37a08699-b139-5d73-8bf1-295c62cf4659', 'gastronomia-brasileira', 'Cozinha Brasileira', 'Brasileira', 'Sabores regionais contemporâneos.', 'restaurant-outline', false, true, 10),
  ('7749275b-54c6-5c47-8e24-c98e0992a3fb', 'gastronomia-francesa', 'Cozinha Francesa', 'Francesa', 'Técnica clássica e menu empratado.', 'wine-outline', false, true, 11),
  ('19b8712e-78a7-5729-9ffe-e9c8c4ad52ba', 'alimentacao-saudavel', 'Alimentação Saudável', 'Saudável', 'Menus equilibrados e funcionais.', 'leaf-outline', false, true, 12),
  ('1652619f-75ff-514e-897c-3b8ae8cc074c', 'plant-based', 'Plant-Based', 'Vegano', 'Cozinha vegetal criativa.', 'leaf-outline', false, true, 13),
  ('8c0d80eb-3428-5fdf-b4e7-977aff848008', 'frutos-do-mar', 'Frutos do Mar', 'Frutos do mar', 'Peixes, crustáceos e ostras.', 'water-outline', false, true, 14),
  ('33647975-6a86-57cb-a78c-4a53952e9bf5', 'cozinha-afetiva', 'Cozinha Residencial', 'Residencial', 'Comida de família e afeto.', 'home-outline', false, true, 15)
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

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

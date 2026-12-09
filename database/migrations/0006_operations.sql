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

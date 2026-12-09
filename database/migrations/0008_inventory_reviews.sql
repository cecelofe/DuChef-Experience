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

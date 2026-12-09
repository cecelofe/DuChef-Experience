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

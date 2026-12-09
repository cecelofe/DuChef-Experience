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

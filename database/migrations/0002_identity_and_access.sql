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

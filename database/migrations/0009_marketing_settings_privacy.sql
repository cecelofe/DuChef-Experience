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

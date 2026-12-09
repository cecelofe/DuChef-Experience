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

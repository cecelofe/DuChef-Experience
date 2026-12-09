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

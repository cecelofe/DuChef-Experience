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

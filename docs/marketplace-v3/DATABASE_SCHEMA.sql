-- DuChef V3 — Smart Marketplace 360
-- Modelo Relacional PostgreSQL + Políticas RLS de Referência para Produção Futura
-- (Não executado contra banco de produção nesta fase demonstrativa)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Usuários e Permissões
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL CHECK (role IN ('client', 'pro', 'admin')),
  admin_role TEXT CHECK (admin_role IN ('super_admin', 'operacoes', 'financeiro', 'suporte_seguranca')),
  full_name TEXT NOT NULL,
  email TEXT UNIQUE NOT NULL,
  phone TEXT,
  city TEXT NOT NULL,
  neighborhood TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'ativo' CHECK (status IN ('ativo', 'inativo', 'anonimizado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 2. Profissionais
CREATE TABLE professionals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  display_name TEXT NOT NULL,
  specialty TEXT NOT NULL,
  bio TEXT NOT NULL,
  service_radius_km NUMERIC(5,2) NOT NULL DEFAULT 15,
  min_guests INTEGER NOT NULL DEFAULT 2,
  max_guests INTEGER NOT NULL DEFAULT 50,
  approval_status TEXT NOT NULL DEFAULT 'pending' CHECK (approval_status IN ('approved', 'pending', 'suspended')),
  commission_percent NUMERIC(5,2) NOT NULL DEFAULT 10.00,
  verified_dietary_tags TEXT[] NOT NULL DEFAULT '{}',
  bank_account_masked TEXT,
  terms_accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 3. Serviços e Cardápios
CREATE TABLE services_and_menus (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  modality_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price_per_guest_cents INTEGER NOT NULL CHECK (price_per_guest_cents >= 0),
  duration_hours NUMERIC(4,2) NOT NULL CHECK (duration_hours > 0),
  min_guests INTEGER NOT NULL DEFAULT 1,
  max_guests INTEGER NOT NULL DEFAULT 100,
  ingredients_json JSONB NOT NULL DEFAULT '[]',
  cross_contamination_risks TEXT[] NOT NULL DEFAULT '{}',
  storage_instructions TEXT,
  active BOOLEAN NOT NULL DEFAULT true
);

-- 4. Disponibilidade
CREATE TABLE availability_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  available_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_blocked BOOLEAN NOT NULL DEFAULT false,
  UNIQUE (professional_id, available_date, start_time)
);

-- 5. Reservas
CREATE TABLE bookings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  client_id UUID NOT NULL REFERENCES users(id),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  menu_id UUID REFERENCES services_and_menus(id),
  modality_id TEXT NOT NULL,
  flow_kind TEXT NOT NULL CHECK (flow_kind IN ('presencial', 'entrega')),
  booking_date DATE NOT NULL,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  prep_minutes INTEGER NOT NULL DEFAULT 60,
  travel_minutes INTEGER NOT NULL DEFAULT 30,
  guests INTEGER NOT NULL CHECK (guests > 0),
  address_encrypted TEXT NOT NULL,
  allergies TEXT[] NOT NULL DEFAULT '{}',
  dietary_notes TEXT NOT NULL DEFAULT '',
  dietary_confirmation_required BOOLEAN NOT NULL DEFAULT false,
  dietary_confirmed_by_chef BOOLEAN NOT NULL DEFAULT true,
  total_price_cents INTEGER NOT NULL CHECK (total_price_cents >= 0),
  chef_net_payout_cents INTEGER NOT NULL CHECK (chef_net_payout_cents >= 0),
  tip_cents INTEGER NOT NULL DEFAULT 0 CHECK (tip_cents >= 0),
  status TEXT NOT NULL,
  payment_status TEXT NOT NULL CHECK (payment_status IN ('pendente', 'simulado_pago', 'reembolsado_demo')),
  recurrence_plan_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 6. Propostas Comerciais
CREATE TABLE proposals (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  booking_id UUID REFERENCES bookings(id),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  client_id UUID NOT NULL REFERENCES users(id),
  menu_id UUID REFERENCES services_and_menus(id),
  modality_id TEXT NOT NULL,
  proposed_date DATE NOT NULL,
  proposed_time TIME NOT NULL,
  guests INTEGER NOT NULL CHECK (guests > 0),
  allergies TEXT[] NOT NULL DEFAULT '{}',
  estimated_total_cents INTEGER NOT NULL CHECK (estimated_total_cents >= 0),
  status TEXT NOT NULL CHECK (status IN ('solicitado', 'enviada', 'aceita', 'recusada')),
  accepted_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 7. Entregas
CREATE TABLE deliveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID UNIQUE NOT NULL REFERENCES bookings(id),
  fulfillment_mode TEXT NOT NULL CHECK (fulfillment_mode IN ('entrega_chef', 'entrega_parceiro_demo', 'retirada')),
  recipient_name TEXT NOT NULL,
  instructions TEXT,
  delivery_fee_cents INTEGER NOT NULL DEFAULT 0 CHECK (delivery_fee_cents >= 0),
  confirmation_code_hash TEXT NOT NULL,
  code_expires_at TIMESTAMPTZ NOT NULL,
  code_attempts INTEGER NOT NULL DEFAULT 0,
  proof_note TEXT,
  delivery_attempts JSONB NOT NULL DEFAULT '[]',
  delivered_at TIMESTAMPTZ
);

-- 8. Sessões de Rastreamento (DuChef Live)
CREATE TABLE tracking_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  modality TEXT NOT NULL CHECK (modality IN ('chef_a_caminho', 'entrega_refeicao', 'entrega_encomenda')),
  mode TEXT NOT NULL CHECK (mode IN ('demo', 'real_gps')),
  status TEXT NOT NULL CHECK (status IN ('ativa', 'pausada', 'encerrada')),
  last_latitude DOUBLE PRECISION,
  last_longitude DOUBLE PRECISION,
  last_updated_at TIMESTAMPTZ,
  retention_expires_at TIMESTAMPTZ NOT NULL,
  ended_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 9. Eventos de Localização (retenção limitada)
CREATE TABLE location_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES tracking_sessions(id) ON DELETE CASCADE,
  latitude DOUBLE PRECISION NOT NULL,
  longitude DOUBLE PRECISION NOT NULL,
  accuracy_meters NUMERIC(7,2),
  source TEXT NOT NULL CHECK (source IN ('demo', 'real_gps')),
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 10. Mensagens
CREATE TABLE messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  sender_id UUID NOT NULL REFERENCES users(id),
  recipient_id UUID NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL,
  body TEXT NOT NULL,
  delivery_state TEXT NOT NULL DEFAULT 'sent' CHECK (delivery_state IN ('sending', 'sent', 'failed')),
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 11. Pagamentos
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  idempotency_key TEXT UNIQUE NOT NULL,
  method TEXT NOT NULL,
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  status TEXT NOT NULL CHECK (status IN ('pendente', 'pago', 'estornado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 12. Transações Financeiras (Livro-Razão Imutável)
CREATE TABLE financial_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  booking_id UUID REFERENCES bookings(id),
  tx_type TEXT NOT NULL CHECK (tx_type IN ('credito', 'saque', 'assinatura', 'estorno', 'gorjeta', 'despesa_extra')),
  amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL,
  idempotency_key TEXT UNIQUE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 13. Repasses
CREATE TABLE payouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  gross_amount_cents INTEGER NOT NULL,
  commission_amount_cents INTEGER NOT NULL,
  net_amount_cents INTEGER NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('pendente', 'pago', 'estornado')),
  paid_at TIMESTAMPTZ
);

-- 14. Notificações
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  event_type TEXT NOT NULL,
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  route TEXT,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 15. Documentos de Verificação
CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  doc_type TEXT NOT NULL CHECK (doc_type IN ('identidade', 'cpf_cnpj', 'sanitario', 'certificado', 'comprovante_despesa')),
  label TEXT NOT NULL,
  storage_ref TEXT NOT NULL,
  review_status TEXT NOT NULL DEFAULT 'pendente' CHECK (review_status IN ('pendente', 'aprovado', 'reprovado')),
  reviewed_by UUID REFERENCES users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 16. Chamados de Suporte
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID REFERENCES bookings(id),
  requester_id UUID NOT NULL REFERENCES users(id),
  category TEXT NOT NULL,
  subject TEXT NOT NULL,
  priority TEXT NOT NULL CHECK (priority IN ('baixa', 'media', 'alta')),
  status TEXT NOT NULL CHECK (status IN ('aberto', 'em_analise', 'respondido', 'fechado')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 17. Disputas
CREATE TABLE disputes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID NOT NULL REFERENCES bookings(id),
  opened_by UUID NOT NULL REFERENCES users(id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents >= 0),
  reason TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('aberta', 'mediacao', 'resolvida')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 18. Avaliações
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id UUID UNIQUE NOT NULL REFERENCES bookings(id),
  client_id UUID NOT NULL REFERENCES users(id),
  professional_id UUID NOT NULL REFERENCES professionals(id),
  rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment TEXT NOT NULL,
  visible BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 19. Consentimentos (LGPD)
CREATE TABLE consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id),
  consent_key TEXT NOT NULL CHECK (consent_key IN ('termos_uso', 'politica_privacidade', 'localizacao_foreground', 'notificacoes')),
  granted BOOLEAN NOT NULL,
  version TEXT NOT NULL,
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 20. Logs de Auditoria
CREATE TABLE audit_logs (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  actor_id UUID REFERENCES users(id),
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Exemplo de Políticas Row Level Security (RLS) para Produção
ALTER TABLE bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE tracking_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY bookings_participant_select ON bookings
  FOR SELECT USING (
    auth.uid() = client_id
    OR auth.uid() IN (SELECT user_id FROM professionals WHERE id = professional_id)
  );

CREATE POLICY tracking_authorized_only ON tracking_sessions
  FOR SELECT USING (
    status = 'ativa'
    AND booking_id IN (
      SELECT id FROM bookings
      WHERE client_id = auth.uid()
         OR professional_id IN (SELECT id FROM professionals WHERE user_id = auth.uid())
    )
  );

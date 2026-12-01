/**
 * Production Service Contracts — DuChef V3 (Smart Marketplace 360)
 *
 * Contratos assíncronos tipados alinhados ao schema PostgreSQL em
 * docs/marketplace-v3/DATABASE_SCHEMA.sql para substituição futura da camada
 * demonstrativa local sem acoplar UI à infraestrutura.
 */

export interface ApiResult<T> {
  ok: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}

export interface TrackingServiceContract {
  startAuthorizedSession(input: {
    bookingId: string;
    actorUserId: string;
    mode: 'demo' | 'real_gps';
    modality: 'chef_a_caminho' | 'entrega_refeicao' | 'entrega_encomenda';
  }): Promise<ApiResult<{ sessionId: string; participantToken: string; retentionExpiresAt: string }>>;

  publishCoordinate(input: {
    sessionId: string;
    participantToken: string;
    latitude: number;
    longitude: number;
    accuracyMeters?: number;
    source: 'demo' | 'real_gps';
  }): Promise<ApiResult<{ recordedAt: string }>>;

  stopSession(input: {
    sessionId: string;
    actorUserId: string;
    reason: 'arrived' | 'delivered' | 'cancelled' | 'manual_stop';
  }): Promise<ApiResult<{ endedAt: string }>>;
}

export interface PaymentGatewayContract {
  createAuthorizedPayment(input: {
    bookingId: string;
    amountCents: number;
    tipCents?: number;
    method: 'pix' | 'card' | 'apple_pay';
    idempotencyKey: string;
  }): Promise<ApiResult<{ paymentId: string; status: 'pago' | 'pendente' }>>;

  requestRefund(input: {
    bookingId: string;
    paymentId: string;
    reason: string;
    idempotencyKey: string;
  }): Promise<ApiResult<{ refundId: string; status: 'estornado' }>>;
}

export interface PrivacyComplianceContract {
  exportUserPersonalData(userId: string): Promise<ApiResult<{ exportedAt: string; payloadJson: string }>>;
  recordConsent(input: {
    userId: string;
    consentKey: 'termos_uso' | 'politica_privacidade' | 'localizacao_foreground' | 'notificacoes';
    granted: boolean;
    version: string;
  }): Promise<ApiResult<{ recordedAt: string }>>;
  requestAccountAnonymization(userId: string, confirmationPhrase: string): Promise<ApiResult<{ completedAt: string }>>;
}

export interface AuditTrailContract {
  appendLog(input: {
    actorId: string;
    actorRole: 'client' | 'pro' | 'admin';
    action: string;
    entityType: string;
    entityId: string;
    metadata?: Record<string, unknown>;
  }): Promise<void>;
}

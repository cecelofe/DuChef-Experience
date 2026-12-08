import {
  Chef,
  LiveConnectionState,
  LiveCoordinate,
  LiveTrackingMode,
  UserRole,
} from '@/src/types/duchef';

/**
 * Provider contracts prepared for replacing the synthetic demo stack with real
 * services without rebuilding the UI. Every implementation must preserve the
 * integer-centavo financial rules and the explicit demo limitations.
 */

export interface ProviderResult<T> {
  ok: boolean;
  data?: T;
  error?: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  displayName: string;
  demo: boolean;
}

export interface AuthProvider {
  getSession(): Promise<ProviderResult<AuthSession | null>>;
  signInDemo(role: UserRole, displayName: string): Promise<ProviderResult<AuthSession>>;
  signOut(): Promise<ProviderResult<null>>;
}

export interface PaymentIntentInput {
  bookingId: string;
  amountCents: number;
  method: 'cartao_simulado' | 'pix_simulado' | 'apple_pay_simulado';
  idempotencyKey: string;
}

export interface PaymentReceipt {
  reference: string;
  status: 'simulated_paid' | 'declined';
  amountCents: number;
  demo: true;
}

export interface PaymentProvider {
  authorize(input: PaymentIntentInput): Promise<ProviderResult<PaymentReceipt>>;
  refund(reference: string, amountCents: number): Promise<ProviderResult<PaymentReceipt>>;
}

export interface MapRoute {
  origin: LiveCoordinate;
  destination: LiveCoordinate;
  waypoints: { latitude: number; longitude: number }[];
  illustrative: boolean;
  attribution: string;
}

export interface MapProvider {
  getRoute(input: { city: string; address: string; mode: LiveTrackingMode }): Promise<ProviderResult<MapRoute>>;
  attribution(): string;
}

export interface LocationPermission {
  status: 'granted' | 'denied' | 'unavailable';
  reason?: string;
}

export interface LocationWatch {
  stop: () => void;
}

export interface LocationProvider {
  requestPermission(): Promise<LocationPermission>;
  watch(handlers: {
    onCoordinate: (coord: LiveCoordinate) => void;
    onError: (message: string) => void;
  }): Promise<ProviderResult<LocationWatch>>;
}

export interface RealtimeConnection {
  connected: boolean;
  transport: 'sse' | 'none';
  error?: string;
}

export interface RealtimeProvider {
  isConfigured(): boolean;
  connect(sessionId: string, viewerToken: string): Promise<ProviderResult<RealtimeConnection>>;
  onCoordinate(handler: (coord: LiveCoordinate) => void): () => void;
  onState(handler: (state: LiveConnectionState) => void): () => void;
  disconnect(): void;
}

export interface NotificationPayload {
  title: string;
  body: string;
  audience: 'client' | 'pro' | 'admin';
  route?: string;
}

export interface NotificationProvider {
  notify(payload: NotificationPayload): Promise<ProviderResult<{ id: string; delivered: boolean }>>;
}

export interface StorageProvider {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
  remove(key: string): Promise<void>;
}

export interface AIRecommendationInput {
  city: string;
  budgetPerGuest: number;
  guests: number;
  restrictions: string[];
}

export interface AISuggestion {
  chefId: string;
  reason: string;
  matchScore: number;
}

export interface AIProvider {
  recommendChefs(input: AIRecommendationInput, chefs: Chef[]): Promise<ProviderResult<AISuggestion[]>>;
}

export interface DataProvider<T> {
  list(): Promise<ProviderResult<T[]>>;
  getById(id: string): Promise<ProviderResult<T | null>>;
}

export interface DemoDataProvider {
  chefs: DataProvider<Chef>;
  label: string;
}

export interface ProviderBundle {
  mode: 'demo' | 'api';
  auth: AuthProvider;
  payment: PaymentProvider;
  map: MapProvider;
  location: LocationProvider;
  realtime: RealtimeProvider;
  notifications: NotificationProvider;
  storage: StorageProvider;
  ai: AIProvider;
  data: DemoDataProvider;
}

export class ProviderNotConfiguredError extends Error {
  constructor(provider: string) {
    super(
      `${provider} real não está configurado neste ambiente. Use o provider demonstrativo ou configure as credenciais de integração.`
    );
    this.name = 'ProviderNotConfiguredError';
  }
}

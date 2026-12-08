import AsyncStorage from '@react-native-async-storage/async-storage';
import { CHEFS } from '@/src/data/chefs';
import { createAuditLogEntry } from '@/src/services/privacyAndAudit';
import {
  buildRouteWaypoints,
  getCityAnchorCoordinates,
  resolveIllustrativeDestination,
  validateLiveCoordinate,
} from '@/src/services/live/geo';
import {
  isLiveRelayConfigured,
  subscribeLiveRelayStream,
} from '@/src/services/live/realtimeTransport';
import {
  AISuggestion,
  AuthProvider,
  AuthSession,
  DataProvider,
  DemoDataProvider,
  LocationProvider,
  MapProvider,
  NotificationProvider,
  PaymentProvider,
  ProviderBundle,
  ProviderResult,
  RealtimeProvider,
  StorageProvider,
} from '@/src/providers/contracts';
import { Chef, LiveConnectionState, LiveCoordinate, UserRole } from '@/src/types/duchef';

const demoReceipts = new Map<string, { reference: string; amountCents: number }>();
const auditTrail = [createAuditLogEntry({
  actorRole: 'client',
  action: 'DEMO_PROVIDERS_BOOTSTRAPPED',
  entityType: 'environment',
  entityId: 'demo',
  summary: 'Providers demonstrativos inicializados; nenhuma integração real ativa.',
})];

const demoAuth: AuthProvider = {
  async getSession(): Promise<ProviderResult<AuthSession | null>> {
    return { ok: true, data: null };
  },
  async signInDemo(role: UserRole, displayName: string): Promise<ProviderResult<AuthSession>> {
    if (!displayName.trim()) return { ok: false, error: 'Nome de exibição obrigatório.' };
    return {
      ok: true,
      data: { userId: `demo-${role}`, role, displayName: displayName.trim(), demo: true },
    };
  },
  async signOut(): Promise<ProviderResult<null>> {
    return { ok: true, data: null };
  },
};

const demoPayment: PaymentProvider = {
  async authorize(input) {
    if (!Number.isInteger(input.amountCents) || input.amountCents <= 0) {
      return { ok: false, error: 'Valor em centavos inválido.' };
    }
    if (!input.idempotencyKey.trim()) {
      return { ok: false, error: 'Chave de idempotência obrigatória.' };
    }
    const existing = demoReceipts.get(input.idempotencyKey);
    if (existing) {
      return {
        ok: true,
        data: {
          reference: existing.reference,
          status: 'simulated_paid',
          amountCents: existing.amountCents,
          demo: true,
        },
      };
    }
    const receipt = {
      reference: `SIM-${Date.now()}-${demoReceipts.size + 1}`,
      amountCents: input.amountCents,
    };
    demoReceipts.set(input.idempotencyKey, receipt);
    auditTrail.unshift(
      createAuditLogEntry({
        actorRole: 'client',
        action: 'PAYMENT_SIMULATED_PROVIDER',
        entityType: 'booking',
        entityId: input.bookingId,
        summary: `Pagamento demo autorizado: ${input.amountCents} centavos (${input.method}).`,
      })
    );
    return {
      ok: true,
      data: { ...receipt, status: 'simulated_paid', demo: true },
    };
  },
  async refund(reference, amountCents) {
    const found = Array.from(demoReceipts.values()).find((item) => item.reference === reference);
    if (!found) return { ok: false, error: 'Referência simulada não encontrada.' };
    if (!Number.isInteger(amountCents) || amountCents <= 0 || amountCents > found.amountCents) {
      return { ok: false, error: 'Valor de estorno inválido.' };
    }
    auditTrail.unshift(
      createAuditLogEntry({
        actorRole: 'admin',
        action: 'PAYMENT_SIMULATED_REFUND',
        entityType: 'payment',
        entityId: reference,
        summary: `Estorno demo de ${amountCents} centavos.`,
      })
    );
    return {
      ok: true,
      data: { reference: `${reference}-REFUND`, status: 'simulated_paid', amountCents, demo: true },
    };
  },
};

const demoMap: MapProvider = {
  async getRoute({ city, address }) {
    const anchors = getCityAnchorCoordinates(city);
    const now = Date.now();
    const origin: LiveCoordinate = { ...anchors.origin, timestamp: now, source: 'demo' };
    const destination: LiveCoordinate = {
      ...resolveIllustrativeDestination(city, address),
      timestamp: now,
      source: 'demo',
    };
    return {
      ok: true,
      data: {
        origin,
        destination,
        waypoints: buildRouteWaypoints(origin, destination),
        illustrative: true,
        attribution: '© OpenStreetMap contributors (base ilustrativa)',
      },
    };
  },
  attribution() {
    return '© OpenStreetMap contributors (base ilustrativa)';
  },
};

const demoLocation: LocationProvider = {
  async requestPermission() {
    const { requestForegroundLocationAccess } = await import('@/src/services/live/locationAdapter');
    const result = await requestForegroundLocationAccess();
    return result.status === 'granted'
      ? { status: 'granted' }
      : { status: result.status, reason: result.reason };
  },
  async watch(handlers) {
    // Loaded lazily so Node-based contract tests never pull native Expo modules.
    const { startForegroundGpsWatch } = await import('@/src/services/live/locationAdapter');
    const handle = await startForegroundGpsWatch({
      onCoordinate: (coord) => {
        const validation = validateLiveCoordinate(coord);
        if (validation.ok) handlers.onCoordinate(validation.coordinate);
      },
      onError: (_code, message) => handlers.onError(message),
    });
    return handle
      ? { ok: true, data: handle }
      : { ok: false, error: 'Não foi possível iniciar o GPS em primeiro plano.' };
  },
};

let realtimeUnsubscribe: (() => void) | null = null;

const demoRealtime: RealtimeProvider = {
  isConfigured() {
    return isLiveRelayConfigured();
  },
  async connect() {
    if (!isLiveRelayConfigured()) {
      return {
        ok: true,
        data: { connected: false, transport: 'none', error: 'Relay local não configurado (demo).' },
      };
    }
    return { ok: true, data: { connected: true, transport: 'sse' } };
  },
  onCoordinate(_handler: (coord: LiveCoordinate) => void) {
    // Subscriptions are wired by `subscribeDemoRealtime` with a session/token.
    return () => {};
  },
  onState(_handler: (state: LiveConnectionState) => void) {
    return () => {};
  },
  disconnect() {
    realtimeUnsubscribe?.();
    realtimeUnsubscribe = null;
  },
};

/** Helper used by screens that need a scoped SSE subscription. */
export function subscribeDemoRealtime(
  sessionId: string,
  viewerToken: string,
  handlers: {
    onCoordinate: (coord: LiveCoordinate) => void;
    onConnectionChange: (state: LiveConnectionState) => void;
  }
) {
  realtimeUnsubscribe?.();
  realtimeUnsubscribe = subscribeLiveRelayStream(sessionId, viewerToken, handlers);
  return realtimeUnsubscribe;
}

const demoNotifications: NotificationProvider = {
  async notify(payload) {
    if (!payload.title.trim() || !payload.body.trim()) {
      return { ok: false, error: 'Título e corpo são obrigatórios.' };
    }
    return { ok: true, data: { id: `notif-${Date.now()}`, delivered: false } };
  },
};

const demoStorage: StorageProvider = {
  get: (key) => AsyncStorage.getItem(key).catch(() => null),
  set: (key, value) => AsyncStorage.setItem(key, value).catch(() => {}),
  remove: (key) => AsyncStorage.removeItem(key).catch(() => {}),
};

const demoAI = {
  async recommendChefs(input: {
    city: string;
    budgetPerGuest: number;
    guests: number;
    restrictions: string[];
  }, chefs: Chef[]): Promise<ProviderResult<AISuggestion[]>> {
    const budget = Number.isFinite(input.budgetPerGuest) ? Math.max(0, input.budgetPerGuest) : 0;
    if (budget <= 0) return { ok: false, error: 'Informe um orçamento positivo por pessoa.' };
    const suggestions: AISuggestion[] = chefs
      .filter((chef) => chef.approvalStatus === 'approved')
      .map((chef) => {
        const tags = new Set([...chef.verifiedDietaryTags, ...chef.menus.flatMap((m) => m.dietaryTags)]);
        const missing = input.restrictions.filter((tag) => !tags.has(tag));
        let score = 0;
        if (chef.city === input.city) score += 30;
        if (chef.startingPrice <= budget) score += 35;
        else score -= 25;
        if (chef.maxGuests >= input.guests) score += 15;
        score += Math.round(chef.rating * 4);
        score -= missing.length * 20;
        return {
          chef,
          suggestion: {
            chefId: chef.id,
            matchScore: Math.max(0, Math.min(100, score)),
            reason: missing.length
              ? `Compatível parcialmente; confirme ${missing.join(', ')} diretamente com o chef.`
              : chef.startingPrice <= budget
                ? 'Dentro do orçamento e com tags alimentares declaradas.'
                : 'Acima do orçamento informado; considere ajustar convidados ou menu.',
          },
        };
      })
      .sort((a, b) => b.suggestion.matchScore - a.suggestion.matchScore)
      .slice(0, 6)
      .map((item) => item.suggestion);
    return { ok: true, data: suggestions };
  },
};

function createDataProvider<T extends { id: string }>(items: T[]): DataProvider<T> {
  return {
    async list() {
      return { ok: true, data: [...items] };
    },
    async getById(id: string) {
      return { ok: true, data: items.find((item) => item.id === id) ?? null };
    },
  };
}

const demoData: DemoDataProvider = {
  label: 'Base sintética determinística DuChef V3.5',
  chefs: createDataProvider(CHEFS),
};

export const demoProviders: ProviderBundle = {
  mode: 'demo',
  auth: demoAuth,
  payment: demoPayment,
  map: demoMap,
  location: demoLocation,
  realtime: demoRealtime,
  notifications: demoNotifications,
  storage: demoStorage,
  ai: demoAI,
  data: demoData,
};

export function getDemoAuditTrail() {
  return [...auditTrail];
}

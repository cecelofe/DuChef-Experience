import { validateLiveCoordinate } from '@/src/services/live/geo';
import { LiveConnectionState, LiveCoordinate } from '@/src/types/duchef';

export interface LiveRelayConfig {
  baseUrl?: string;
}

/**
 * The relay is OPTIONAL local demo infrastructure. It stays disabled unless an
 * explicit `EXPO_PUBLIC_DUCHEF_LIVE_RELAY` URL is provided at build time — there
 * is no hardcoded localhost fallback in production builds.
 */
function resolveRelayBaseUrl(config?: LiveRelayConfig): string | null {
  const envUrl =
    typeof process !== 'undefined' ? process.env?.EXPO_PUBLIC_DUCHEF_LIVE_RELAY : undefined;
  const baseUrl = config?.baseUrl ?? envUrl;
  if (!baseUrl || typeof baseUrl !== 'string') return null;
  if (!/^https?:\/\//i.test(baseUrl)) return null;
  return baseUrl.replace(/\/+$/, '');
}

export function isLiveRelayConfigured(config?: LiveRelayConfig): boolean {
  return Boolean(resolveRelayBaseUrl(config));
}

export function getLiveRelayBaseUrl(config?: LiveRelayConfig): string | null {
  return resolveRelayBaseUrl(config);
}

/**
 * Publish a coordinate update with the publisher-only credential. Viewers cannot
 * write to the relay: the server separates viewer/publisher tokens.
 */
export async function publishToLiveRelay(
  sessionId: string,
  publisherToken: string,
  coordinate: LiveCoordinate,
  config?: LiveRelayConfig
): Promise<{ delivered: boolean; error?: string }> {
  const baseUrl = resolveRelayBaseUrl(config);
  if (!baseUrl) return { delivered: false, error: 'Relay local não configurado (demonstração).' };
  if (!publisherToken.trim()) return { delivered: false, error: 'Token de publicação ausente.' };
  const validation = validateLiveCoordinate(coordinate);
  if (!validation.ok) return { delivered: false, error: validation.error };
  try {
    const res = await fetch(`${baseUrl}/sessions/${encodeURIComponent(sessionId)}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-duchef-live-token': publisherToken,
      },
      body: JSON.stringify(validation.coordinate),
    });
    if (!res.ok) return { delivered: false, error: `Relay HTTP ${res.status}` };
    return { delivered: true };
  } catch {
    return { delivered: false, error: 'Relay local indisponível (usando estado local).' };
  }
}

export async function createRelaySession(
  input: {
    sessionId: string;
    bookingId: string;
    publisherToken: string;
    viewerToken: string;
  },
  config?: LiveRelayConfig
): Promise<{ ok: boolean; error?: string }> {
  const baseUrl = resolveRelayBaseUrl(config);
  if (!baseUrl) return { ok: false, error: 'Relay local não configurado.' };
  if (
    !input.sessionId ||
    !input.bookingId ||
    !input.publisherToken ||
    !input.viewerToken ||
    input.publisherToken === input.viewerToken
  ) {
    return { ok: false, error: 'Sessão inválida: tokens de publicação e leitura devem ser distintos.' };
  }
  try {
    const res = await fetch(`${baseUrl}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    // 409 means the session already exists on the relay with the same id. For the
    // local demo that is a harmless "already registered" outcome, not a takeover.
    if (res.status === 409) return { ok: true };
    if (!res.ok) return { ok: false, error: `Relay HTTP ${res.status}` };
    return { ok: true };
  } catch {
    return { ok: false, error: 'Relay local indisponível.' };
  }
}

export async function stopRelaySession(
  sessionId: string,
  publisherToken: string,
  config?: LiveRelayConfig
): Promise<{ ok: boolean }> {
  const baseUrl = resolveRelayBaseUrl(config);
  if (!baseUrl || !publisherToken.trim()) return { ok: false };
  try {
    const res = await fetch(`${baseUrl}/sessions/${encodeURIComponent(sessionId)}/stop`, {
      method: 'POST',
      headers: { 'x-duchef-live-token': publisherToken },
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

/**
 * Subscribe to live SSE updates with the viewer-only credential. Demo sessions
 * never open this stream because the relay stays disabled by default.
 */
export function subscribeLiveRelayStream(
  sessionId: string,
  viewerToken: string,
  handlers: {
    onCoordinate: (coord: LiveCoordinate) => void;
    onConnectionChange: (state: LiveConnectionState) => void;
    onStopped?: () => void;
  },
  config?: LiveRelayConfig
): () => void {
  const baseUrl = resolveRelayBaseUrl(config);
  if (!baseUrl || typeof EventSource === 'undefined' || !viewerToken.trim()) {
    return () => {};
  }
  const url = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}/stream?token=${encodeURIComponent(
    viewerToken
  )}`;
  const es = new EventSource(url);

  es.onopen = () => handlers.onConnectionChange('connected');
  es.addEventListener('location', (ev) => {
    try {
      const parsed = JSON.parse((ev as MessageEvent).data) as LiveCoordinate;
      const validation = validateLiveCoordinate(parsed);
      if (validation.ok) {
        handlers.onCoordinate(validation.coordinate);
        handlers.onConnectionChange('connected');
      }
    } catch {
      // Malformed packets are ignored rather than trusted.
    }
  });
  es.addEventListener('stopped', () => {
    handlers.onConnectionChange('offline');
    handlers.onStopped?.();
    es.close();
  });
  es.onerror = () => {
    handlers.onConnectionChange('reconnecting');
  };

  return () => {
    es.close();
  };
}

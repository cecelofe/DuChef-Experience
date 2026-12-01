import { LiveConnectionState, LiveCoordinate } from '@/src/types/duchef';

export interface LiveRelayConfig {
  baseUrl?: string;
}

const DEFAULT_RELAY_URL = 'http://127.0.0.1:8091';

/**
 * Publish a coordinate update to the optional isolated local DuChef Live SSE relay.
 * Returns { delivered: false } cleanly when offline/unavailable without throwing unhandled errors.
 */
export async function publishToLiveRelay(
  sessionId: string,
  token: string,
  coordinate: LiveCoordinate,
  config?: LiveRelayConfig
): Promise<{ delivered: boolean; error?: string }> {
  const baseUrl = config?.baseUrl ?? DEFAULT_RELAY_URL;
  try {
    const res = await fetch(`${baseUrl}/sessions/${encodeURIComponent(sessionId)}/location`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-duchef-live-token': token,
      },
      body: JSON.stringify(coordinate),
    });
    if (!res.ok) {
      return { delivered: false, error: `Relay HTTP ${res.status}` };
    }
    return { delivered: true };
  } catch {
    return { delivered: false, error: 'Relay local indisponível (usando estado local).' };
  }
}

export async function createRelaySession(
  input: { sessionId: string; token: string; bookingId: string },
  config?: LiveRelayConfig
): Promise<{ ok: boolean }> {
  const baseUrl = config?.baseUrl ?? DEFAULT_RELAY_URL;
  try {
    const res = await fetch(`${baseUrl}/sessions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

export async function stopRelaySession(
  sessionId: string,
  token: string,
  config?: LiveRelayConfig
): Promise<{ ok: boolean }> {
  const baseUrl = config?.baseUrl ?? DEFAULT_RELAY_URL;
  try {
    const res = await fetch(`${baseUrl}/sessions/${encodeURIComponent(sessionId)}/stop`, {
      method: 'POST',
      headers: { 'x-duchef-live-token': token },
    });
    return { ok: res.ok };
  } catch {
    return { ok: false };
  }
}

/**
 * Subscribe to live SSE updates when running on Web / EventSource-capable runtime.
 */
export function subscribeLiveRelayStream(
  sessionId: string,
  token: string,
  handlers: {
    onCoordinate: (coord: LiveCoordinate) => void;
    onConnectionChange: (state: LiveConnectionState) => void;
    onStopped?: () => void;
  },
  config?: LiveRelayConfig
): () => void {
  if (typeof EventSource === 'undefined') {
    return () => {};
  }
  const baseUrl = config?.baseUrl ?? DEFAULT_RELAY_URL;
  const url = `${baseUrl}/sessions/${encodeURIComponent(sessionId)}/stream?token=${encodeURIComponent(token)}`;
  const es = new EventSource(url);

  es.onopen = () => handlers.onConnectionChange('connected');
  es.addEventListener('location', (ev) => {
    try {
      const parsed = JSON.parse((ev as MessageEvent).data) as LiveCoordinate;
      handlers.onCoordinate(parsed);
      handlers.onConnectionChange('connected');
    } catch {
      // ignore malformed packet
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

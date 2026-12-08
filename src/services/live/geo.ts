import { LiveCoordinate } from '@/src/types/duchef';

/** Real great-circle distance in kilometers via Haversine formula. */
export function haversineDistanceKm(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number {
  const R = 6371;
  const dLat = ((b.latitude - a.latitude) * Math.PI) / 180;
  const dLon = ((b.longitude - a.longitude) * Math.PI) / 180;
  const lat1 = (a.latitude * Math.PI) / 180;
  const lat2 = (b.latitude * Math.PI) / 180;
  const sinLat = Math.sin(dLat / 2);
  const sinLon = Math.sin(dLon / 2);
  const h = sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLon * sinLon;
  const km = 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Number(km.toFixed(2));
}

/** Approximate urban ETA without external routing/traffic provider (clearly marked approximate). */
export function estimateApproximateEtaMinutes(distanceKm: number, averageUrbanKmh = 24): number {
  if (!Number.isFinite(distanceKm) || distanceKm <= 0) return 1;
  const mins = Math.ceil((distanceKm / Math.max(8, averageUrbanKmh)) * 60);
  return Math.max(1, mins);
}

/** Build deterministic intermediate route waypoints between origin and destination. */
export function buildRouteWaypoints(
  origin: { latitude: number; longitude: number },
  destination: { latitude: number; longitude: number },
  segments = 6
): { latitude: number; longitude: number }[] {
  const pts: { latitude: number; longitude: number }[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const curve = Math.sin(t * Math.PI) * 0.0022;
    pts.push({
      latitude: Number((origin.latitude + (destination.latitude - origin.latitude) * t + curve).toFixed(6)),
      longitude: Number((origin.longitude + (destination.longitude - origin.longitude) * t - curve * 0.7).toFixed(6)),
    });
  }
  return pts;
}

/** Interpolate coordinate along route waypoints for progress in [0, 1]. */
export function interpolateAlongWaypoints(
  waypoints: { latitude: number; longitude: number }[],
  progress: number
): { latitude: number; longitude: number } {
  if (waypoints.length === 0) return { latitude: -23.5642, longitude: -46.6685 };
  if (waypoints.length === 1) return waypoints[0];
  const clamped = Math.max(0, Math.min(1, progress));
  const scaled = clamped * (waypoints.length - 1);
  const idx = Math.min(waypoints.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = waypoints[idx];
  const b = waypoints[idx + 1];
  return {
    latitude: Number((a.latitude + (b.latitude - a.latitude) * frac).toFixed(6)),
    longitude: Number((a.longitude + (b.longitude - a.longitude) * frac).toFixed(6)),
  };
}

/** Return true if coordinate timestamp is older than thresholdMs relative to nowMs. */
export function isLocationStale(
  coord: Pick<LiveCoordinate, 'timestamp'> | undefined,
  nowMs: number = Date.now(),
  thresholdMs = 90_000
): boolean {
  if (!coord || !Number.isFinite(coord.timestamp)) return true;
  return nowMs - coord.timestamp > thresholdMs;
}

/** Mask residential street number when user is not authorized or session is ended. */
export function maskResidentialAddress(address: string, authorized: boolean): string {
  if (authorized) return address;
  const parts = address.split('·');
  if (parts.length > 1) {
    return `Região: ${parts.slice(1).join('·').trim()} (endereço completo protegido)`;
  }
  return 'Endereço residencial protegido até autorização do atendimento';
}

/** Validate every incoming coordinate before it can update a live session or the relay. */
export function validateLiveCoordinate(
  candidate: unknown,
  nowMs: number = Date.now()
): { ok: true; coordinate: LiveCoordinate } | { ok: false; error: string } {
  if (!candidate || typeof candidate !== 'object') {
    return { ok: false, error: 'Coordenada inválida.' };
  }
  const value = candidate as Partial<LiveCoordinate>;
  if (typeof value.latitude !== 'number' || !Number.isFinite(value.latitude)) {
    return { ok: false, error: 'Latitude inválida.' };
  }
  if (typeof value.longitude !== 'number' || !Number.isFinite(value.longitude)) {
    return { ok: false, error: 'Longitude inválida.' };
  }
  if (value.latitude < -90 || value.latitude > 90) {
    return { ok: false, error: 'Latitude fora do intervalo permitido (-90 a 90).' };
  }
  if (value.longitude < -180 || value.longitude > 180) {
    return { ok: false, error: 'Longitude fora do intervalo permitido (-180 a 180).' };
  }
  const timestamp = typeof value.timestamp === 'number' ? value.timestamp : nowMs;
  if (!Number.isFinite(timestamp) || timestamp < 0) {
    return { ok: false, error: 'Timestamp inválido.' };
  }
  if (timestamp > nowMs + 5 * 60_000) {
    return { ok: false, error: 'Timestamp no futuro não é aceito.' };
  }
  const accuracyMeters =
    typeof value.accuracyMeters === 'number' && Number.isFinite(value.accuracyMeters) && value.accuracyMeters >= 0
      ? value.accuracyMeters
      : undefined;
  return {
    ok: true,
    coordinate: {
      latitude: Number(value.latitude.toFixed(6)),
      longitude: Number(value.longitude.toFixed(6)),
      accuracyMeters,
      timestamp,
      source: value.source === 'real_gps' ? 'real_gps' : 'demo',
    },
  };
}

/**
 * Deterministic illustrative destination derived from the client address around
 * the city anchor. Never claims to be a geocoded real address; the UI labels it.
 */
export function resolveIllustrativeDestination(
  city: string,
  address: string
): { latitude: number; longitude: number } {
  const anchors = getCityAnchorCoordinates(city);
  let hash = 0;
  for (let i = 0; i < address.length; i += 1) {
    hash = (hash * 31 + address.charCodeAt(i)) % 100000;
  }
  const latOffset = ((hash % 41) - 20) / 2000; // ±0.010
  const lonOffset = ((Math.floor(hash / 41) % 41) - 20) / 2000;
  return {
    latitude: Number((anchors.destination.latitude + latOffset).toFixed(6)),
    longitude: Number((anchors.destination.longitude + lonOffset).toFixed(6)),
  };
}

/** Default urban anchors for demo map projection when GPS coordinates are not yet persisted. */
export function getCityAnchorCoordinates(city: string): {
  origin: { latitude: number; longitude: number };
  destination: { latitude: number; longitude: number };
} {
  const lower = city.toLowerCase();
  if (lower.includes('rio')) {
    return {
      origin: { latitude: -22.9711, longitude: -43.1822 },
      destination: { latitude: -22.9846, longitude: -43.2232 },
    };
  }
  if (lower.includes('belo horizonte')) {
    return {
      origin: { latitude: -19.9321, longitude: -43.9386 },
      destination: { latitude: -19.9218, longitude: -43.9491 },
    };
  }
  // São Paulo (Jardins / Pinheiros / Moema)
  return {
    origin: { latitude: -23.5882, longitude: -46.6631 },
    destination: { latitude: -23.5634, longitude: -46.6689 },
  };
}

export function formatApproximateArrivalClock(etaMinutes: number, nowDate = new Date()): string {
  const target = new Date(nowDate.getTime() + Math.max(1, etaMinutes) * 60_000);
  const hh = String(target.getHours()).padStart(2, '0');
  const mm = String(target.getMinutes()).padStart(2, '0');
  return `~${hh}:${mm}`;
}

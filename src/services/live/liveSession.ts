import { generateUniqueId } from '@/src/services/bookingRules';
import {
  buildRouteWaypoints,
  estimateApproximateEtaMinutes,
  formatApproximateArrivalClock,
  getCityAnchorCoordinates,
  haversineDistanceKm,
  interpolateAlongWaypoints,
  maskResidentialAddress,
  resolveIllustrativeDestination,
  validateLiveCoordinate,
} from '@/src/services/live/geo';
import { getModalityRule } from '@/src/services/modalities';
import {
  Booking,
  Chef,
  LiveCoordinate,
  LiveTrackingMode,
  LiveTrackingSession,
} from '@/src/types/duchef';

const ACTIVE_LIVE_STATUSES = new Set([
  'pago_simulado',
  'preparo',
  'embalando',
  'saiu_entrega',
  'a_caminho',
  'chegou',
  'em_andamento',
]);

export function canStartLiveTracking(booking: Booking): { ok: boolean; reason?: string } {
  if (booking.status === 'cancelado' || booking.status === 'concluido' || booking.status === 'entregue') {
    return { ok: false, reason: 'Rastreamento encerrado para serviços concluídos ou cancelados.' };
  }
  if (!ACTIVE_LIVE_STATUSES.has(booking.status)) {
    return {
      ok: false,
      reason: 'Compartilhamento de localização permitido somente após confirmação e pagamento autorizado do serviço.',
    };
  }
  return { ok: true };
}

export function canAccessLiveSession(
  session: LiveTrackingSession,
  actorNameOrId: string,
  role: 'client' | 'pro' | 'admin'
): boolean {
  if (role === 'admin') return session.status === 'ativa';
  return session.participantIds.includes(actorNameOrId);
}

export function createLiveSessionForBooking(params: {
  booking: Booking;
  chef?: Chef;
  mode: LiveTrackingMode;
  nowMs?: number;
}): { ok: true; session: LiveTrackingSession } | { ok: false; error: string } {
  const { booking, chef, mode, nowMs = Date.now() } = params;
  const auth = canStartLiveTracking(booking);
  if (!auth.ok) return { ok: false, error: auth.reason ?? 'Não autorizado.' };

  const anchors = getCityAnchorCoordinates(chef?.city ?? 'São Paulo');
  const origin: LiveCoordinate = {
    ...anchors.origin,
    timestamp: nowMs,
    source: 'demo',
  };
  // Destination is derived deterministically from the demo address around the city
  // anchor. It is illustrative; real geocoding is a documented production dependency.
  const destination: LiveCoordinate = {
    ...resolveIllustrativeDestination(chef?.city ?? 'São Paulo', booking.address),
    timestamp: nowMs,
    source: 'demo',
  };
  const waypoints = buildRouteWaypoints(origin, destination);
  const distKm = haversineDistanceKm(origin, destination);
  const eta = estimateApproximateEtaMinutes(distKm);
  const modRule = getModalityRule(booking.modalityId);
  const awaitingFirstFix = mode === 'real_gps';

  const retentionHours = 24;
  const session: LiveTrackingSession = {
    id: generateUniqueId('live'),
    bookingId: booking.id,
    bookingCode: booking.code,
    chefId: booking.chefId,
    clientName: booking.clientName,
    modality: modRule.liveModality,
    mode,
    status: 'ativa',
    connectionState: awaitingFirstFix ? 'reconnecting' : 'connected',
    accessToken: generateUniqueId('viewer-tok'),
    publisherToken: generateUniqueId('publisher-tok'),
    participantIds: [booking.chefId, booking.clientName],
    origin,
    destination,
    destinationLabel: maskResidentialAddress(booking.address, true),
    // For real GPS we deliberately do NOT present the illustrative anchor as a
    // live position; the UI hides the marker until a genuine fix arrives.
    currentPosition: origin,
    routeWaypoints: waypoints,
    demoProgress: 0,
    distanceRemainingKm: distKm,
    etaMinutes: eta,
    etaApproximate: true,
    estimatedArrivalClock: formatApproximateArrivalClock(eta, new Date(nowMs)),
    lastUpdatedAt: nowMs,
    staleThresholdMs: 90_000,
    retentionExpiresAt: new Date(nowMs + retentionHours * 3600_000).toISOString(),
    mapIllustrative: true,
    gpsAwaitingFirstFix: awaitingFirstFix,
  };

  return { ok: true, session };
}

export function advanceDemoLiveSession(
  session: LiveTrackingSession,
  stepDelta = 0.16,
  nowMs: number = Date.now()
): LiveTrackingSession {
  // Demo progression must never overwrite/impersonate an authorized real GPS session.
  if (session.status !== 'ativa' || session.mode !== 'demo') return session;
  const nextProgress = Math.min(1, Math.max(0, Number((session.demoProgress + stepDelta).toFixed(2))));
  const pt = interpolateAlongWaypoints(session.routeWaypoints, nextProgress);
  const distKm = haversineDistanceKm(pt, session.destination);
  const eta = Math.max(1, estimateApproximateEtaMinutes(distKm) + (session.delayMinutes ?? 0));
  return {
    ...session,
    mode: 'demo',
    demoProgress: nextProgress,
    connectionState: 'connected',
    currentPosition: {
      latitude: pt.latitude,
      longitude: pt.longitude,
      timestamp: nowMs,
      source: 'demo',
    },
    distanceRemainingKm: distKm,
    etaMinutes: eta,
    estimatedArrivalClock: formatApproximateArrivalClock(eta, new Date(nowMs)),
    lastUpdatedAt: nowMs,
  };
}

export function updateLiveSessionWithRealCoordinate(
  session: LiveTrackingSession,
  coord: LiveCoordinate,
  nowMs: number = Date.now()
): LiveTrackingSession {
  if (session.status !== 'ativa') return session;
  const validation = validateLiveCoordinate(coord, nowMs);
  if (!validation.ok) {
    // Keep last known position but expose the degraded state honestly.
    return { ...session, connectionState: 'reconnecting' };
  }
  const safeCoord = validation.coordinate;
  const distKm = haversineDistanceKm(safeCoord, session.destination);
  const eta = Math.max(1, estimateApproximateEtaMinutes(distKm) + (session.delayMinutes ?? 0));
  return {
    ...session,
    mode: 'real_gps',
    connectionState: 'connected',
    currentPosition: safeCoord,
    distanceRemainingKm: distKm,
    etaMinutes: eta,
    estimatedArrivalClock: formatApproximateArrivalClock(eta, new Date(safeCoord.timestamp)),
    lastUpdatedAt: safeCoord.timestamp,
    mapIllustrative: true,
    gpsAwaitingFirstFix: false,
  };
}

export function stopLiveTrackingSession(
  session: LiveTrackingSession,
  endReason: LiveTrackingSession['endReason'] = 'manual_stop',
  nowIso: string = new Date().toISOString()
): LiveTrackingSession {
  if (session.status === 'encerrada') return session;
  return {
    ...session,
    status: 'encerrada',
    connectionState: 'offline',
    endedAt: nowIso,
    endReason,
    // Mask destination address after completion/cancellation
    destinationLabel: maskResidentialAddress(session.destinationLabel, false),
  };
}

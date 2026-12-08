import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiveMapView } from '@/src/components/live/LiveMapView';
import {
  Button,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { maskResidentialAddress } from '@/src/services/live/geo';
import { canAccessLiveSession, canStartLiveTracking } from '@/src/services/live/liveSession';
import { LocationWatchHandle, startForegroundGpsWatch } from '@/src/services/live/locationAdapter';
import {
  createRelaySession,
  isLiveRelayConfigured,
  publishToLiveRelay,
  stopRelaySession,
  subscribeLiveRelayStream,
} from '@/src/services/live/realtimeTransport';
import { useDemoRuntime } from '@/src/store/DemoRuntimeContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatDateBR, Radii } from '@/src/theme/tokens';

const LIVE_MODALITY_LABEL: Record<string, string> = {
  chef_a_caminho: 'Chef a caminho do atendimento',
  entrega_refeicao: 'Entrega de refeição / kit',
  entrega_encomenda: 'Entrega de encomenda gastronômica',
};

export default function DuChefLiveScreen() {
  const { bookingId } = useLocalSearchParams<{ bookingId: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    role,
    userProfile,
    proSettings,
    bookings,
    chefs,
    liveSessions,
    startLiveSession,
    advanceDemoLive,
    updateLiveRealCoordinate,
    reportLiveDelay,
    stopLiveSession,
    ensureConversationWithChef,
    showToast,
  } = useDuChef();

  const booking = bookings.find((b) => b.id === bookingId);
  const chef = booking ? chefs.find((c) => c.id === booking.chefId) : undefined;
  const session = liveSessions.find((s) => s.bookingId === bookingId && s.status === 'ativa') ??
    liveSessions.find((s) => s.bookingId === bookingId);

  const watchRef = useRef<LocationWatchHandle | null>(null);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [delayMinutes, setDelayMinutes] = useState('15');
  const [delayReason, setDelayReason] = useState('Trânsito intenso no trajeto');
  const [autoDemo, setAutoDemo] = useState(false);
  const [relayStatus, setRelayStatus] = useState<string | null>(null);
  const { networkMode, setNetworkMode } = useDemoRuntime();
  const relayConfigured = isLiveRelayConfigured();

  useEffect(() => {
    return () => {
      watchRef.current?.stop();
      watchRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!session || session.status !== 'ativa') {
      watchRef.current?.stop();
      watchRef.current = null;
    }
  }, [session]);

  useEffect(() => {
    if (!autoDemo || !session || session.status !== 'ativa' || session.mode !== 'demo') {
      return;
    }
    const id = setInterval(() => {
      advanceDemoLive(session.id, 0.16);
    }, 3000);
    return () => clearInterval(id);
  }, [autoDemo, session, advanceDemoLive]);

  // Optional isolated local relay (disabled unless EXPO_PUBLIC_DUCHEF_LIVE_RELAY
  // is explicitly configured). Demo never depends on it and never fakes success.
  useEffect(() => {
    if (!relayConfigured || !session || session.status !== 'ativa') return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    (async () => {
      const publisherToken = session.publisherToken ?? session.accessToken;
      const created = await createRelaySession({
        sessionId: session.id,
        bookingId: session.bookingId,
        publisherToken,
        viewerToken: session.accessToken,
      });
      if (!active) return;
      if (!created.ok) {
        setRelayStatus(created.error ?? 'Relay local indisponível.');
        return;
      }
      setRelayStatus('Relay local conectado');
      if (role === 'client') {
        unsubscribe = subscribeLiveRelayStream(session.id, session.accessToken, {
          onCoordinate: (coord) => updateLiveRealCoordinate(session.id, coord),
          onConnectionChange: (state) => {
            if (state === 'reconnecting') setRelayStatus('Relay reconectando...');
            if (state === 'offline') setRelayStatus('Relay encerrado.');
          },
        });
      }
    })();
    return () => {
      active = false;
      unsubscribe?.();
    };
  }, [
    relayConfigured,
    session?.id,
    session?.status,
    session?.accessToken,
    session?.publisherToken,
    role,
    updateLiveRealCoordinate,
    session,
  ]);

  // Publisher side of the optional relay: only real GPS coordinates are sent.
  useEffect(() => {
    if (!relayConfigured || !session || session.status !== 'ativa' || session.mode !== 'real_gps') {
      return;
    }
    if (session.gpsAwaitingFirstFix || role === 'client') return;
    publishToLiveRelay(
      session.id,
      session.publisherToken ?? session.accessToken,
      session.currentPosition
    ).then((result) => {
      if (!result.delivered) setRelayStatus(result.error ?? 'Relay indisponível.');
    });
  }, [
    relayConfigured,
    session?.id,
    session?.lastUpdatedAt,
    session?.mode,
    session?.gpsAwaitingFirstFix,
    session?.currentPosition,
    session?.publisherToken,
    session?.accessToken,
    role,
    session,
  ]);

  if (!booking) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="navigate-outline"
          title="Contratação não encontrada"
          description="Volte para suas reservas para selecionar um acompanhamento."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const actorKey =
    role === 'admin' ? 'admin' : role === 'pro' ? proSettings.activeChefId : userProfile.name;
  const authorized = session
    ? canAccessLiveSession(session, actorKey, role)
    : role === 'admin' ||
      (role === 'pro' && booking.chefId === proSettings.activeChefId) ||
      (role === 'client' && booking.clientName === userProfile.name);

  if (!authorized) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="lock-closed-outline"
          title="Acesso restrito ao DuChef Live"
          description="Somente o cliente titular, o profissional designado ou a operação (enquanto ativo) podem acompanhar esta rota."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const startAuth = canStartLiveTracking(booking);
  const statusMeta = BOOKING_STATUS_META[booking.status];
  const displaySession = session
    ? {
        ...session,
        connectionState:
          networkMode === 'offline'
            ? ('offline' as const)
            : networkMode === 'slow' && session.connectionState === 'connected'
              ? ('reconnecting' as const)
              : session.connectionState,
      }
    : null;

  const handleStartDemo = () => {
    setGpsError(null);
    startLiveSession(booking.id, 'demo');
  };

  const handleStartRealGps = async () => {
    setGpsError(null);
    const res = startLiveSession(booking.id, 'real_gps');
    if (!res.ok || !res.sessionId) {
      setGpsError(res.message);
      return;
    }
    const sid = res.sessionId;
    watchRef.current?.stop();
    const handle = await startForegroundGpsWatch({
      onCoordinate: (coord) => {
        setGpsError(null);
        updateLiveRealCoordinate(sid, coord);
      },
      onError: (_code, msg) => {
        setGpsError(msg);
      },
    });
    watchRef.current = handle;
  };

  const openExternalMap = async () => {
    const lat = session?.destination.latitude ?? -23.5642;
    const lon = session?.destination.longitude ?? -46.6685;
    const url = `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=15/${lat}/${lon}`;
    await Linking.openURL(url).catch(() => {
      showToast('Mapa externo indisponível', 'Não foi possível abrir o navegador de mapas.', 'warning');
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Header */}
          <View style={styles.headerRow}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Voltar">
              <Ionicons name="arrow-back" size={21} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.kicker, { color: palette.primary }]}>DUCHEF LIVE · TEMPO REAL</Text>
              <Text style={[styles.title, { color: palette.text }]}>Reserva {booking.code}</Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                {chef?.name ?? 'Profissional'} · {formatDateBR(booking.date)} às {booking.time}
              </Text>
            </View>
            <StatusPill label={statusMeta.label} tone={statusMeta.tone} />
          </View>

          {gpsError ? (
            <ErrorBanner title="GPS Real em primeiro plano" message={gpsError} tone="warning" />
          ) : null}

          {session ? (
            <>
              <LiveMapView
                session={displaySession ?? session}
                palette={palette}
                chefName={chef?.name ?? 'Profissional'}
              />

              {/* Operational Telemetry Card */}
              <View style={[styles.card, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {LIVE_MODALITY_LABEL[session.modality] ?? 'Deslocamento ativo'}
                  </Text>
                  <StatusPill
                    label={session.status === 'ativa' ? 'Ativo' : 'Encerrado'}
                    tone={session.status === 'ativa' ? 'success' : 'neutral'}
                  />
                </View>

                {session.status === 'ativa' ? (
                  <>
                    <View style={styles.metricsRow}>
                      <View style={[styles.metricBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                        <Text style={[styles.metricLbl, { color: palette.textMuted }]}>Distância restante</Text>
                        <Text style={[styles.metricVal, { color: palette.text }]}>
                          {session.distanceRemainingKm.toFixed(2)} km
                        </Text>
                      </View>
                      <View style={[styles.metricBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                        <Text style={[styles.metricLbl, { color: palette.textMuted }]}>ETA aproximado</Text>
                        <Text style={[styles.metricVal, { color: palette.primary }]}>
                          ~{session.etaMinutes} min
                        </Text>
                      </View>
                    </View>
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>
                      Previsão aproximada de chegada: {session.estimatedArrivalClock} (estimativa sem tráfego ao vivo).
                    </Text>
                    <Text style={[styles.sub, { color: palette.textMuted }]}>
                      Destino: {session.destinationLabel}
                    </Text>
                    <View style={styles.wrapRow}>
                      <StatusPill
                        label={
                          session.mode === 'real_gps'
                            ? session.gpsAwaitingFirstFix
                              ? 'GPS real · sem primeira leitura'
                              : 'GPS real autorizado'
                            : 'Modo demonstrativo'
                        }
                        tone={session.mode === 'real_gps' && !session.gpsAwaitingFirstFix ? 'success' : 'info'}
                      />
                      <StatusPill
                        label={session.mapIllustrative ? 'Mapa ilustrativo' : 'Mapa real'}
                        tone="warning"
                      />
                      <StatusPill
                        label={
                          displaySession?.connectionState === 'connected'
                            ? 'Conectado'
                            : displaySession?.connectionState === 'reconnecting'
                              ? 'Reconectando'
                              : displaySession?.connectionState === 'permission_denied'
                                ? 'Permissão negada'
                                : 'Offline'
                        }
                        tone={
                          displaySession?.connectionState === 'connected'
                            ? 'success'
                            : displaySession?.connectionState === 'reconnecting'
                              ? 'warning'
                              : 'danger'
                        }
                      />
                      {relayStatus ? <StatusPill label={relayStatus} tone="neutral" /> : null}
                    </View>
                    {session.delayReason ? (
                      <ErrorBanner
                        title={`Aviso de atraso (+${session.delayMinutes ?? 0} min)`}
                        message={session.delayReason}
                        tone="warning"
                      />
                    ) : null}
                  </>
                ) : (
                  <View style={{ gap: 6 }}>
                    <Text style={[styles.sub, { color: palette.text }]}>
                      Compartilhamento encerrado — localização não está mais ativa.
                    </Text>
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                      {maskResidentialAddress(booking.address, false)} · Motivo: {session.endReason ?? 'encerrado'}
                    </Text>
                  </View>
                )}
              </View>

              {/* Controls while Active */}
              {session.status === 'ativa' ? (
                <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>Controles do deslocamento</Text>
                  {session.mode === 'demo' ? (
                    <View style={styles.btnGroup}>
                      <Button
                        label="Avançar rota demo (+20%)"
                        icon="play-forward-outline"
                        onPress={() => advanceDemoLive(session.id, 0.2)}
                      />
                      <Button
                        label={autoDemo ? 'Pausar avanço automático' : 'Simular trajeto automático'}
                        variant="outline"
                        icon={autoDemo ? 'pause-outline' : 'navigate-outline'}
                        onPress={() => setAutoDemo((v) => !v)}
                      />
                    </View>
                  ) : (
                    <Button
                      label="Atualizar permissão / GPS Real"
                      variant="outline"
                      icon="locate-outline"
                      onPress={handleStartRealGps}
                    />
                  )}

                  <Divider />

                  <Text style={[styles.sub, { color: palette.textSecondary }]}>Comunicar atraso (min + motivo)</Text>
                  <View style={styles.delayRow}>
                    <TextInput
                      value={delayMinutes}
                      onChangeText={setDelayMinutes}
                      keyboardType="numeric"
                      style={[
                        styles.inputSmall,
                        { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                      ]}
                    />
                    <TextInput
                      value={delayReason}
                      onChangeText={setDelayReason}
                      placeholder="Motivo do atraso"
                      placeholderTextColor={palette.textMuted}
                      style={[
                        styles.inputFlex,
                        { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                      ]}
                    />
                  </View>
                  <Button
                    label="Enviar aviso de atraso"
                    variant="secondary"
                    size="sm"
                    icon="time-outline"
                    onPress={() =>
                      reportLiveDelay(session.id, parseInt(delayMinutes, 10) || 15, delayReason)
                    }
                  />

                  <Divider />

                  <Text style={[styles.sub, { color: palette.textSecondary }]}>
                    Simular conectividade (cenário demo)
                  </Text>
                  <View style={styles.wrapRow}>
                    <Button
                      label="Online"
                      size="sm"
                      variant={networkMode === 'online' ? 'primary' : 'outline'}
                      onPress={() => setNetworkMode('online')}
                    />
                    <Button
                      label="Conexão lenta"
                      size="sm"
                      variant={networkMode === 'slow' ? 'primary' : 'outline'}
                      onPress={() => setNetworkMode('slow')}
                    />
                    <Button
                      label="Perda de conexão"
                      size="sm"
                      variant={networkMode === 'offline' ? 'primary' : 'outline'}
                      onPress={() => setNetworkMode('offline')}
                    />
                  </View>

                  <Divider />

                  <Button
                    label="Encerrar compartilhamento"
                    variant="outline"
                    icon="stop-circle-outline"
                    onPress={() => {
                      setAutoDemo(false);
                      watchRef.current?.stop();
                      if (relayConfigured) {
                        stopRelaySession(
                          session.id,
                          session.publisherToken ?? session.accessToken
                        ).catch(() => {});
                      }
                      stopLiveSession(session.id, 'manual_stop');
                    }}
                  />
                </View>
              ) : null}
            </>
          ) : (
            <View style={[styles.card, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
              <Text style={[styles.cardTitle, { color: palette.text }]}>
                Iniciar DuChef Live
              </Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                Escolha o modo de compartilhamento. O modo demonstrativo não usa sua localização real; o modo GPS Real solicita autorização explícita em primeiro plano.
              </Text>
              {!startAuth.ok ? (
                <ErrorBanner
                  title="Aguardando autorização do serviço"
                  message={startAuth.reason}
                  tone="warning"
                />
              ) : (
                <View style={styles.btnGroup}>
                  <Button
                    label="Iniciar Simulação Demonstrativa"
                    icon="navigate-circle-outline"
                    onPress={handleStartDemo}
                  />
                  <Button
                    label="Compartilhar GPS Real (1º plano)"
                    variant="outline"
                    icon="locate-outline"
                    onPress={handleStartRealGps}
                  />
                </View>
              )}
            </View>
          )}

          {/* Quick Actions Footer */}
          <View style={styles.footerActions}>
            <Button
              label="Abrir no OpenStreetMap"
              variant="outline"
              size="sm"
              icon="map-outline"
              onPress={openExternalMap}
            />
            <Button
              label="Abrir Chat"
              variant="outline"
              size="sm"
              icon="chatbubble-outline"
              onPress={() => {
                const cid = ensureConversationWithChef(booking.chefId);
                router.push(`/chat/${cid}`);
              }}
            />
            <Button
              label="Ajuda"
              variant="outline"
              size="sm"
              icon="help-buoy-outline"
              onPress={() => router.push(`/help?bookingId=${booking.id}`)}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18 },
  container: { maxWidth: 680, width: '100%', alignSelf: 'center', gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  kicker: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.7 },
  title: { fontFamily: Fonts.bold, fontSize: 21 },
  sub: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  smallTxt: { fontFamily: Fonts.regular, fontSize: 12.5 },
  card: { borderRadius: Radii.lg, borderWidth: 1, padding: 14, gap: 10 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  metricsRow: { flexDirection: 'row', gap: 10 },
  metricBox: { flex: 1, borderRadius: Radii.md, borderWidth: 1, padding: 10, gap: 3 },
  metricLbl: { fontFamily: Fonts.medium, fontSize: 12 },
  metricVal: { fontFamily: Fonts.bold, fontSize: 18 },
  btnGroup: { gap: 10 },
  delayRow: { flexDirection: 'row', gap: 8 },
  inputSmall: {
    width: 68,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 10,
    paddingVertical: 10,
    fontFamily: Fonts.semiBold,
    fontSize: 14,
    textAlign: 'center',
  },
  inputFlex: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  footerActions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});

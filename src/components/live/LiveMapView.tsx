import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Polyline, Rect } from 'react-native-svg';
import { isLocationStale } from '@/src/services/live/geo';
import { Fonts, Radii, ThemePalette } from '@/src/theme/tokens';
import { LiveTrackingSession } from '@/src/types/duchef';

interface LiveMapViewProps {
  session: LiveTrackingSession;
  palette: ThemePalette;
  chefName: string;
  onRecenter?: () => void;
}

export function LiveMapView({ session, palette, chefName, onRecenter }: LiveMapViewProps) {
  const [zoomScale, setZoomScale] = useState(1);
  const [nowMs, setNowMs] = useState(() => session.lastUpdatedAt);
  useEffect(() => {
    const t = setInterval(() => setNowMs(Date.now()), 10_000);
    return () => clearInterval(t);
  }, []);
  const awaitingRealFix =
    session.mode === 'real_gps' && Boolean(session.gpsAwaitingFirstFix) && !session.retentionScrubbed;
  const stale = awaitingRealFix
    ? false
    : isLocationStale(
        session.currentPosition,
        Math.max(nowMs, session.lastUpdatedAt),
        session.staleThresholdMs
      );

  const projection = useMemo(() => {
    const allPts = [
      session.origin,
      session.destination,
      session.currentPosition,
      ...session.routeWaypoints,
    ];
    let minLat = Math.min(...allPts.map((p) => p.latitude));
    let maxLat = Math.max(...allPts.map((p) => p.latitude));
    let minLon = Math.min(...allPts.map((p) => p.longitude));
    let maxLon = Math.max(...allPts.map((p) => p.longitude));

    const padLat = Math.max(0.008, (maxLat - minLat) * 0.35) / zoomScale;
    const padLon = Math.max(0.008, (maxLon - minLon) * 0.35) / zoomScale;
    minLat -= padLat;
    maxLat += padLat;
    minLon -= padLon;
    maxLon += padLon;

    const toXY = (lat: number, lon: number) => {
      const x = ((lon - minLon) / Math.max(0.0001, maxLon - minLon)) * 320;
      const y = (1 - (lat - minLat) / Math.max(0.0001, maxLat - minLat)) * 210;
      return { x: Number(x.toFixed(1)), y: Number(y.toFixed(1)) };
    };

    const routePts = session.routeWaypoints
      .map((p) => {
        const xy = toXY(p.latitude, p.longitude);
        return `${xy.x},${xy.y}`;
      })
      .join(' ');

    return {
      routePts,
      originXY: toXY(session.origin.latitude, session.origin.longitude),
      destXY: toXY(session.destination.latitude, session.destination.longitude),
      proXY: toXY(session.currentPosition.latitude, session.currentPosition.longitude),
    };
  }, [session, zoomScale]);

  const connLabel =
    session.connectionState === 'connected'
      ? 'Conectado'
      : session.connectionState === 'reconnecting'
        ? 'Reconectando...'
        : session.connectionState === 'permission_denied'
          ? 'Permissão GPS negada'
          : 'Sem sinal / Offline';

  const connColor =
    session.connectionState === 'connected'
      ? palette.success
      : session.connectionState === 'reconnecting'
        ? palette.warning
        : palette.danger;

  return (
    <View style={[styles.wrap, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
      <View style={styles.topOverlay}>
        <View style={[styles.badge, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View
            style={[
              styles.dot,
              {
                backgroundColor: awaitingRealFix
                  ? palette.warning
                  : session.mode === 'real_gps'
                    ? palette.success
                    : palette.info,
              },
            ]}
          />
          <Text style={[styles.badgeTxt, { color: palette.text }]}>
            {session.mode === 'real_gps'
              ? awaitingRealFix
                ? 'GPS Real · aguardando 1ª leitura'
                : 'GPS Real Autorizado'
              : 'Simulação Demonstrativa'}
          </Text>
        </View>
        {session.mapIllustrative && !awaitingRealFix ? (
          <View style={[styles.badge, { backgroundColor: palette.warningSoft, borderColor: palette.warning }]}>
            <Ionicons name="information-circle-outline" size={13} color={palette.warning} />
            <Text style={[styles.badgeTxt, { color: palette.warning }]}>Mapa ilustrativo</Text>
          </View>
        ) : null}
        <View style={[styles.badge, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <View style={[styles.dot, { backgroundColor: connColor }]} />
          <Text style={[styles.badgeTxt, { color: palette.textSecondary }]}>{connLabel}</Text>
        </View>
      </View>

      {session.retentionScrubbed ? (
        <View style={[styles.emptyMap, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Ionicons name="shield-checkmark-outline" size={26} color={palette.textMuted} />
          <Text style={[styles.emptyMapTitle, { color: palette.text }]}>
            Localização removida por retenção
          </Text>
          <Text style={[styles.emptyMapText, { color: palette.textSecondary }]}>
            Os dados de trajeto desta sessão foram apagados após o prazo de retenção demonstrativo.
          </Text>
        </View>
      ) : awaitingRealFix ? (
        <View style={[styles.emptyMap, { backgroundColor: palette.surface, borderColor: palette.border }]}>
          <Ionicons name="locate-outline" size={26} color={palette.primary} />
          <Text style={[styles.emptyMapTitle, { color: palette.text }]}>
            Aguardando a primeira leitura real do GPS
          </Text>
          <Text style={[styles.emptyMapText, { color: palette.textSecondary }]}>
            Nenhuma coordenada ilustrativa é exibida no modo GPS real. Autorize o acesso em primeiro
            plano no dispositivo para iniciar o trajeto.
          </Text>
        </View>
      ) : (
        <View style={styles.svgContainer}>
        <Svg width="100%" height={210} viewBox="0 0 320 210">
          <Rect x={0} y={0} width={320} height={210} rx={12} fill={palette.surface} />
          {/* Stylized urban street grid */}
          {[40, 85, 130, 175].map((y) => (
            <Line key={`h-${y}`} x1={0} y1={y} x2={320} y2={y} stroke={palette.border} strokeWidth={1} />
          ))}
          {[55, 115, 175, 235, 285].map((x) => (
            <Line key={`v-${x}`} x1={x} y1={0} x2={x} y2={210} stroke={palette.border} strokeWidth={1} />
          ))}

          {/* Route polyline */}
          {projection.routePts ? (
            <Polyline
              points={projection.routePts}
              fill="none"
              stroke={palette.primary}
              strokeWidth={4}
              strokeDasharray={session.mode === 'demo' ? '6,4' : undefined}
              strokeLinecap="round"
            />
          ) : null}

          {/* Origin marker */}
          <Circle cx={projection.originXY.x} cy={projection.originXY.y} r={5} fill={palette.textMuted} />

          {/* Destination marker */}
          <Circle
            cx={projection.destXY.x}
            cy={projection.destXY.y}
            r={9}
            fill={palette.surface}
            stroke={palette.danger}
            strokeWidth={3}
          />
          <Circle cx={projection.destXY.x} cy={projection.destXY.y} r={3.5} fill={palette.danger} />

          {/* Active professional / delivery marker */}
          <Circle
            cx={projection.proXY.x}
            cy={projection.proXY.y}
            r={12}
            fill={palette.primarySoft}
            stroke={palette.primary}
            strokeWidth={2.5}
          />
          <Circle cx={projection.proXY.x} cy={projection.proXY.y} r={5.5} fill={palette.primary} />
        </Svg>

        <View style={styles.mapControls}>
          <Pressable
            onPress={() => {
              setZoomScale(1);
              onRecenter?.();
            }}
            accessibilityLabel="Centralizar mapa"
            style={[styles.ctrlBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Ionicons name="locate-outline" size={18} color={palette.primary} />
          </Pressable>
          <Pressable
            onPress={() => setZoomScale((z) => Math.min(1.8, Number((z + 0.2).toFixed(1))))}
            accessibilityLabel="Aproximar mapa"
            style={[styles.ctrlBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
          >
            <Ionicons name="add" size={18} color={palette.text} />
          </Pressable>
        </View>
        </View>
      )}

      {stale && session.status === 'ativa' ? (
        <View style={[styles.staleAlert, { backgroundColor: palette.warningSoft, borderColor: palette.warning }]}>
          <Ionicons name="warning-outline" size={15} color={palette.warning} />
          <Text style={[styles.staleTxt, { color: palette.warning }]}>
            Coordenada sem atualização recente (&gt;90s). Exibindo última posição conhecida sem mascarar como ao vivo.
          </Text>
        </View>
      ) : null}

      <View style={styles.legendRow}>
        <Text style={[styles.legendTxt, { color: palette.textSecondary }]} numberOfLines={1}>
          {session.retentionScrubbed
            ? '● Dados de localização removidos'
            : awaitingRealFix
              ? `● ${chefName} · sem posição real ainda`
              : `● ${chefName} (${session.currentPosition.latitude.toFixed(4)}, ${session.currentPosition.longitude.toFixed(4)})`}
        </Text>
        <Text style={[styles.attrTxt, { color: palette.textMuted }]}>
          {session.mapIllustrative ? 'Base ilustrativa · © OpenStreetMap' : 'Base coord. © OpenStreetMap'}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: Radii.lg, borderWidth: 1, padding: 12, gap: 10 },
  topOverlay: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
  },
  dot: { width: 8, height: 8, borderRadius: 4 },
  badgeTxt: { fontFamily: Fonts.semiBold, fontSize: 12 },
  svgContainer: { position: 'relative', borderRadius: Radii.md, overflow: 'hidden' },
  emptyMap: {
    borderRadius: Radii.md,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 22,
    alignItems: 'center',
    gap: 6,
  },
  emptyMapTitle: { fontFamily: Fonts.bold, fontSize: 14.5, textAlign: 'center' },
  emptyMapText: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18, textAlign: 'center' },

  mapControls: { position: 'absolute', right: 8, bottom: 8, gap: 6 },
  ctrlBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  staleAlert: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.sm,
    borderWidth: 1,
  },
  staleTxt: { flex: 1, fontFamily: Fonts.medium, fontSize: 12 },
  legendRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  legendTxt: { flex: 1, fontFamily: Fonts.medium, fontSize: 12 },
  attrTxt: { fontFamily: Fonts.regular, fontSize: 11 },
});

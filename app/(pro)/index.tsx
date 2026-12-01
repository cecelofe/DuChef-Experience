import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DuBadge,
  DuButton,
  DuCard,
  MetricBarChart,
  SectionHeader,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { MONTHLY_PRO_METRICS } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

export default function ProDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    themeMode,
    toggleTheme,
    chefs,
    bookings,
    notifications,
    proSettings,
    proPlans,
    updateBookingStatus,
    setRole,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const activePlan = proPlans.find((p) => p.id === proSettings.activePlanId) ?? proPlans[1];

  const myBookings = useMemo(
    () => bookings.filter((b) => b.chefId === chef.id),
    [bookings, chef.id]
  );

  const pendingProposals = myBookings.filter((b) => b.status === 'solicitado');
  const upcomingEvents = myBookings.filter(
    (b) => b.status === 'confirmado' || b.status === 'preparo' || b.status === 'a_caminho'
  );
  const proNotifs = notifications.filter((n) => n.audience === 'pro' || n.audience === 'all');

  const monthRevenue = MONTHLY_PRO_METRICS[MONTHLY_PRO_METRICS.length - 1].revenue;

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 10, 18), paddingBottom: 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Pro Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <SmartImage uri={chef.avatar} style={styles.avatar} />
              <View style={{ flex: 1 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <DuBadge label="DuChef Pro" tone="forest" icon="flame" />
                  <DuBadge label={activePlan.name.replace('DuChef ', '')} tone="gold" />
                </View>
                <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
                  {chef.name}
                </Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={toggleTheme}
                style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <Ionicons
                  name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={palette.text}
                />
              </Pressable>
              <Pressable
                onPress={() => router.push('/')}
                style={[styles.switchBtn, { backgroundColor: palette.forest }]}
              >
                <Ionicons name="swap-horizontal" size={14} color="#C9A66B" />
                <Text style={styles.switchTxt}>Demo</Text>
              </Pressable>
            </View>
          </View>

          {/* Hero Revenue Card */}
          <View style={[styles.heroCard, { backgroundColor: '#0F2E24', borderColor: '#C9A66B' }]}>
            <View style={styles.rowBetween}>
              <Text style={styles.heroLabel}>FATURAMENTO DEMONSTRATIVO (MÊS)</Text>
              <DuBadge label="+18,4% vs mês anterior" tone="gold" />
            </View>
            <Text style={styles.heroRevenue}>{formatBRL(monthRevenue)}</Text>
            <View style={styles.heroBottom}>
              <View>
                <Text style={styles.heroMiniLbl}>Saldo disponível</Text>
                <Text style={styles.heroMiniVal}>{formatBRL(proSettings.walletBalance)}</Text>
              </View>
              <View>
                <Text style={styles.heroMiniLbl}>A liberar</Text>
                <Text style={styles.heroMiniVal}>{formatBRL(proSettings.pendingBalance)}</Text>
              </View>
              <DuButton
                label="Carteira & Saque"
                variant="gold"
                size="sm"
                onPress={() => router.push('/(pro)/studio')}
              />
            </View>
          </View>

          {/* KPI Grid */}
          <View style={styles.kpiGrid}>
            <DuCard style={styles.kpiCard}>
              <Ionicons name="calendar-outline" size={20} color={palette.champagneDark} />
              <Text style={[styles.kpiVal, { color: palette.text }]}>{myBookings.length}</Text>
              <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Contratações</Text>
            </DuCard>
            <DuCard style={styles.kpiCard}>
              <Ionicons name="time-outline" size={20} color={palette.champagneDark} />
              <Text style={[styles.kpiVal, { color: palette.text }]}>{upcomingEvents.length}</Text>
              <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Próximos eventos</Text>
            </DuCard>
            <DuCard style={styles.kpiCard}>
              <Ionicons name="star" size={20} color={palette.champagne} />
              <Text style={[styles.kpiVal, { color: palette.text }]}>{chef.rating.toFixed(2)}</Text>
              <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Avaliação média</Text>
            </DuCard>
            <DuCard style={styles.kpiCard}>
              <Ionicons name="checkmark-done-outline" size={20} color={palette.success} />
              <Text style={[styles.kpiVal, { color: palette.text }]}>{proSettings.acceptanceRate}%</Text>
              <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Taxa aceitação</Text>
            </DuCard>
          </View>

          {/* Financial Chart */}
          <DuCard style={{ gap: 10 }}>
            <SectionHeader
              title="Desempenho financeiro mensal"
              subtitle="Evolução do faturamento bruto nos últimos 6 meses (dados fictícios)"
            />
            <MetricBarChart
              data={MONTHLY_PRO_METRICS.map((m, i) => ({
                label: m.month,
                value: m.revenue,
                highlight: i === MONTHLY_PRO_METRICS.length - 1,
              }))}
              valueFormatter={(v) => `${(v / 1000).toFixed(1)}k`}
            />
          </DuCard>

          {/* Pending Proposals Action Queue */}
          <View style={{ gap: 10 }}>
            <SectionHeader
              title={`Propostas recebidas (${pendingProposals.length})`}
              subtitle="Responda rápido para manter sua taxa de aceitação alta"
              actionLabel="Ver agenda"
              onAction={() => router.push('/(pro)/bookings')}
            />
            {pendingProposals.length === 0 ? (
              <DuCard>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  Todas as propostas pendentes foram respondidas!
                </Text>
              </DuCard>
            ) : (
              pendingProposals.map((bk) => (
                <DuCard key={bk.id} style={{ gap: 10 }}>
                  <View style={styles.rowBetween}>
                    <DuBadge label={`Nova · ${bk.code}`} tone="gold" />
                    <Text style={[styles.bkPrice, { color: palette.forest }]}>
                      {formatBRL(bk.totalPrice)}
                    </Text>
                  </View>
                  <Text style={[styles.bkTitle, { color: palette.text }]}>
                    {bk.clientName} · {bk.menuTitle}
                  </Text>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                    {formatDateBR(bk.date)} às {bk.time} · {bk.guests} convidados · {bk.address}
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <DuButton
                      label="Aceitar reserva"
                      size="sm"
                      onPress={() => updateBookingStatus(bk.id, 'confirmado')}
                      style={{ flex: 1 }}
                    />
                    <DuButton
                      label="Recusar"
                      variant="outline"
                      size="sm"
                      onPress={() => updateBookingStatus(bk.id, 'cancelado')}
                      style={{ flex: 1 }}
                    />
                  </View>
                </DuCard>
              ))
            )}
          </View>

          {/* Notifications */}
          <View style={{ gap: 10 }}>
            <SectionHeader title="Notificações do Chef" />
            {proNotifs.slice(0, 4).map((n) => (
              <DuCard key={n.id} style={{ gap: 4 }}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.notifTitle, { color: palette.text }]}>{n.title}</Text>
                  <Text style={[styles.notifTime, { color: palette.textMuted }]}>{n.time}</Text>
                </View>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>{n.body}</Text>
              </DuCard>
            ))}
          </View>

          {/* Role Shortcuts */}
          <DuCard style={{ gap: 10 }}>
            <Text style={[styles.bkTitle, { color: palette.text }]}>Navegação da Demonstração</Text>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <DuButton
                label="Ver como Cliente"
                variant="outline"
                size="sm"
                onPress={() => {
                  setRole('client');
                  router.push('/(client)');
                }}
              />
              <DuButton
                label="Abrir Painel Admin"
                variant="outline"
                size="sm"
                onPress={() => {
                  setRole('admin');
                  router.push('/admin');
                }}
              />
            </View>
          </DuCard>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 920, gap: 18 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  avatar: { width: 48, height: 48, borderRadius: 24, borderWidth: 2, borderColor: '#C9A66B' },
  chefName: { fontFamily: Fonts.displayBold, fontSize: 20, marginTop: 2 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  switchBtn: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 12, paddingVertical: 9, borderRadius: Radii.pill },
  switchTxt: { color: '#FAF8F4', fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  heroCard: { borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 10 },
  heroLabel: { color: 'rgba(250,248,244,0.75)', fontFamily: Fonts.sansBold, fontSize: 11, letterSpacing: 0.7 },
  heroRevenue: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 34 },
  heroBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: 'rgba(201,166,107,0.28)', flexWrap: 'wrap', gap: 10 },
  heroMiniLbl: { color: 'rgba(250,248,244,0.68)', fontFamily: Fonts.sans, fontSize: 11 },
  heroMiniVal: { color: '#C9A66B', fontFamily: Fonts.sansBold, fontSize: 15, marginTop: 2 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  kpiCard: { flexGrow: 1, minWidth: 145, gap: 4, padding: 14 },
  kpiVal: { fontFamily: Fonts.displayBold, fontSize: 22, marginTop: 4 },
  kpiLbl: { fontFamily: Fonts.sans, fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  bkPrice: { fontFamily: Fonts.displayBold, fontSize: 18 },
  bkTitle: { fontFamily: Fonts.displayBold, fontSize: 16.5 },
  smallTxt: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 19 },
  notifTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5, flex: 1 },
  notifTime: { fontFamily: Fonts.sans, fontSize: 11.5 },
});

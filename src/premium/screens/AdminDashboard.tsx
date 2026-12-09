import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { formatBRL } from '@/src/theme/tokens';
import { usePremiumLayout, usePremiumTheme } from '../components';
import { PremiumRadius, PremiumShadow, PremiumType } from '../tokens';

const MONTHS = Array.from({ length: 6 }, (_, index) => {
  const date = new Date();
  date.setMonth(date.getMonth() - (5 - index));
  return {
    key: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`,
    label: date.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
  };
});

export function PremiumAdminDashboard({ onNavigate }: { onNavigate: (module: string) => void }) {
  const theme = usePremiumTheme();
  const { isDesktop, isTablet } = usePremiumLayout();
  const { bookings, chefs, adminClients, payouts, supportTickets, disputes, platformSettings } = useDuChef();
  const { cartOrders, companies, events } = useDemoData();

  const activeBookings = useMemo(() => bookings.filter((booking) => booking.status !== 'cancelado'), [bookings]);
  const gmvCents = activeBookings.reduce((acc, booking) => acc + booking.totalPriceCents, 0);
  const commissionCents = activeBookings.reduce(
    (acc, booking) =>
      acc + booking.platformCommissionCents + booking.platformFeeCents - booking.discountAmountCents,
    0
  );
  const pendingPayouts = payouts.filter((payout) => payout.status === 'pendente').reduce((acc, payout) => acc + payout.netAmount, 0);
  const activeChefs = chefs.filter((chef) => chef.approvalStatus === 'approved').length;
  const pendingChefs = chefs.filter((chef) => chef.approvalStatus === 'pending').length;
  const openTickets = supportTickets.filter((ticket) => ticket.status === 'aberto').length;
  const openDisputes = disputes.filter((dispute) => dispute.status === 'aberta').length;
  const averageTicket = activeBookings.length ? gmvCents / activeBookings.length : 0;
  const activeClients = adminClients.filter((client) => client.status === 'ativo').length;

  const monthly = useMemo(
    () =>
      MONTHS.map((month) => ({
        label: month.label,
        value: activeBookings
          .filter((booking) => booking.date.startsWith(month.key))
          .reduce((acc, booking) => acc + booking.totalPriceCents, 0),
      })),
    [activeBookings]
  );
  const maxMonth = Math.max(...monthly.map((month) => month.value), 1);

  const stats = [
    { label: 'Volume total (GMV)', value: formatBRL(gmvCents / 100), icon: 'trending-up-outline' as const, tone: 'primary' as const, note: `${activeBookings.length} reservas no período` },
    { label: `Comissões (${platformSettings.commissionPercent}%)`, value: formatBRL(commissionCents / 100), icon: 'pie-chart-outline' as const, tone: 'gold' as const, note: 'Receita da plataforma' },
    { label: 'Profissionais ativos', value: `${activeChefs}/${chefs.length}`, icon: 'restaurant-outline' as const, tone: 'neutral' as const, note: `${pendingChefs} aguardando verificação` },
    { label: 'Repasses pendentes', value: formatBRL(pendingPayouts / 100), icon: 'wallet-outline' as const, tone: 'warning' as const, note: `${payouts.filter((p) => p.status === 'pendente').length} repasses demo` },
  ];

  const priority = [
    { label: `${pendingChefs} profissionais aguardando verificação`, icon: 'shield-checkmark-outline' as const, module: 'verification', action: 'Revisar' },
    { label: `${openTickets} chamados de suporte abertos`, icon: 'help-buoy-outline' as const, module: 'support', action: 'Atender' },
    { label: `${openDisputes} disputas aguardando mediação`, icon: 'alert-circle-outline' as const, module: 'disputes', action: 'Mediar' },
    { label: `${cartOrders.filter((order) => order.status !== 'entregue' && order.status !== 'cancelado').length} pedidos em operação`, icon: 'receipt-outline' as const, module: 'orders', action: 'Acompanhar' },
  ];

  return (
    <View style={{ gap: 20 }}>
      <View style={styles.topRow}>
        <View style={{ flex: 1, gap: 4 }}>
          <Text style={[styles.kicker, { color: theme.gold }]}>DUCHEF ADMIN · OPERAÇÃO</Text>
          <Text style={[styles.title, { color: theme.text }]}>Resumo do marketplace</Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            Acompanhe o marketplace em tempo real, sem perder o contexto operacional.
          </Text>
        </View>
        <View style={[styles.environment, { backgroundColor: theme.primarySoft }]}>
          <View style={[styles.liveDot, { backgroundColor: theme.success }]} />
          <Text style={[styles.environmentText, { color: theme.primary }]}>Ambiente demo</Text>
        </View>
      </View>

      <View style={[styles.kpiGrid, isDesktop ? styles.kpiGridDesktop : isTablet ? styles.kpiGridTablet : null]}>
        {stats.map((stat) => (
          <View
            key={stat.label}
            style={[
              styles.kpi,
              { backgroundColor: theme.surfaceElevated, borderColor: theme.border },
              isDesktop ? { width: '24%' } : isTablet ? { width: '48.5%' } : { width: '100%' },
            ]}
          >
            <View style={styles.kpiTop}>
              <Text style={[styles.kpiLabel, { color: theme.textSecondary }]}>{stat.label}</Text>
              <View
                style={[
                  styles.kpiIcon,
                  {
                    backgroundColor:
                      stat.tone === 'primary'
                        ? theme.primarySoft
                        : stat.tone === 'gold'
                          ? theme.goldSoft
                          : theme.surfaceMuted,
                  },
                ]}
              >
                <Ionicons
                  name={stat.icon}
                  size={18}
                  color={stat.tone === 'primary' ? theme.primary : stat.tone === 'gold' ? theme.gold : theme.textSecondary}
                />
              </View>
            </View>
            <Text style={[styles.kpiValue, { color: theme.text }]}>{stat.value}</Text>
            <Text style={[styles.kpiNote, { color: theme.textMuted }]}>{stat.note}</Text>
          </View>
        ))}
      </View>

      <View style={[styles.mainGrid, isDesktop ? styles.mainGridDesktop : null]}>
        <View style={[styles.panel, { flex: 1.35, backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Evolução de GMV</Text>
              <Text style={[styles.panelSubtitle, { color: theme.textMuted }]}>Últimos 6 meses · valores demonstrativos</Text>
            </View>
            <View style={[styles.period, { backgroundColor: theme.surfaceMuted }]}>
              <Text style={[styles.periodText, { color: theme.textSecondary }]}>6 meses</Text>
            </View>
          </View>
          <View style={styles.chart}>
            {monthly.map((month) => {
              const height = Math.max(10, Math.round((month.value / maxMonth) * 128));
              return (
                <View key={month.label} style={styles.chartColumn}>
                  <Text style={[styles.chartValue, { color: theme.textMuted }]}>
                    {month.value > 0 ? `${Math.round(month.value / 100000)}k` : '—'}
                  </Text>
                  <View style={[styles.chartTrack, { backgroundColor: theme.surfaceMuted }]}>
                    <View style={[styles.chartBar, { height, backgroundColor: theme.primary }]} />
                  </View>
                  <Text style={[styles.chartLabel, { color: theme.textMuted }]}>{month.label}</Text>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.panel, { flex: 1, backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
          <View style={styles.panelHeader}>
            <View>
              <Text style={[styles.panelTitle, { color: theme.text }]}>Resumo operacional</Text>
              <Text style={[styles.panelSubtitle, { color: theme.textMuted }]}>Indicadores derivados dos dados locais</Text>
            </View>
          </View>
          <View style={styles.summaryRows}>
            <SummaryRow label="Ticket médio" value={formatBRL(averageTicket / 100)} theme={theme} />
            <SummaryRow label="Clientes ativos" value={`${activeClients}/${adminClients.length}`} theme={theme} />
            <SummaryRow label="Empresas ativas" value={String(companies.filter((company) => company.status === 'ativa').length)} theme={theme} />
            <SummaryRow label="Eventos planejados" value={String(events.filter((event) => event.status !== 'cancelado').length)} theme={theme} />
            <SummaryRow label="Cancelamentos" value={String(bookings.filter((booking) => booking.status === 'cancelado').length)} theme={theme} last />
          </View>
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
        <View style={styles.panelHeader}>
          <View>
            <Text style={[styles.panelTitle, { color: theme.text }]}>Pendências prioritárias</Text>
            <Text style={[styles.panelSubtitle, { color: theme.textMuted }]}>Ações que pedem atenção agora</Text>
          </View>
          <Pressable onPress={() => onNavigate('audit')} accessibilityLabel="Abrir auditoria">
            <Text style={[styles.link, { color: theme.primary }]}>Ver trilha</Text>
          </Pressable>
        </View>
        <View style={{ gap: 8 }}>
          {priority.map((item) => (
            <Pressable
              key={item.label}
              onPress={() => onNavigate(item.module)}
              accessibilityRole="button"
              accessibilityLabel={item.label}
              style={({ pressed }) => [
                styles.priorityRow,
                { backgroundColor: theme.surface, borderColor: theme.border, opacity: pressed ? 0.82 : 1 },
              ]}
            >
              <View style={[styles.priorityIcon, { backgroundColor: theme.primarySoft }]}>
                <Ionicons name={item.icon} size={18} color={theme.primary} />
              </View>
              <Text style={[styles.priorityText, { color: theme.text }]}>{item.label}</Text>
              <Text style={[styles.priorityAction, { color: theme.primary }]}>{item.action}</Text>
              <Ionicons name="chevron-forward" size={15} color={theme.textMuted} />
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  );
}

function SummaryRow({ label, value, theme, last = false }: { label: string; value: string; theme: ReturnType<typeof usePremiumTheme>; last?: boolean }) {
  return (
    <View style={[styles.summaryRow, !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.border }]}>
      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>{label}</Text>
      <Text style={[styles.summaryValue, { color: theme.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  kicker: { ...PremiumType.kicker, fontSize: 9.5 },
  title: { ...PremiumType.h1, fontSize: 30 },
  subtitle: { ...PremiumType.subhead, maxWidth: 600 },
  environment: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: PremiumRadius.pill, paddingHorizontal: 10, paddingVertical: 7 },
  liveDot: { width: 6, height: 6, borderRadius: 3 },
  environmentText: { ...PremiumType.caption, fontWeight: '700' },
  kpiGrid: { gap: 10 },
  kpiGridDesktop: { flexDirection: 'row', flexWrap: 'wrap' },
  kpiGridTablet: { flexDirection: 'row', flexWrap: 'wrap' },
  kpi: { borderRadius: PremiumRadius.lg, borderWidth: StyleSheet.hairlineWidth, padding: 15, gap: 8, ...PremiumShadow.card },
  kpiTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  kpiLabel: { ...PremiumType.caption, flex: 1 },
  kpiIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  kpiValue: { ...PremiumType.h2, fontSize: 23 },
  kpiNote: { ...PremiumType.caption, fontSize: 10.5 },
  mainGrid: { gap: 12 },
  mainGridDesktop: { flexDirection: 'row' },
  panel: { borderRadius: PremiumRadius.lg, borderWidth: StyleSheet.hairlineWidth, padding: 16, gap: 14, ...PremiumShadow.card },
  panelHeader: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: 10 },
  panelTitle: { ...PremiumType.h3 },
  panelSubtitle: { ...PremiumType.caption, marginTop: 2 },
  period: { borderRadius: PremiumRadius.pill, paddingHorizontal: 9, paddingVertical: 5 },
  periodText: { ...PremiumType.caption, fontSize: 10.5 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', gap: 8, height: 172, paddingTop: 8 },
  chartColumn: { flex: 1, alignItems: 'center', gap: 6 },
  chartValue: { ...PremiumType.caption, fontSize: 9.5 },
  chartTrack: { height: 132, width: '100%', maxWidth: 34, borderRadius: 8, justifyContent: 'flex-end', overflow: 'hidden' },
  chartBar: { width: '100%', borderRadius: 8 },
  chartLabel: { ...PremiumType.caption, fontSize: 10 },
  summaryRows: { gap: 0 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10 },
  summaryLabel: { ...PremiumType.caption },
  summaryValue: { ...PremiumType.bodyStrong, fontSize: 14 },
  link: { ...PremiumType.caption, fontWeight: '700' },
  priorityRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 10 },
  priorityIcon: { width: 34, height: 34, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  priorityText: { ...PremiumType.caption, flex: 1 },
  priorityAction: { ...PremiumType.caption, fontWeight: '700' },
});

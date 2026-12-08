import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LiveMapView } from '@/src/components/live/LiveMapView';
import { BrandMark } from '@/src/components/ui/BrandMark';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { ALL_SERVICE_MODALITIES } from '@/src/services/modalities';
import { fromCents, toCents } from '@/src/services/pricing';
import { canAdminAccessModule } from '@/src/services/privacyAndAudit';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { AdminRole } from '@/src/types/duchef';

type AdminModule =
  | 'overview'
  | 'clients'
  | 'chefs'
  | 'verification'
  | 'services'
  | 'bookings'
  | 'deliveries'
  | 'live_map'
  | 'finance'
  | 'commissions'
  | 'payouts'
  | 'cancellations'
  | 'refunds'
  | 'coupons'
  | 'categories'
  | 'reviews'
  | 'support'
  | 'reports'
  | 'disputes'
  | 'audit'
  | 'security'
  | 'settings';

const ADMIN_ROLE_LABELS: { id: AdminRole; label: string }[] = [
  { id: 'super_admin', label: 'Super Admin' },
  { id: 'operacoes', label: 'Operações' },
  { id: 'financeiro', label: 'Financeiro' },
  { id: 'suporte_seguranca', label: 'Suporte & Seg.' },
];

const BOOKING_LABEL: Record<string, string> = Object.fromEntries(
  Object.entries(BOOKING_STATUS_META).map(([k, v]) => [k, v.label])
);

const APPROVAL_LABEL: Record<string, string> = {
  approved: 'Aprovado',
  pending: 'Pendente',
  suspended: 'Suspenso',
};

const MODULES: { id: AdminModule; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'overview', label: 'Visão geral', icon: 'grid-outline' },
  { id: 'clients', label: 'Clientes', icon: 'people-outline' },
  { id: 'chefs', label: 'Profissionais', icon: 'restaurant-outline' },
  { id: 'verification', label: 'Verificação', icon: 'shield-checkmark-outline' },
  { id: 'services', label: 'Serviços (13)', icon: 'albums-outline' },
  { id: 'bookings', label: 'Reservas', icon: 'calendar-outline' },
  { id: 'deliveries', label: 'Entregas', icon: 'bicycle-outline' },
  { id: 'live_map', label: 'Live Operacional', icon: 'navigate-outline' },
  { id: 'finance', label: 'Financeiro', icon: 'stats-chart-outline' },
  { id: 'commissions', label: 'Comissões', icon: 'pie-chart-outline' },
  { id: 'payouts', label: 'Repasses demo', icon: 'cash-outline' },
  { id: 'cancellations', label: 'Cancelamentos', icon: 'close-circle-outline' },
  { id: 'refunds', label: 'Estornos demo', icon: 'return-down-back-outline' },
  { id: 'coupons', label: 'Cupons', icon: 'pricetag-outline' },
  { id: 'categories', label: 'Categorias', icon: 'list-outline' },
  { id: 'reviews', label: 'Avaliações', icon: 'star-outline' },
  { id: 'support', label: 'Suporte', icon: 'help-buoy-outline' },
  { id: 'reports', label: 'Denúncias', icon: 'flag-outline' },
  { id: 'disputes', label: 'Disputas', icon: 'alert-circle-outline' },
  { id: 'audit', label: 'Auditoria', icon: 'document-text-outline' },
  { id: 'security', label: 'Segurança', icon: 'lock-closed-outline' },
  { id: 'settings', label: 'Configurações', icon: 'settings-outline' },
];

/** Grouped navigation keeps the 22 modules scannable instead of one long list. */
const MODULE_GROUPS: { label: string; ids: AdminModule[] }[] = [
  { label: 'Operação', ids: ['overview', 'bookings', 'deliveries', 'live_map', 'services'] },
  { label: 'Marketplace', ids: ['clients', 'chefs', 'verification', 'categories', 'reviews', 'coupons'] },
  { label: 'Gestão de valores', ids: ['finance', 'commissions', 'payouts', 'cancellations', 'refunds'] },
  { label: 'Atendimento', ids: ['support', 'reports', 'disputes'] },
  { label: 'Conformidade', ids: ['audit', 'security'] },
  { label: 'Plataforma', ids: ['settings'] },
];

export default function AdminSaaSScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ module?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 960;

  const {
    palette,
    themeMode,
    toggleTheme,
    chefs,
    categories,
    reviews,
    bookings,
    coupons,
    adminClients,
    payouts,
    supportTickets,
    reports,
    disputes,
    liveSessions,
    verificationProfiles,
    safetyIncidents,
    blockedUsers,
    auditLogs,
    platformSettings,
    setChefApproval,
    reviewVerificationProfile,
    toggleClientStatus,
    markPayoutPaid,
    toggleCategoryActive,
    toggleCouponActive,
    addCoupon,
    toggleReviewVisibility,
    updateSupportTicketStatus,
    updateReportStatus,
    updateDisputeStatus,
    updateBookingStatus,
    confirmSimulatedPayment,
    updatePlatformSettings,
    resetDemoData,
  } = useDuChef();

  const activeAdminRole = platformSettings.activeAdminRole ?? 'super_admin';
  const visibleModules = useMemo(
    () => MODULES.filter((m) => canAdminAccessModule(activeAdminRole, m.id)),
    [activeAdminRole]
  );
  const activeLiveSessions = useMemo(
    () => liveSessions.filter((s) => s.status === 'ativa'),
    [liveSessions]
  );
  const cancelledBookings = useMemo(
    () => bookings.filter((b) => b.status === 'cancelado'),
    [bookings]
  );
  const deliveryBookings = useMemo(
    () => bookings.filter((b) => b.flowKind === 'entrega'),
    [bookings]
  );

  // Deep links from the Demo Center select the initial module; sidebar clicks
  // then control local navigation without an effect that re-renders state.
  const initialModule: AdminModule =
    (MODULES.find((m) => m.id === params.module)?.id ?? 'overview') as AdminModule;
  const [mod, setMod] = useState<AdminModule>(initialModule);
  const [search, setSearch] = useState('');
  const [clientStatusFilter, setClientStatusFilter] = useState<'all' | 'ativo' | 'inativo'>('all');
  const [chefStatusFilter, setChefStatusFilter] = useState<'all' | 'approved' | 'pending' | 'suspended'>('all');
  const [bookingStatusFilter, setBookingStatusFilter] = useState<string>('all');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState('15');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [commInput, setCommInput] = useState(String(platformSettings.commissionPercent));

  const pendingChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'pending'),
    [chefs]
  );
  const activeBookingsList = useMemo(
    () => bookings.filter((b) => b.status !== 'cancelado'),
    [bookings]
  );
  const gmvTotalCents = useMemo(
    () => activeBookingsList.reduce((acc, b) => acc + b.totalPriceCents, 0),
    [activeBookingsList]
  );
  const commissionsTotalCents = useMemo(
    () =>
      activeBookingsList.reduce(
        (acc, b) => acc + b.platformCommissionCents + b.platformFeeCents - b.discountAmountCents,
        0
      ),
    [activeBookingsList]
  );
  const chefNetTotalCents = useMemo(
    () => activeBookingsList.reduce((acc, b) => acc + b.chefNetPayoutCents, 0),
    [activeBookingsList]
  );
  const gmvTotal = fromCents(gmvTotalCents);
  const commissionsTotal = fromCents(Math.max(0, commissionsTotalCents));
  const chefNetTotal = fromCents(chefNetTotalCents);
  const payoutsPendingTotal = fromCents(
    payouts
      .filter((p) => p.status === 'pendente')
      .reduce((acc, p) => acc + toCents(p.netAmount), 0)
  );

  const q = search.trim().toLowerCase();

  return (
    <View style={[styles.root, { backgroundColor: palette.surfaceSecondary }]}>
      <View style={[styles.shell, isDesktop && styles.shellDesktop]}>
        {/* Clean Light SaaS Sidebar */}
        {isDesktop ? (
          <View
            style={[
              styles.sidebar,
              {
                backgroundColor: palette.surface,
                borderRightColor: palette.border,
                paddingTop: Math.max(insets.top + 16, 20),
              },
            ]}
          >
            <View style={{ paddingHorizontal: 16, paddingBottom: 14 }}>
              <BrandMark size="sm" />
              <Text style={[styles.saasTag, { color: palette.textMuted }]}>ADMIN SAAS · DEMO</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 10, gap: 2 }}>
              {MODULE_GROUPS.map((group) => {
                const groupModules = group.ids
                  .map((id) => visibleModules.find((m) => m.id === id))
                  .filter((m): m is (typeof MODULES)[number] => Boolean(m));
                if (groupModules.length === 0) return null;
                return (
                  <View key={group.label} style={{ gap: 2 }}>
                    <Text style={[styles.groupLabel, { color: palette.textMuted }]}>
                      {group.label}
                    </Text>
                    {groupModules.map((m) => {
                      const active = mod === m.id;
                      const badge =
                        m.id === 'verification'
                          ? pendingChefs.length
                          : m.id === 'support'
                            ? supportTickets.filter((t) => t.status === 'aberto').length
                            : m.id === 'live_map'
                              ? activeLiveSessions.length
                              : m.id === 'security'
                                ? safetyIncidents.filter((i) => i.status !== 'resolvido').length
                                : 0;
                      return (
                        <Pressable
                          key={m.id}
                          onPress={() => {
                            setMod(m.id);
                            setSearch('');
                          }}
                          style={[styles.sideItem, active && { backgroundColor: palette.primarySoft }]}
                        >
                          <Ionicons
                            name={m.icon}
                            size={17}
                            color={active ? palette.primary : palette.textSecondary}
                          />
                          <Text
                            style={[styles.sideTxt, { color: active ? palette.primary : palette.text }]}
                            numberOfLines={1}
                          >
                            {m.label}
                          </Text>
                          {badge > 0 ? <StatusPill label={String(badge)} tone="warning" /> : null}
                        </Pressable>
                      );
                    })}
                  </View>
                );
              })}
            </ScrollView>
            <View style={{ padding: 14 }}>
              <Button
                label="Voltar ao Demo"
                variant="outline"
                size="sm"
                icon="arrow-back"
                onPress={() => router.push('/')}
                fullWidth
              />
            </View>
          </View>
        ) : null}

        {/* Content Column */}
        <View style={{ flex: 1 }}>
          <View
            style={[
              styles.topBar,
              {
                paddingTop: Math.max(insets.top + 10, 16),
                backgroundColor: palette.surface,
                borderBottomColor: palette.border,
              },
            ]}
          >
            <View style={styles.topRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.topTitle, { color: palette.text }]}>
                  {MODULES.find((m) => m.id === mod)?.label}
                </Text>
                <Text style={[styles.sub, { color: palette.textMuted }]}>
                  Painel Administrativo DuChef · Dados demonstrativos
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Pressable
                  onPress={toggleTheme}
                  style={[styles.iconBtn, { borderColor: palette.border }]}
                >
                  <Ionicons
                    name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={18}
                    color={palette.text}
                  />
                </Pressable>
                {!isDesktop ? (
                  <Button label="Demo" size="sm" variant="outline" onPress={() => router.push('/')} />
                ) : null}
              </View>
            </View>

            <View style={{ paddingTop: 10, gap: 8 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 6, alignItems: 'center' }}
              >
                <Text style={[styles.sub, { color: palette.textMuted, marginRight: 4 }]}>
                  Perfil RBAC (simulado):
                </Text>
                {ADMIN_ROLE_LABELS.map((r) => (
                  <Chip
                    key={r.id}
                    label={r.label}
                    selected={activeAdminRole === r.id}
                    onPress={() => {
                      updatePlatformSettings({ activeAdminRole: r.id });
                      // Selecting a role also opens its most representative module,
                      // so the intent is honored regardless of entry point.
                      if (r.id === 'financeiro') {
                        setMod('finance');
                      } else if (r.id === 'operacoes') {
                        setMod('overview');
                      } else if (!canAdminAccessModule(r.id, mod)) {
                        setMod('overview');
                      }
                    }}
                  />
                ))}
              </ScrollView>

              {!isDesktop ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 8 }}
                >
                  {visibleModules.map((m) => (
                    <Chip
                      key={m.id}
                      label={m.label}
                      selected={mod === m.id}
                      onPress={() => {
                        setMod(m.id);
                        setSearch('');
                      }}
                    />
                  ))}
                </ScrollView>
              ) : null}
            </View>
          </View>

          <ScrollView contentContainerStyle={styles.mainScroll} showsVerticalScrollIndicator={false}>
            <View style={styles.mainInner}>
              {/* 1. VISÃO GERAL */}
              {mod === 'overview' ? (
                <View style={styles.gap16}>
                  <View style={styles.kpiRow}>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Volume total (GMV)</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatBRL(gmvTotal)}</Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>
                        Comissões ({platformSettings.commissionPercent}%)
                      </Text>
                      <Text style={[styles.kpiVal, { color: palette.primary }]}>
                        {formatBRL(commissionsTotal)}
                      </Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Profissionais ativos</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {chefs.filter((c) => c.approvalStatus === 'approved').length}/{chefs.length}
                      </Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Repasses pendentes</Text>
                      <Text style={[styles.kpiVal, { color: palette.warning }]}>
                        {formatBRL(payoutsPendingTotal)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>Pendências prioritárias</Text>
                    <Divider />
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cellTxt, { color: palette.text }]}>
                        {pendingChefs.length} profissionais aguardando verificação
                      </Text>
                      <Button label="Revisar" size="sm" onPress={() => setMod('verification')} />
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cellTxt, { color: palette.text }]}>
                        {payouts.filter((p) => p.status === 'pendente').length} repasses demonstrativos pendentes
                      </Text>
                      <Button label="Ver repasses" size="sm" variant="outline" onPress={() => setMod('payouts')} />
                    </View>
                    <View style={styles.rowBetween}>
                      <Text style={[styles.cellTxt, { color: palette.text }]}>
                        {supportTickets.filter((t) => t.status === 'aberto').length} chamados de suporte abertos
                      </Text>
                      <Button label="Abrir suporte" size="sm" variant="outline" onPress={() => setMod('support')} />
                    </View>
                  </View>

                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>Transações recentes (Demo)</Text>
                    <Divider />
                    {bookings.slice(0, 5).map((bk) => {
                      const chef = chefs.find((c) => c.id === bk.chefId);
                      return (
                        <View key={bk.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>
                              {bk.code} · {bk.clientName}
                            </Text>
                            <Text style={[styles.sub, { color: palette.textMuted }]}>
                              {chef?.name} · Taxa {formatBRL(bk.platformFee)}
                            </Text>
                          </View>
                          <StatusPill label={BOOKING_LABEL[bk.status] ?? bk.status} tone="neutral" />
                          <Text style={[styles.cellTitle, { color: palette.primary }]}>{formatBRL(bk.totalPrice)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* 2. CLIENTES */}
              {mod === 'clients' ? (
                <View style={styles.gap12}>
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Buscar cliente por nome, e-mail ou cidade..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.searchInput, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {[
                      { id: 'all' as const, label: `Todos (${adminClients.length})` },
                      { id: 'ativo' as const, label: `Ativos (${adminClients.filter((c) => c.status === 'ativo').length})` },
                      { id: 'inativo' as const, label: `Inativos (${adminClients.filter((c) => c.status === 'inativo').length})` },
                    ].map((opt) => (
                      <Chip
                        key={opt.id}
                        label={opt.label}
                        selected={clientStatusFilter === opt.id}
                        onPress={() => setClientStatusFilter(opt.id)}
                      />
                    ))}
                  </ScrollView>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    {adminClients
                      .filter((c) => clientStatusFilter === 'all' || c.status === clientStatusFilter)
                      .filter((c) => !q || `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q))
                      .map((cli) => (
                        <View key={cli.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>{cli.name}</Text>
                            <Text style={[styles.sub, { color: palette.textMuted }]}>
                              {cli.email} · {cli.city} · {cli.bookingsCount} {cli.bookingsCount === 1 ? 'reserva' : 'reservas'}
                            </Text>
                          </View>
                          <StatusPill
                            label={cli.status === 'ativo' ? 'Ativo' : 'Inativo'}
                            tone={cli.status === 'ativo' ? 'success' : 'neutral'}
                          />
                          <Text style={[styles.cellTitle, { color: palette.primary }]}>
                            {formatBRL(cli.totalSpent)}
                          </Text>
                          <Button
                            label={cli.status === 'ativo' ? 'Inativar' : 'Ativar'}
                            size="sm"
                            variant="outline"
                            onPress={() => toggleClientStatus(cli.id)}
                          />
                        </View>
                      ))}
                  </View>
                </View>
              ) : null}

              {/* 3. PROFISSIONAIS */}
              {mod === 'chefs' ? (
                <View style={styles.gap12}>
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Buscar chef por nome, especialidade ou cidade..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.searchInput, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {[
                      { id: 'all' as const, label: `Todos (${chefs.length})` },
                      { id: 'approved' as const, label: `Aprovados (${chefs.filter((c) => c.approvalStatus === 'approved').length})` },
                      { id: 'pending' as const, label: `Pendentes (${chefs.filter((c) => c.approvalStatus === 'pending').length})` },
                      { id: 'suspended' as const, label: `Suspensos (${chefs.filter((c) => c.approvalStatus === 'suspended').length})` },
                    ].map((opt) => (
                      <Chip
                        key={opt.id}
                        label={opt.label}
                        selected={chefStatusFilter === opt.id}
                        onPress={() => setChefStatusFilter(opt.id)}
                      />
                    ))}
                  </ScrollView>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    {chefs
                      .filter((c) => chefStatusFilter === 'all' || c.approvalStatus === chefStatusFilter)
                      .filter((c) => !q || `${c.name} ${c.specialty} ${c.city}`.toLowerCase().includes(q))
                      .map((chef) => (
                        <View key={chef.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                          <CleanImage uri={chef.avatar} style={styles.avatarSm} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>{chef.name}</Text>
                            <Text style={[styles.sub, { color: palette.textMuted }]}>
                              {chef.city} · ★ {chef.rating.toFixed(2)} · {formatBRL(chef.startingPrice)}/p
                            </Text>
                          </View>
                          <StatusPill
                            label={APPROVAL_LABEL[chef.approvalStatus] ?? chef.approvalStatus}
                            tone={
                              chef.approvalStatus === 'approved'
                                ? 'success'
                                : chef.approvalStatus === 'pending'
                                  ? 'warning'
                                  : 'danger'
                            }
                          />
                        </View>
                      ))}
                  </View>
                </View>
              ) : null}

              {/* 4. VERIFICAÇÃO DE PROFISSIONAIS */}
              {mod === 'verification' ? (
                <View style={styles.gap12}>
                  {chefs.map((chef) => (
                    <View
                      key={chef.id}
                      style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}
                    >
                      <View style={styles.rowBetween}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 }}>
                          <CleanImage uri={chef.avatar} style={styles.avatarSm} />
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>{chef.name}</Text>
                            <Text style={[styles.sub, { color: palette.textMuted }]}>
                              {chef.specialty} · {chef.city}
                            </Text>
                          </View>
                        </View>
                        <StatusPill
                          label={APPROVAL_LABEL[chef.approvalStatus] ?? chef.approvalStatus}
                          tone={chef.approvalStatus === 'approved' ? 'success' : chef.approvalStatus === 'pending' ? 'warning' : 'danger'}
                        />
                        <Button
                          label={chef.approvalStatus === 'approved' ? 'Suspender' : 'Aprovar'}
                          size="sm"
                          variant={chef.approvalStatus === 'approved' ? 'outline' : 'primary'}
                          onPress={() =>
                            setChefApproval(
                              chef.id,
                              chef.approvalStatus === 'approved' ? 'suspended' : 'approved'
                            )
                          }
                        />
                      </View>
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 5. RESERVAS */}
              {mod === 'bookings' ? (
                <View style={styles.gap12}>
                  <TextInput
                    value={search}
                    onChangeText={setSearch}
                    placeholder="Buscar reserva por código, cliente ou chef..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.searchInput, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {[
                      { id: 'all', label: `Todas (${bookings.length})` },
                      { id: 'solicitado', label: 'Solicitado' },
                      { id: 'aceito', label: 'Aceito' },
                      { id: 'pago_simulado', label: 'Pago demo' },
                      { id: 'preparo', label: 'Em preparo' },
                      { id: 'concluido', label: 'Concluído' },
                      { id: 'cancelado', label: 'Cancelado' },
                    ].map((opt) => (
                      <Chip
                        key={opt.id}
                        label={opt.label}
                        selected={bookingStatusFilter === opt.id}
                        onPress={() => setBookingStatusFilter(opt.id)}
                      />
                    ))}
                  </ScrollView>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    {bookings
                      .filter((bk) => bookingStatusFilter === 'all' || bk.status === bookingStatusFilter)
                      .filter((bk) => {
                        if (!q) return true;
                        const chef = chefs.find((c) => c.id === bk.chefId);
                        return `${bk.code} ${bk.clientName} ${chef?.name ?? ''}`.toLowerCase().includes(q);
                      })
                      .map((bk) => {
                        const chef = chefs.find((c) => c.id === bk.chefId);
                        return (
                          <View key={bk.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                            <View style={{ flex: 1 }}>
                              <Text style={[styles.cellTitle, { color: palette.text }]}>
                                {bk.code} · {bk.clientName} → {chef?.name}
                              </Text>
                              <Text style={[styles.sub, { color: palette.textMuted }]}>
                                {formatDateBR(bk.date)} · {bk.guests} pessoas · {formatBRL(bk.totalPrice)}
                              </Text>
                            </View>
                            <StatusPill
                              label={BOOKING_LABEL[bk.status] ?? bk.status}
                              tone={
                                bk.status === 'concluido'
                                  ? 'success'
                                  : bk.status === 'cancelado'
                                    ? 'danger'
                                    : 'primary'
                              }
                            />
                            {bk.status === 'solicitado' ? (
                              <Button
                                label="Aceitar"
                                size="sm"
                                variant="outline"
                                onPress={() => updateBookingStatus(bk.id, 'aceito')}
                              />
                            ) : bk.status === 'aceito' ? (
                              <Button
                                label="Confirmar pgto"
                                size="sm"
                                variant="outline"
                                onPress={() => confirmSimulatedPayment(bk.id)}
                              />
                            ) : bk.status === 'em_andamento' ? (
                              <Button
                                label="Concluir"
                                size="sm"
                                variant="outline"
                                onPress={() => updateBookingStatus(bk.id, 'concluido')}
                              />
                            ) : null}
                          </View>
                        );
                      })}
                  </View>
                </View>
              ) : null}

              {/* 6. FINANCEIRO */}
              {mod === 'finance' ? (
                <View style={styles.gap16}>
                  <View style={styles.kpiRow}>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>GMV Demonstrativo</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatBRL(gmvTotal)}</Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Receita líquida plataforma</Text>
                      <Text style={[styles.kpiVal, { color: palette.primary }]}>{formatBRL(commissionsTotal)}</Text>
                    </View>
                    <View style={[styles.kpiCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Volume líquido dos chefs</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatBRL(chefNetTotal)}</Text>
                    </View>
                  </View>

                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>Transações detalhadas (Demo)</Text>
                    <Divider />
                    {bookings.slice(0, 10).map((bk) => {
                      const chef = chefs.find((c) => c.id === bk.chefId);
                      return (
                        <View key={bk.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                          <View style={{ flex: 1 }}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>
                              {bk.code} · {bk.clientName} → {chef?.name}
                            </Text>
                            <Text style={[styles.sub, { color: palette.textMuted }]}>
                              {formatDateBR(bk.date)} · Comissão {formatBRL(bk.platformFee)}
                            </Text>
                          </View>
                          <StatusPill label={BOOKING_LABEL[bk.status] ?? bk.status} tone="neutral" />
                          <Text style={[styles.cellTitle, { color: palette.primary }]}>{formatBRL(bk.totalPrice)}</Text>
                        </View>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {/* 7. COMISSÕES */}
              {mod === 'commissions' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>
                    Taxa padrão de comissão da plataforma (%)
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 10 }}>
                    <TextInput
                      value={commInput}
                      onChangeText={setCommInput}
                      keyboardType="numeric"
                      style={[styles.searchInput, { width: 100, backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text }]}
                    />
                    <Button
                      label="Salvar taxa"
                      onPress={() =>
                        updatePlatformSettings({
                          commissionPercent: Math.min(25, Math.max(4, parseInt(commInput, 10) || 10)),
                        })
                      }
                    />
                  </View>
                </View>
              ) : null}

              {/* 8. REPASSES DEMONSTRATIVOS */}
              {mod === 'payouts' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {payouts.map((p) => (
                    <View key={p.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>
                          {p.chefName} · {p.bookingCode}
                        </Text>
                        <Text style={[styles.sub, { color: palette.textMuted }]}>
                          Bruto {formatBRL(p.grossAmount)} · Taxa {formatBRL(p.commissionAmount)} · Líquido {formatBRL(p.netAmount)}
                        </Text>
                      </View>
                      <StatusPill label={p.status} tone={p.status === 'pago' ? 'success' : 'warning'} />
                      {p.status === 'pendente' ? (
                        <Button label="Liberar demo" size="sm" onPress={() => markPayoutPaid(p.id)} />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 9. CUPONS */}
              {mod === 'coupons' ? (
                <View style={styles.gap12}>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>Novo cupom</Text>
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      <TextInput
                        value={newCouponCode}
                        onChangeText={setNewCouponCode}
                        autoCapitalize="characters"
                        placeholder="Código (ex: V2LIMPO)"
                        placeholderTextColor={palette.textMuted}
                        style={[styles.searchInput, { flex: 1, minWidth: 160, backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text }]}
                      />
                      <TextInput
                        value={newCouponVal}
                        onChangeText={setNewCouponVal}
                        keyboardType="numeric"
                        style={[styles.searchInput, { width: 80, backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text }]}
                      />
                      <Chip
                        label="% Desconto"
                        selected={newCouponType === 'percent'}
                        onPress={() => setNewCouponType('percent')}
                      />
                      <Chip
                        label="R$ Fixo"
                        selected={newCouponType === 'fixed'}
                        onPress={() => setNewCouponType('fixed')}
                      />
                      <Button
                        label={newCouponType === 'percent' ? 'Criar %' : 'Criar R$'}
                        onPress={() => {
                          if (!newCouponCode.trim()) return;
                          const val = Math.max(5, parseInt(newCouponVal, 10) || 10);
                          addCoupon({
                            code: newCouponCode.trim().toUpperCase(),
                            description:
                              newCouponType === 'percent'
                                ? `${val}% de desconto (criado no Admin)`
                                : `${formatBRL(val)} de desconto (criado no Admin)`,
                            discountType: newCouponType,
                            value: val,
                            minOrder: 300,
                            active: true,
                          });
                          setNewCouponCode('');
                        }}
                      />
                    </View>
                  </View>

                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    {coupons.map((c) => (
                      <View key={c.code} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>{c.code}</Text>
                          <Text style={[styles.sub, { color: palette.textMuted }]}>{c.description}</Text>
                        </View>
                        <Switch
                          value={c.active}
                          onValueChange={() => toggleCouponActive(c.code)}
                          trackColor={{ false: palette.borderStrong, true: palette.primary }}
                        />
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* 10. CATEGORIAS */}
              {mod === 'categories' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {categories.map((cat) => (
                    <View key={cat.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>{cat.name}</Text>
                        <Text style={[styles.sub, { color: palette.textMuted }]}>{cat.description}</Text>
                      </View>
                      <Switch
                        value={cat.active}
                        onValueChange={() => toggleCategoryActive(cat.id)}
                        trackColor={{ false: palette.borderStrong, true: palette.primary }}
                      />
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 11. AVALIAÇÕES */}
              {mod === 'reviews' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {reviews.slice(0, 15).map((rev) => (
                    <View key={rev.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>
                          {rev.authorName} · ★ {rev.rating.toFixed(1)}
                        </Text>
                        <Text style={[styles.sub, { color: palette.textSecondary }]}>{rev.comment}</Text>
                      </View>
                      <Button
                        label={rev.visible ? 'Ocultar' : 'Exibir'}
                        size="sm"
                        variant="outline"
                        onPress={() => toggleReviewVisibility(rev.id)}
                      />
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 12. SUPORTE */}
              {mod === 'support' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {supportTickets.map((t) => (
                    <View key={t.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>
                          {t.requester} ({t.role})
                        </Text>
                        <Text style={[styles.sub, { color: palette.textSecondary }]}>{t.subject}</Text>
                      </View>
                      <StatusPill
                        label={t.status}
                        tone={t.status === 'fechado' ? 'success' : t.status === 'aberto' ? 'warning' : 'info'}
                      />
                      {t.status === 'aberto' ? (
                        <Button
                          label="Responder"
                          size="sm"
                          onPress={() => updateSupportTicketStatus(t.id, 'respondido')}
                        />
                      ) : null}
                      {t.status !== 'fechado' ? (
                        <Button
                          label="Encerrar"
                          size="sm"
                          variant="outline"
                          onPress={() => updateSupportTicketStatus(t.id, 'fechado')}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 13. DENÚNCIAS */}
              {mod === 'reports' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {reports.map((r) => (
                    <View key={r.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>{r.target}</Text>
                        <Text style={[styles.sub, { color: palette.textSecondary }]}>
                          {r.reason} · Por {r.reporter}
                        </Text>
                      </View>
                      <StatusPill label={r.status} tone={r.status === 'resolvido' ? 'success' : 'warning'} />
                      {r.status === 'aberto' ? (
                        <Button
                          label="Em análise"
                          size="sm"
                          variant="outline"
                          onPress={() => updateReportStatus(r.id, 'em_analise')}
                        />
                      ) : null}
                      {r.status !== 'resolvido' ? (
                        <Button
                          label="Resolver"
                          size="sm"
                          onPress={() => updateReportStatus(r.id, 'resolvido')}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 14. DISPUTAS */}
              {mod === 'disputes' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  {disputes.map((d) => (
                    <View key={d.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>
                          {d.bookingCode} · {formatBRL(d.amount)}
                        </Text>
                        <Text style={[styles.sub, { color: palette.textSecondary }]}>
                          {d.clientName} × {d.chefName} — {d.reason}
                        </Text>
                      </View>
                      <StatusPill label={d.status} tone={d.status === 'resolvida' ? 'success' : 'danger'} />
                      {d.status === 'aberta' ? (
                        <Button
                          label="Mediar"
                          size="sm"
                          variant="outline"
                          onPress={() => updateDisputeStatus(d.id, 'mediacao')}
                        />
                      ) : null}
                      {d.status !== 'resolvida' ? (
                        <Button
                          label="Resolver"
                          size="sm"
                          onPress={() => updateDisputeStatus(d.id, 'resolvida')}
                        />
                      ) : null}
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 16. SERVIÇOS (13 MODALIDADES) */}
              {mod === 'services' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>
                    13 Modalidades do Marketplace 360
                  </Text>
                  <Divider />
                  {ALL_SERVICE_MODALITIES.map((m) => {
                    const count = bookings.filter((b) => b.modalityId === m.id).length;
                    return (
                      <View key={m.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>{m.label}</Text>
                          <Text style={[styles.sub, { color: palette.textMuted }]}>
                            {m.shortDesc} · Fluxo {m.flowKind} · Min {m.minGuests} / Máx {m.maxGuests}
                          </Text>
                        </View>
                        <StatusPill label={`${count} reservas`} tone={count > 0 ? 'primary' : 'neutral'} />
                      </View>
                    );
                  })}
                </View>
              ) : null}

              {/* 17. ENTREGAS */}
              {mod === 'deliveries' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>
                    Operações de Entrega e Retirada ({deliveryBookings.length})
                  </Text>
                  <Divider />
                  {deliveryBookings.length === 0 ? (
                    <Text style={[styles.sub, { color: palette.textMuted }]}>
                      Nenhuma entrega registrada ainda.
                    </Text>
                  ) : (
                    deliveryBookings.map((b) => (
                      <View key={b.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            {b.code} · {b.menuTitle}
                          </Text>
                          <Text style={[styles.sub, { color: palette.textSecondary }]}>
                            {b.deliveryDetails?.fulfillmentMode ?? 'entrega_chef'} · Destinatário:{' '}
                            {b.deliveryDetails?.recipientName ?? b.clientName} · Tentativas:{' '}
                            {b.deliveryDetails?.attempts.length ?? 0}
                          </Text>
                        </View>
                        <StatusPill label={BOOKING_LABEL[b.status] ?? b.status} tone="info" />
                      </View>
                    ))
                  )}
                </View>
              ) : null}

              {/* 18. LIVE OPERACIONAL (RESTRITO A ATIVOS) */}
              {mod === 'live_map' ? (
                <View style={styles.gap12}>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>
                      DuChef Live Operacional ({activeLiveSessions.length} sessões ativas)
                    </Text>
                    <Text style={[styles.sub, { color: palette.textMuted }]}>
                      Privacidade LGPD: sessões encerradas, concluídas ou canceladas são automaticamente excluídas desta visão operacional.
                    </Text>
                  </View>
                  {activeLiveSessions.length === 0 ? (
                    <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>
                        Nenhuma rota ativa no momento. Inicie uma sessão DuChef Live em uma reserva paga.
                      </Text>
                    </View>
                  ) : (
                    activeLiveSessions.map((sess) => {
                      const chef = chefs.find((c) => c.id === sess.chefId);
                      return (
                        <View key={sess.id} style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                          <View style={styles.rowBetween}>
                            <Text style={[styles.cellTitle, { color: palette.text }]}>
                              {sess.bookingCode} · {chef?.name ?? sess.chefId} ({sess.modality})
                            </Text>
                            <StatusPill label={`~${sess.etaMinutes} min`} tone="primary" />
                          </View>
                          <LiveMapView
                            session={sess}
                            palette={palette}
                            chefName={chef?.name ?? 'Profissional'}
                          />
                        </View>
                      );
                    })
                  )}
                </View>
              ) : null}

              {/* 19. CANCELAMENTOS */}
              {mod === 'cancellations' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>
                    Cancelamentos ({cancelledBookings.length})
                  </Text>
                  <Divider />
                  {cancelledBookings.length === 0 ? (
                    <Text style={[styles.sub, { color: palette.textMuted }]}>Nenhum cancelamento registrado.</Text>
                  ) : (
                    cancelledBookings.map((b) => (
                      <View key={b.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            {b.code} · {b.clientName}
                          </Text>
                          <Text style={[styles.sub, { color: palette.textMuted }]}>
                            Motivo: {b.cancelReason ?? 'Cancelado em demonstração'}
                          </Text>
                        </View>
                        <StatusPill label={formatBRL(b.totalPrice)} tone="danger" />
                      </View>
                    ))
                  )}
                </View>
              ) : null}

              {/* 20. ESTORNOS DEMO */}
              {mod === 'refunds' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>Estornos simulados</Text>
                  <Divider />
                  {bookings
                    .filter((b) => b.paymentStatus === 'reembolsado_demo')
                    .map((b) => (
                      <View key={b.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            {b.code} · {b.clientName}
                          </Text>
                          <Text style={[styles.sub, { color: palette.textMuted }]}>{b.cancelReason ?? 'Estorno integral demo'}</Text>
                        </View>
                        <StatusPill label={`Estornado ${formatBRL(b.totalPrice)}`} tone="info" />
                      </View>
                    ))}
                  {bookings.filter((b) => b.paymentStatus === 'reembolsado_demo').length === 0 ? (
                    <Text style={[styles.sub, { color: palette.textMuted }]}>Nenhum estorno demonstrativo registrado.</Text>
                  ) : null}
                </View>
              ) : null}

              {/* 21. AUDITORIA */}
              {mod === 'audit' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <Text style={[styles.cardHead, { color: palette.text }]}>
                    Trilha de Auditoria ({auditLogs.length})
                  </Text>
                  <Divider />
                  {auditLogs.slice(0, 25).map((log) => (
                    <View key={log.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.cellTitle, { color: palette.text }]}>
                          {log.action} · {log.entityType}:{log.entityId}
                        </Text>
                        <Text style={[styles.sub, { color: palette.textSecondary }]}>{log.summary}</Text>
                      </View>
                      <StatusPill label={log.actorRole} tone="neutral" />
                    </View>
                  ))}
                </View>
              ) : null}

              {/* 22. SEGURANÇA & VERIFICAÇÃO */}
              {mod === 'security' ? (
                <View style={styles.gap12}>
                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>
                      Dossiês Sanitários & Profissionais ({verificationProfiles.length})
                    </Text>
                    <Divider />
                    {verificationProfiles.map((vp) => (
                      <View key={vp.chefId} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            {vp.legalName} ({vp.documentMasked})
                          </Text>
                          <Text style={[styles.sub, { color: palette.textSecondary }]}>
                            {vp.training} · Raio {vp.serviceAreaKm} km
                          </Text>
                        </View>
                        <StatusPill
                          label={vp.sanitaryDocStatus}
                          tone={vp.sanitaryDocStatus === 'revisado_demo' ? 'success' : 'warning'}
                        />
                        {vp.sanitaryDocStatus !== 'revisado_demo' ? (
                          <Button
                            label="Revisar (Demo)"
                            size="sm"
                            onPress={() =>
                              reviewVerificationProfile(
                                vp.chefId,
                                'revisado_demo',
                                'approved',
                                'Revisado em ambiente demonstrativo.'
                              )
                            }
                          />
                        ) : null}
                      </View>
                    ))}
                  </View>

                  <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                    <Text style={[styles.cardHead, { color: palette.text }]}>
                      Incidentes ({safetyIncidents.length}) & Bloqueios ({blockedUsers.length})
                    </Text>
                    <Divider />
                    {safetyIncidents.map((inc) => (
                      <View key={inc.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            {inc.bookingCode} · {inc.category}
                          </Text>
                          <Text style={[styles.sub, { color: palette.textSecondary }]}>{inc.description}</Text>
                        </View>
                        <StatusPill label={inc.status} tone="warning" />
                      </View>
                    ))}
                    {blockedUsers.map((bu) => (
                      <View key={bu.id} style={[styles.tableRow, { borderBottomColor: palette.border }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.cellTitle, { color: palette.text }]}>
                            Bloqueado: {bu.targetName} ({bu.targetRole})
                          </Text>
                          <Text style={[styles.sub, { color: palette.textMuted }]}>{bu.reason}</Text>
                        </View>
                        <StatusPill label="Bloqueado" tone="danger" />
                      </View>
                    ))}
                  </View>
                </View>
              ) : null}

              {/* 15. CONFIGURAÇÕES */}
              {mod === 'settings' ? (
                <View style={[styles.tableCard, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <View style={styles.rowBetween}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.cellTitle, { color: palette.text }]}>
                        Aprovação automática (Modo demonstração)
                      </Text>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>
                        Permite entrada direta de novos cadastros fictícios
                      </Text>
                    </View>
                    <Switch
                      value={platformSettings.autoApproveDemo}
                      onValueChange={(v) => updatePlatformSettings({ autoApproveDemo: v })}
                      trackColor={{ false: palette.borderStrong, true: palette.primary }}
                    />
                  </View>
                  <Divider />
                  <View style={{ gap: 8 }}>
                    <Text style={[styles.cellTitle, { color: palette.text }]}>
                      Custeio de cupons promocionais
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      <Chip
                        label="100% Plataforma (padrão)"
                        selected={platformSettings.discountFundingRule === 'platform'}
                        onPress={() => updatePlatformSettings({ discountFundingRule: 'platform' })}
                      />
                      <Chip
                        label="Dividido 50/50 Plataforma e Chef"
                        selected={platformSettings.discountFundingRule === 'split_50_50'}
                        onPress={() => updatePlatformSettings({ discountFundingRule: 'split_50_50' })}
                      />
                    </View>
                  </View>
                  <Divider />
                  <Button
                    label="Restaurar dados da demonstração"
                    variant="danger"
                    icon="refresh-outline"
                    onPress={() => resetDemoData()}
                  />
                </View>
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  shell: { flex: 1 },
  shellDesktop: { flexDirection: 'row' },
  sidebar: { width: 248, borderRightWidth: 1, justifyContent: 'space-between' },
  saasTag: { fontFamily: Fonts.bold, fontSize: 11, letterSpacing: 0.8, marginTop: 8 },
  sideItem: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 12, paddingVertical: 10, borderRadius: Radii.md },
  sideTxt: { fontFamily: Fonts.medium, fontSize: 14, flex: 1 },
  groupLabel: {
    fontFamily: Fonts.bold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 4,
  },
  topBar: { borderBottomWidth: 1, paddingHorizontal: 20, paddingBottom: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  topTitle: { fontFamily: Fonts.bold, fontSize: 22 },
  sub: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  iconBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  mainScroll: { padding: 20, paddingBottom: 40 },
  mainInner: { width: '100%', maxWidth: 1040, alignSelf: 'center' },
  gap16: { gap: 16 },
  gap12: { gap: 12 },
  kpiRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: { flexGrow: 1, minWidth: 195, borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 4 },
  kpiVal: { fontFamily: Fonts.bold, fontSize: 24 },
  tableCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 12 },
  cardHead: { fontFamily: Fonts.bold, fontSize: 17 },
  tableRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingBottom: 12, borderBottomWidth: 1, flexWrap: 'wrap' },
  cellTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  cellTxt: { fontFamily: Fonts.regular, fontSize: 14.5, flex: 1 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  searchInput: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 14, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 15 },
  avatarSm: { width: 40, height: 40, borderRadius: 20 },
});

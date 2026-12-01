import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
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
import { BrandLogo } from '@/src/components/ui/BrandLogo';
import {
  Chip,
  DuBadge,
  DuButton,
  DuCard,
  MetricBarChart,
  SectionHeader,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { MONTHLY_ADMIN_GROWTH } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

type AdminSection =
  | 'overview'
  | 'clients'
  | 'chefs'
  | 'bookings'
  | 'finance'
  | 'coupons'
  | 'categories'
  | 'reviews'
  | 'safety'
  | 'settings';

const NAV_ITEMS: { id: AdminSection; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { id: 'overview', label: 'Dashboard Geral', icon: 'stats-chart-outline' },
  { id: 'chefs', label: 'Profissionais & Aprovação', icon: 'shield-checkmark-outline' },
  { id: 'clients', label: 'Clientes', icon: 'people-outline' },
  { id: 'bookings', label: 'Contratações', icon: 'calendar-outline' },
  { id: 'finance', label: 'Financeiro & Comissões', icon: 'cash-outline' },
  { id: 'coupons', label: 'Cupons', icon: 'pricetag-outline' },
  { id: 'categories', label: 'Categorias', icon: 'grid-outline' },
  { id: 'reviews', label: 'Avaliações', icon: 'star-outline' },
  { id: 'safety', label: 'Denúncias & Disputas', icon: 'alert-circle-outline' },
  { id: 'settings', label: 'Configurações', icon: 'settings-outline' },
];

export default function AdminDashboardScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isDesktop = width >= 920;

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
    reports,
    disputes,
    platformSettings,
    setChefApproval,
    toggleCategoryActive,
    toggleCouponActive,
    addCoupon,
    toggleReviewVisibility,
    updateReportStatus,
    updateDisputeStatus,
    updatePlatformSettings,
    updateBookingStatus,
    setRole,
    resetDemoData,
  } = useDuChef();

  const [section, setSection] = useState<AdminSection>('overview');
  const [clientSearch, setClientSearch] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState('15');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'fixed'>('percent');
  const [commissionInput, setCommissionInput] = useState(String(platformSettings.commissionPercent));

  const pendingChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'pending'),
    [chefs]
  );
  const totalGMV = useMemo(
    () => bookings.reduce((acc, b) => acc + b.totalPrice, 0) + 382400,
    [bookings]
  );
  const totalCommissions = Math.round((totalGMV * platformSettings.commissionPercent) / 100);
  const openSafetyCount =
    reports.filter((r) => r.status !== 'resolvido').length +
    disputes.filter((d) => d.status !== 'resolvida').length;

  const filteredClients = useMemo(() => {
    const q = clientSearch.trim().toLowerCase();
    if (!q) return adminClients;
    return adminClients.filter((c) =>
      `${c.name} ${c.email} ${c.city}`.toLowerCase().includes(q)
    );
  }, [adminClients, clientSearch]);

  const handleCreateCoupon = () => {
    if (!newCouponCode.trim()) return;
    addCoupon({
      code: newCouponCode.trim().toUpperCase(),
      description: `Cupom demonstrativo criado no Admin (${newCouponType === 'percent' ? `${newCouponVal}%` : `R$ ${newCouponVal}`})`,
      discountType: newCouponType,
      value: Math.max(5, parseInt(newCouponVal, 10) || 10),
      minOrder: 300,
      active: true,
    });
    setNewCouponCode('');
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View style={[styles.layout, isDesktop && styles.layoutDesktop]}>
        {/* Desktop Sidebar */}
        {isDesktop ? (
          <View style={[styles.sidebar, { paddingTop: Math.max(insets.top + 16, 22) }]}>
            <View style={{ paddingHorizontal: 18, marginBottom: 18 }}>
              <BrandLogo size="sm" light />
              <Text style={styles.sidebarTag}>PAINEL ADMINISTRATIVO · DEMO</Text>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 4, paddingHorizontal: 10 }}>
              {NAV_ITEMS.map((item) => {
                const active = section === item.id;
                const badgeCount =
                  item.id === 'chefs'
                    ? pendingChefs.length
                    : item.id === 'safety'
                      ? openSafetyCount
                      : 0;
                return (
                  <Pressable
                    key={item.id}
                    onPress={() => setSection(item.id)}
                    style={[
                      styles.sideNavItem,
                      active && { backgroundColor: 'rgba(201,166,107,0.18)', borderColor: '#C9A66B' },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={18}
                      color={active ? '#C9A66B' : 'rgba(250,248,244,0.72)'}
                    />
                    <Text
                      style={[
                        styles.sideNavTxt,
                        { color: active ? '#FAF8F4' : 'rgba(250,248,244,0.75)' },
                      ]}
                      numberOfLines={1}
                    >
                      {item.label}
                    </Text>
                    {badgeCount > 0 ? (
                      <View style={styles.sideBadge}>
                        <Text style={styles.sideBadgeTxt}>{badgeCount}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.sidebarFooter}>
              <DuButton
                label="Voltar ao Demo Hub"
                variant="gold"
                size="sm"
                icon="swap-horizontal"
                onPress={() => router.push('/')}
                fullWidth
              />
            </View>
          </View>
        ) : null}

        {/* Main Content Column */}
        <View style={{ flex: 1 }}>
          {/* Top Bar */}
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
                  {NAV_ITEMS.find((i) => i.id === section)?.label}
                </Text>
                <Text style={[styles.topSub, { color: palette.textMuted }]}>
                  DuChef Admin · Dados 100% fictícios em tempo real
                </Text>
              </View>
              <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                <Pressable
                  onPress={toggleTheme}
                  style={[styles.iconCircle, { borderColor: palette.border }]}
                >
                  <Ionicons
                    name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                    size={18}
                    color={palette.text}
                  />
                </Pressable>
                {!isDesktop ? (
                  <DuButton label="Hub" size="sm" variant="gold" onPress={() => router.push('/')} />
                ) : null}
              </View>
            </View>

            {/* Mobile Horizontal Nav */}
            {!isDesktop ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: 8, paddingTop: 10 }}
              >
                {NAV_ITEMS.map((item) => (
                  <Chip
                    key={item.id}
                    label={item.label}
                    icon={item.icon}
                    selected={section === item.id}
                    onPress={() => setSection(item.id)}
                  />
                ))}
              </ScrollView>
            ) : null}
          </View>

          <ScrollView
            contentContainerStyle={styles.mainScroll}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.mainInner}>
              {/* 1. OVERVIEW & GROWTH INDICATORS */}
              {section === 'overview' ? (
                <View style={styles.gap16}>
                  <View style={styles.kpiGrid}>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>GMV Acumulado (Demo)</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatBRL(totalGMV)}</Text>
                      <DuBadge label="+24,6% MoM" tone="success" />
                    </DuCard>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>
                        Comissões ({platformSettings.commissionPercent}%)
                      </Text>
                      <Text style={[styles.kpiVal, { color: palette.forest }]}>
                        {formatBRL(totalCommissions)}
                      </Text>
                      <DuBadge label="Margem saudável" tone="gold" />
                    </DuCard>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Chefs Aprovados</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {chefs.filter((c) => c.approvalStatus === 'approved').length}/{chefs.length}
                      </Text>
                      <DuBadge label={`${pendingChefs.length} pendentes`} tone="warning" />
                    </DuCard>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>NPS & Satisfação</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>86 · 4.94★</Text>
                      <DuBadge label={`${reviews.length} avaliações`} tone="info" />
                    </DuCard>
                  </View>

                  <DuCard style={styles.gap10}>
                    <SectionHeader
                      title="Indicadores de crescimento (GMV Mensal)"
                      subtitle="Projeção demonstrativa dos últimos 6 meses"
                    />
                    <MetricBarChart
                      data={MONTHLY_ADMIN_GROWTH.map((m, idx) => ({
                        label: m.month,
                        value: m.gmv,
                        highlight: idx === MONTHLY_ADMIN_GROWTH.length - 1,
                      }))}
                      valueFormatter={(v) => `${Math.round(v / 1000)}k`}
                    />
                  </DuCard>

                  <View style={styles.kpiGrid}>
                    <DuCard style={[styles.kpiCard, { minWidth: 260 }]}>
                      <Text style={[styles.secTitle, { color: palette.text }]}>Ações rápidas</Text>
                      <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                        • {pendingChefs.length} perfis de chefs aguardando aprovação na curadoria.
                      </Text>
                      <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                        • {openSafetyCount} ocorrências de denúncias/disputas abertas.
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8, marginTop: 6, flexWrap: 'wrap' }}>
                        <DuButton label="Revisar chefs" size="sm" onPress={() => setSection('chefs')} />
                        <DuButton label="Abrir disputas" size="sm" variant="outline" onPress={() => setSection('safety')} />
                      </View>
                    </DuCard>
                  </View>
                </View>
              ) : null}

              {/* 2. CHEFS & APPROVAL QUEUE */}
              {section === 'chefs' ? (
                <View style={styles.gap14}>
                  <SectionHeader
                    title={`Fila de aprovação (${pendingChefs.length})`}
                    subtitle="Aprove novos chefs para que apareçam imediatamente no aplicativo do cliente"
                  />
                  {pendingChefs.map((chef) => (
                    <DuCard key={chef.id} style={{ gap: 10, borderColor: palette.champagne }}>
                      <View style={styles.row}>
                        <SmartImage uri={chef.avatar} style={styles.avatar} />
                        <View style={{ flex: 1 }}>
                          <DuBadge label="Pendente de aprovação" tone="warning" />
                          <Text style={[styles.itemTitle, { color: palette.text }]}>{chef.name}</Text>
                          <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                            {chef.title} · {chef.neighborhood}, {chef.city}
                          </Text>
                        </View>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <DuButton
                          label="Aprovar e Verificar"
                          size="sm"
                          icon="checkmark-circle"
                          onPress={() => setChefApproval(chef.id, 'approved', true)}
                        />
                        <DuButton
                          label="Recusar / Suspender"
                          size="sm"
                          variant="outline"
                          onPress={() => setChefApproval(chef.id, 'suspended', false)}
                        />
                      </View>
                    </DuCard>
                  ))}

                  <SectionHeader title={`Todos os profissionais (${chefs.length})`} />
                  {chefs.map((chef) => (
                    <DuCard key={chef.id} style={styles.rowBetweenWrap}>
                      <View style={[styles.row, { flex: 1, minWidth: 220 }]}>
                        <SmartImage uri={chef.avatar} style={styles.avatarSm} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.itemTitle, { color: palette.text }]}>{chef.name}</Text>
                          <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                            {chef.city} · ★ {chef.rating.toFixed(2)} · {formatBRL(chef.startingPrice)}/p
                          </Text>
                        </View>
                      </View>
                      <View style={styles.row}>
                        <DuBadge
                          label={chef.approvalStatus}
                          tone={
                            chef.approvalStatus === 'approved'
                              ? 'success'
                              : chef.approvalStatus === 'pending'
                                ? 'warning'
                                : 'danger'
                          }
                        />
                        <DuButton
                          label={chef.approvalStatus === 'approved' ? 'Suspender' : 'Aprovar'}
                          size="sm"
                          variant="outline"
                          onPress={() =>
                            setChefApproval(
                              chef.id,
                              chef.approvalStatus === 'approved' ? 'suspended' : 'approved'
                            )
                          }
                        />
                      </View>
                    </DuCard>
                  ))}
                </View>
              ) : null}

              {/* 3. CLIENTS MANAGEMENT */}
              {section === 'clients' ? (
                <View style={styles.gap14}>
                  <TextInput
                    value={clientSearch}
                    onChangeText={setClientSearch}
                    placeholder="Buscar cliente por nome, e-mail ou cidade..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                  />
                  {filteredClients.map((cli) => (
                    <DuCard key={cli.id} style={styles.rowBetweenWrap}>
                      <View style={{ flex: 1, minWidth: 200 }}>
                        <Text style={[styles.itemTitle, { color: palette.text }]}>{cli.name}</Text>
                        <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                          {cli.email} · {cli.city} · Desde {formatDateBR(cli.joinedAt)}
                        </Text>
                      </View>
                      <View style={styles.row}>
                        <DuBadge label={cli.tier} tone="gold" />
                        <Text style={[styles.itemTitle, { color: palette.forest }]}>
                          {formatBRL(cli.totalSpent)}
                        </Text>
                      </View>
                    </DuCard>
                  ))}
                </View>
              ) : null}

              {/* 4. BOOKINGS MANAGEMENT */}
              {section === 'bookings' ? (
                <View style={styles.gap12}>
                  <SectionHeader title={`Gestão de contratações (${bookings.length})`} />
                  {bookings.map((bk) => {
                    const chef = chefs.find((c) => c.id === bk.chefId);
                    return (
                      <DuCard key={bk.id} style={{ gap: 8 }}>
                        <View style={styles.rowBetweenWrap}>
                          <Text style={[styles.itemTitle, { color: palette.text }]}>
                            {bk.code} · {bk.clientName} → {chef?.name}
                          </Text>
                          <DuBadge label={bk.status.toUpperCase()} tone="gold" />
                        </View>
                        <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                          {bk.menuTitle} · {formatDateBR(bk.date)} · {bk.guests} convidados ·{' '}
                          {formatBRL(bk.totalPrice)}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          {bk.status !== 'concluido' ? (
                            <DuButton
                              label="Marcar concluído"
                              size="sm"
                              onPress={() => updateBookingStatus(bk.id, 'concluido')}
                            />
                          ) : null}
                          <DuButton
                            label="Abrir detalhes"
                            size="sm"
                            variant="outline"
                            onPress={() => router.push(`/booking/${bk.id}`)}
                          />
                        </View>
                      </DuCard>
                    );
                  })}
                </View>
              ) : null}

              {/* 5. FINANCE & COMMISSIONS */}
              {section === 'finance' ? (
                <View style={styles.gap16}>
                  <View style={styles.kpiGrid}>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Volume Total (GMV)</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>{formatBRL(totalGMV)}</Text>
                    </DuCard>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Receita de Comissões</Text>
                      <Text style={[styles.kpiVal, { color: palette.success }]}>
                        {formatBRL(totalCommissions)}
                      </Text>
                    </DuCard>
                    <DuCard style={styles.kpiCard}>
                      <Text style={[styles.kpiLbl, { color: palette.textMuted }]}>Repasses aos Chefs</Text>
                      <Text style={[styles.kpiVal, { color: palette.text }]}>
                        {formatBRL(totalGMV - totalCommissions)}
                      </Text>
                    </DuCard>
                  </View>

                  <DuCard style={styles.gap10}>
                    <Text style={[styles.secTitle, { color: palette.text }]}>
                      Taxa padrão de comissão da plataforma (%)
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 10 }}>
                      <TextInput
                        value={commissionInput}
                        onChangeText={setCommissionInput}
                        keyboardType="numeric"
                        style={[styles.input, { width: 100, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                      />
                      <DuButton
                        label="Atualizar taxa"
                        onPress={() =>
                          updatePlatformSettings({
                            commissionPercent: Math.min(25, Math.max(4, parseInt(commissionInput, 10) || 10)),
                          })
                        }
                      />
                    </View>
                  </DuCard>
                </View>
              ) : null}

              {/* 6. COUPONS */}
              {section === 'coupons' ? (
                <View style={styles.gap16}>
                  <DuCard style={styles.gap10}>
                    <Text style={[styles.secTitle, { color: palette.text }]}>
                      Criar novo cupom demonstrativo
                    </Text>
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                      Cupons criados aqui já funcionam imediatamente no checkout do cliente!
                    </Text>
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                      <TextInput
                        value={newCouponCode}
                        onChangeText={setNewCouponCode}
                        autoCapitalize="characters"
                        placeholder="Código (ex: GALA20)"
                        placeholderTextColor={palette.textMuted}
                        style={[styles.input, { flex: 1, minWidth: 160, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                      />
                      <TextInput
                        value={newCouponVal}
                        onChangeText={setNewCouponVal}
                        keyboardType="numeric"
                        placeholder="Valor"
                        placeholderTextColor={palette.textMuted}
                        style={[styles.input, { width: 90, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                      />
                    </View>
                    <View style={styles.row}>
                      <Chip
                        label="Percentual (%)"
                        selected={newCouponType === 'percent'}
                        onPress={() => setNewCouponType('percent')}
                      />
                      <Chip
                        label="Valor fixo (R$)"
                        selected={newCouponType === 'fixed'}
                        onPress={() => setNewCouponType('fixed')}
                      />
                      <DuButton label="Criar cupom" variant="gold" size="sm" onPress={handleCreateCoupon} />
                    </View>
                  </DuCard>

                  {coupons.map((c) => (
                    <DuCard key={c.code} style={styles.rowBetweenWrap}>
                      <View style={{ flex: 1, minWidth: 200 }}>
                        <View style={styles.row}>
                          <Text style={[styles.itemTitle, { color: palette.text }]}>{c.code}</Text>
                          <DuBadge
                            label={c.discountType === 'percent' ? `${c.value}% OFF` : `R$ ${c.value} OFF`}
                            tone="gold"
                          />
                        </View>
                        <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                          {c.description} · Usos: {c.usageCount}
                        </Text>
                      </View>
                      <Switch
                        value={c.active}
                        onValueChange={() => toggleCouponActive(c.code)}
                        trackColor={{ false: palette.borderStrong, true: palette.champagne }}
                      />
                    </DuCard>
                  ))}
                </View>
              ) : null}

              {/* 7. CATEGORIES */}
              {section === 'categories' ? (
                <View style={styles.gap12}>
                  <SectionHeader title={`Categorias gastronômicas (${categories.length})`} />
                  {categories.map((cat) => {
                    const count = chefs.filter((c) => c.categories.includes(cat.id)).length;
                    return (
                      <DuCard key={cat.id} style={styles.rowBetweenWrap}>
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.itemTitle, { color: palette.text }]}>{cat.name}</Text>
                          <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                            {count} profissionais associados · {cat.description}
                          </Text>
                        </View>
                        <Switch
                          value={cat.active}
                          onValueChange={() => toggleCategoryActive(cat.id)}
                          trackColor={{ false: palette.borderStrong, true: palette.champagne }}
                        />
                      </DuCard>
                    );
                  })}
                </View>
              ) : null}

              {/* 8. REVIEWS MODERATION */}
              {section === 'reviews' ? (
                <View style={styles.gap12}>
                  <SectionHeader title={`Moderação de avaliações (${reviews.length})`} />
                  {reviews.slice(0, 15).map((rev) => {
                    const chef = chefs.find((c) => c.id === rev.chefId);
                    return (
                      <DuCard key={rev.id} style={{ gap: 6 }}>
                        <View style={styles.rowBetweenWrap}>
                          <Text style={[styles.itemTitle, { color: palette.text }]}>
                            {rev.authorName} → {chef?.name}
                          </Text>
                          <DuBadge label={`★ ${rev.rating.toFixed(1)}`} tone="gold" />
                        </View>
                        <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                          {rev.comment}
                        </Text>
                        <View style={styles.rowBetweenWrap}>
                          <DuBadge
                            label={rev.visible ? 'Visível' : 'Oculta'}
                            tone={rev.visible ? 'success' : 'muted'}
                          />
                          <DuButton
                            label={rev.visible ? 'Ocultar' : 'Reexibir'}
                            size="sm"
                            variant="outline"
                            onPress={() => toggleReviewVisibility(rev.id)}
                          />
                        </View>
                      </DuCard>
                    );
                  })}
                </View>
              ) : null}

              {/* 9. REPORTS & DISPUTES */}
              {section === 'safety' ? (
                <View style={styles.gap16}>
                  <SectionHeader title={`Denúncias (${reports.length})`} />
                  {reports.map((rep) => (
                    <DuCard key={rep.id} style={{ gap: 8 }}>
                      <View style={styles.rowBetweenWrap}>
                        <Text style={[styles.itemTitle, { color: palette.text }]}>{rep.target}</Text>
                        <DuBadge
                          label={rep.status}
                          tone={rep.status === 'resolvido' ? 'success' : 'warning'}
                        />
                      </View>
                      <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                        {rep.reason} · Reportado por {rep.reporter}
                      </Text>
                      {rep.status !== 'resolvido' ? (
                        <DuButton
                          label="Marcar como resolvido"
                          size="sm"
                          onPress={() => updateReportStatus(rep.id, 'resolvido')}
                        />
                      ) : null}
                    </DuCard>
                  ))}

                  <SectionHeader title={`Disputas (${disputes.length})`} />
                  {disputes.map((disp) => (
                    <DuCard key={disp.id} style={{ gap: 8 }}>
                      <View style={styles.rowBetweenWrap}>
                        <Text style={[styles.itemTitle, { color: palette.text }]}>
                          {disp.bookingCode} · {formatBRL(disp.amount)}
                        </Text>
                        <DuBadge
                          label={disp.status}
                          tone={disp.status === 'resolvida' ? 'success' : 'danger'}
                        />
                      </View>
                      <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                        {disp.clientName} × {disp.chefName} — {disp.reason}
                      </Text>
                      {disp.status !== 'resolvida' ? (
                        <DuButton
                          label="Encerrar mediação"
                          size="sm"
                          variant="gold"
                          onPress={() => updateDisputeStatus(disp.id, 'resolvida')}
                        />
                      ) : null}
                    </DuCard>
                  ))}
                </View>
              ) : null}

              {/* 10. SETTINGS */}
              {section === 'settings' ? (
                <DuCard style={styles.gap14}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>
                    Configurações da Plataforma (Demo)
                  </Text>
                  <View style={styles.rowBetweenWrap}>
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.itemTitle, { color: palette.text }]}>
                        Aprovação automática de chefs verificados
                      </Text>
                      <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                        Habilita entrada expressa para chefs com selo de curadoria
                      </Text>
                    </View>
                    <Switch
                      value={platformSettings.autoApproveVerified}
                      onValueChange={(v) => updatePlatformSettings({ autoApproveVerified: v })}
                      trackColor={{ false: palette.borderStrong, true: palette.champagne }}
                    />
                  </View>

                  <View style={{ flexDirection: 'row', gap: 10, flexWrap: 'wrap' }}>
                    <DuButton
                      label="Alternar para App Cliente"
                      variant="outline"
                      onPress={() => {
                        setRole('client');
                        router.push('/(client)');
                      }}
                    />
                    <DuButton
                      label="Alternar para DuChef Pro"
                      variant="outline"
                      onPress={() => {
                        setRole('pro');
                        router.push('/(pro)');
                      }}
                    />
                    <DuButton
                      label="Restaurar dados da demonstração"
                      variant="danger"
                      icon="refresh-outline"
                      onPress={() => resetDemoData()}
                    />
                  </View>
                </DuCard>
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
  layout: { flex: 1 },
  layoutDesktop: { flexDirection: 'row' },
  sidebar: {
    width: 264,
    backgroundColor: '#0F2E24',
    borderRightWidth: 1,
    borderRightColor: 'rgba(201,166,107,0.25)',
    justifyContent: 'space-between',
    paddingBottom: 18,
  },
  sidebarTag: {
    color: '#C9A66B',
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 1.2,
    marginTop: 8,
  },
  sideNavItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  sideNavTxt: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5, flex: 1 },
  sideBadge: { backgroundColor: '#C9A66B', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  sideBadgeTxt: { color: '#0F2E24', fontFamily: Fonts.sansBold, fontSize: 11 },
  sidebarFooter: { paddingHorizontal: 14, paddingTop: 12 },
  topBar: { borderBottomWidth: 1, paddingHorizontal: 18, paddingBottom: 12 },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  topTitle: { fontFamily: Fonts.displayBold, fontSize: 22 },
  topSub: { fontFamily: Fonts.sans, fontSize: 12 },
  iconCircle: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  mainScroll: { padding: 18, paddingBottom: 40 },
  mainInner: { width: '100%', maxWidth: 1040, alignSelf: 'center' },
  gap16: { gap: 16 },
  gap14: { gap: 14 },
  gap12: { gap: 12 },
  gap10: { gap: 10 },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  kpiCard: { flexGrow: 1, minWidth: 195, gap: 6 },
  kpiLbl: { fontFamily: Fonts.sansMedium, fontSize: 12 },
  kpiVal: { fontFamily: Fonts.displayBold, fontSize: 24 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  itemTitle: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  smallTxt: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetweenWrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 },
  avatar: { width: 52, height: 52, borderRadius: 26 },
  avatarSm: { width: 42, height: 42, borderRadius: 21 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 13, paddingVertical: 10, fontFamily: Fonts.sans, fontSize: 14 },
});

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon, GastronomyIconName } from '@/src/components/ui/GastronomyIcon';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { calculateBookingPrice } from '@/src/services/pricing';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Chef } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';

type EventKind = 'aniversario' | 'casamento' | 'churrasco' | 'confraternizacao' | 'jantar' | 'corporativo';

type SupportRole = 'garcom' | 'bartender' | 'auxiliar';

interface SupportRoleSpec {
  id: SupportRole;
  label: string;
  icon: GastronomyIconName;
  flatFee: number;
  perGuests: number;
}

const EVENT_KIND_META: Record<EventKind, { label: string; icon: GastronomyIconName; chefCategory: string }> = {
  aniversario: { label: 'Aniversário', icon: 'festas', chefCategory: 'festas-e-eventos' },
  casamento: { label: 'Casamento', icon: 'casamentos', chefCategory: 'chef-em-casa' },
  churrasco: { label: 'Churrasco', icon: 'churrasqueiro', chefCategory: 'churrasqueiro' },
  confraternizacao: { label: 'Confraternização', icon: 'eventos', chefCategory: 'festas-e-eventos' },
  jantar: { label: 'Jantar', icon: 'chef_home', chefCategory: 'jantar-romantico' },
  corporativo: { label: 'Corporativo', icon: 'empresas', chefCategory: 'festas-e-eventos' },
};

const SUPPORT_ROLES: SupportRoleSpec[] = [
  { id: 'garcom', label: 'Garçom', icon: 'garcom', flatFee: 280, perGuests: 12 },
  { id: 'bartender', label: 'Bartender', icon: 'bartender', flatFee: 340, perGuests: 20 },
  { id: 'auxiliar', label: 'Auxiliar de cozinha', icon: 'auxiliar', flatFee: 220, perGuests: 25 },
];

const EVENT_PLANS: Record<
  EventKind,
  { timeline: string[]; equipment: string[]; shopping: string[] }
> = {
  aniversario: {
    timeline: ['16:00 montagem e mise en place', '18:00 recepção e entradas', '19:30 prato principal', '21:00 bolo e sobremesas', '22:30 desmontagem'],
    equipment: ['Faqueiro completo', 'Bandejas de serviço', 'Suporte para bolo', 'Cooler para bebidas'],
    shopping: ['Salgados e entradas', 'Ingredientes do prato principal', 'Bolo e sobremesas', 'Bebidas não alcoólicas'],
  },
  casamento: {
    timeline: ['14:00 montagem do salão', '17:00 cerimônia e recepção', '19:00 jantar empratado', '21:30 corte do bolo', '23:30 encerramento'],
    equipment: ['Louça e taças', 'Mesas de apoio', 'Iluminação de buffet', 'Equipamentos de aquecimento'],
    shopping: ['Menu degustação', 'Flores comestíveis', 'Bolo de casamento', 'Espumantes para brinde'],
  },
  churrasco: {
    timeline: ['11:00 acendimento e preparo', '12:30 entradas na brasa', '13:30 cortes principais', '15:00 acompanhamentos', '17:00 sobremesa'],
    equipment: ['Parrilla e carvão', 'Tábuas e facas', 'Coolers térmicos', 'Utensílios de brasa'],
    shopping: ['Cortes selecionados', 'Provoleta e pães', 'Guarnições', 'Carvão e lenha'],
  },
  confraternizacao: {
    timeline: ['18:00 recepção', '19:00 coquetel volante', '20:30 jantar', '22:00 sobremesas', '23:00 encerramento'],
    equipment: ['Estações de coquetel', 'Taças e copos', 'Aquecedores de buffet', 'Sinalização'],
    shopping: ['Canapés', 'Pratos principais', 'Sobremesas', 'Bebidas e gelo'],
  },
  jantar: {
    timeline: ['18:30 mise en place', '20:00 entrada', '20:45 principal', '22:00 sobremesa', '23:00 desmontagem'],
    equipment: ['Louça fina', 'Taças de vinho', 'Utensílios de servir', 'Velas e ambientação'],
    shopping: ['Ingredientes frescos', 'Vinhos sugeridos', 'Sobremesa', 'Pães artesanais'],
  },
  corporativo: {
    timeline: ['08:00 montagem', '09:00 coffee break', '12:30 almoço executivo', '15:30 coffee break', '17:30 encerramento'],
    equipment: ['Estações de café', 'Buffet executivo', 'Utensílios descartáveis premium', 'Sinalização de centros de custo'],
    shopping: ['Insumos de coffee break', 'Pratos executivos', 'Frutas', 'Bebidas'],
  },
};

const DATE_OPTIONS = Array.from({ length: 8 }, (_, i) => getRelativeIsoDate(i + 2));

export default function EventsScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();
  const { isDesktop } = useResponsive();
  const { palette, chefs, userProfile, requestQuote, showToast } = useDuChef();
  const { companies, createEvent, createTeam, updateEvent } = useDemoData();

  const [eventKind, setEventKind] = useState<EventKind>(
    params.mode === 'company' ? 'corporativo' : params.mode === 'team' ? 'casamento' : 'aniversario'
  );
  const [guests, setGuests] = useState(20);
  const [date, setDate] = useState(DATE_OPTIONS[0]);
  const [selectedChefIds, setSelectedChefIds] = useState<string[]>([]);
  const [supportRoles, setSupportRoles] = useState<SupportRole[]>(['garcom']);
  const [showPlan, setShowPlan] = useState(false);
  const [companyName, setCompanyName] = useState('Empresa Exemplo Ltda.');
  const [selectedCompanyId, setSelectedCompanyId] = useState('');
  const [costCenter, setCostCenter] = useState('CC-ADMIN-001');
  const [approver, setApprover] = useState('Marina (gestora demo)');
  const [approvalState, setApprovalState] = useState<'pendente' | 'aprovado'>('pendente');
  const [quotesCreated, setQuotesCreated] = useState(0);
  const [savedEventCode, setSavedEventCode] = useState<string | null>(null);

  const kindMeta = EVENT_KIND_META[eventKind];
  const activeCompanies = useMemo(() => companies.filter((company) => company.status === 'ativa'), [companies]);
  const selectedCompany = activeCompanies.find((company) => company.id === selectedCompanyId) ?? activeCompanies[0];

  const candidateChefs = useMemo(
    () =>
      chefs.filter(
        (c) =>
          c.approvalStatus === 'approved' &&
          (c.categories.includes(kindMeta.chefCategory) ||
            c.categories.includes('chef-em-casa') ||
            c.categories.includes('festas-e-eventos'))
      ),
    [chefs, kindMeta.chefCategory]
  );

  const selectedChefs = useMemo(
    () => chefListByIds(chefs, selectedChefIds),
    [chefs, selectedChefIds]
  );

  const professionalEstimateCents = selectedChefs.reduce(
    (acc, chef) => acc + Math.round(chef.startingPrice * 100) * guests,
    0
  );

  const supportEstimateCents = supportRoles.reduce((acc, roleId) => {
    const spec = SUPPORT_ROLES.find((r) => r.id === roleId);
    if (!spec) return acc;
    const count = Math.max(1, Math.ceil(guests / spec.perGuests));
    return acc + spec.flatFee * 100 * count;
  }, 0);

  const equipmentCents = Math.round(selectedChefs.length * 180 * 100);
  const totalCents = professionalEstimateCents + supportEstimateCents + equipmentCents;

  const unavailableSelected = selectedChefs.filter((c) => !c.availableDates.includes(date));

  const toggleChef = (chefId: string) => {
    setSelectedChefIds((prev) =>
      prev.includes(chefId) ? prev.filter((id) => id !== chefId) : [...prev, chefId]
    );
    setQuotesCreated(0);
  };

  const toggleSupportRole = (roleId: SupportRole) => {
    setSupportRoles((prev) =>
      prev.includes(roleId) ? prev.filter((r) => r !== roleId) : [...prev, roleId]
    );
  };

  const generateQuotes = () => {
    const eligible = selectedChefs.filter((chef) => chef.availableDates.includes(date));
    if (eligible.length === 0) {
      showToast('Nenhum profissional disponível', 'Selecione outra data ou outros profissionais.', 'warning');
      return;
    }
    eligible.forEach((chef) => {
      const menu = chef.menus[0];
      const pricing = calculateBookingPrice({
        pricePerGuest: menu?.pricePerGuest ?? chef.startingPrice,
        guests,
        ingredientProvider: 'chef',
        addons: [],
        distanceKm: chef.distanceKm,
        commissionPercent: 10,
        clientServiceFeePercent: 5,
      });
      requestQuote({
        chefId: chef.id,
        serviceType: `${kindMeta.label} · ${guests} convidados`,
        menuId: menu?.id,
        menuTitle: menu?.title,
        durationHours: menu?.durationHours,
        date,
        time: '19:00',
        guests,
        address: userProfile.address,
        dietaryNotes: `Evento ${kindMeta.label} demonstrativo. Equipe complementar: ${
          supportRoles.length > 0 ? supportRoles.join(', ') : 'não contratada'
        }.`,
        ingredientProvider: 'chef',
        estimatedTotal: pricing.totalPrice,
      });
    });
    setQuotesCreated(eligible.length);

    // V4: persist the event and its team in the shared local repository.
    const event = createEvent({
      kind: eventKind,
      title: `${kindMeta.label} · ${guests} convidados`,
      clientName: userProfile.name,
      companyId: params.mode === 'company' ? selectedCompany?.id : undefined,
      city: userProfile.city,
      date,
      time: '19:00',
      guests,
      budgetCents: totalCents,
      status: 'planejado',
      notes: `Orçamentos demo gerados para ${eligible.length} profissional(is).`,
    });
    const team = createTeam({
      eventId: event.id,
      leadChefId: eligible[0]?.id ?? selectedChefs[0]?.id ?? chefs[0]?.id ?? 'chef-1',
      roles: [
        ...eligible.map((chef, index) => ({
          id: `role-chef-${index}-${event.id}`,
          role: index === 0 ? 'Chef líder' : 'Chef',
          professionalId: chef.id,
          professionalName: chef.name,
          status: 'confirmado' as const,
          feeCents: Math.round(chef.startingPrice * 100 * guests),
        })),
        ...supportRoles.map((roleId, index) => {
          const spec = SUPPORT_ROLES.find((roleSpec) => roleSpec.id === roleId);
          return {
            id: `role-support-${index}-${event.id}`,
            role: spec?.label ?? roleId,
            professionalName: `${spec?.label ?? roleId} (equipe demo)`,
            status: 'confirmado' as const,
            feeCents: (spec?.flatFee ?? 250) * 100,
          };
        }),
      ],
      status: 'formacao',
    });
    updateEvent(event.id, { teamId: team.id });
    setSavedEventCode(event.code);

    showToast(
      `${eligible.length} orçamento(s) de equipe criado(s)`,
      `Evento ${event.code} salvo na base demo com equipe persistida.`,
      'success'
    );
  };

  const plan = EVENT_PLANS[eventKind];

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title={params.mode === 'company' ? 'DuChef Empresas' : 'Eventos & Equipes'}
          kicker={params.mode === 'company' ? 'EVENTOS CORPORATIVOS · DEMONSTRAÇÃO' : 'EQUIPES COMPLETAS · DEMONSTRAÇÃO'}
          subtitle="Monte a equipe, valide a disponibilidade individual e consolide um orçamento demonstrativo."
          icon={params.mode === 'company' ? 'empresas' : 'eventos'}
          onBack={() => router.back()}
        />

        <ResponsiveGrid columns={isDesktop ? 3 : 2} gap={12}>
          <StatTile label="Evento" value={kindMeta.label} icon={kindMeta.icon} tone="primary" />
          <StatTile label="Convidados" value={String(guests)} icon="familia" />
          <StatTile label="Data" value={formatDateBR(date)} icon="agenda" />
        </ResponsiveGrid>

        <View style={{ marginTop: 16 }}>
          <SectionCard title="1. Tipo de evento" icon="eventos">
            <View style={styles.wrapRow}>
              {(Object.keys(EVENT_KIND_META) as EventKind[]).map((kind) => (
                <Chip
                  key={kind}
                  label={EVENT_KIND_META[kind].label}
                  icon="calendar-outline"
                  selected={eventKind === kind}
                  onPress={() => {
                    setEventKind(kind);
                    setQuotesCreated(0);
                  }}
                />
              ))}
            </View>
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="2. Data, convidados e estrutura" icon="agenda">
            <Text style={[styles.label, { color: palette.text }]}>Data do evento</Text>
            <View style={styles.wrapRow}>
              {DATE_OPTIONS.map((iso) => (
                <Chip key={iso} label={formatDateBR(iso)} selected={date === iso} onPress={() => setDate(iso)} />
              ))}
            </View>
            <Text style={[styles.label, { color: palette.text }]}>Convidados: {guests}</Text>
            <View style={styles.stepperRow}>
              <Pressable
                onPress={() => setGuests((g) => Math.max(6, g - 2))}
                style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                accessibilityLabel="Diminuir convidados"
              >
                <Ionicons name="remove" size={18} color={palette.text} />
              </Pressable>
              <Text style={[styles.stepperValue, { color: palette.text }]}>{guests} pessoas</Text>
              <Pressable
                onPress={() => setGuests((g) => Math.min(200, g + 2))}
                style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                accessibilityLabel="Aumentar convidados"
              >
                <Ionicons name="add" size={18} color={palette.text} />
              </Pressable>
            </View>
            <Text style={[styles.label, { color: palette.text }]}>Equipe complementar</Text>
            <View style={styles.wrapRow}>
              {SUPPORT_ROLES.map((role) => (
                <Chip
                  key={role.id}
                  label={`${role.label} · ${Math.max(1, Math.ceil(guests / role.perGuests))}x`}
                  selected={supportRoles.includes(role.id)}
                  onPress={() => toggleSupportRole(role.id)}
                />
              ))}
            </View>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Equipe complementar é uma estimativa demonstrativa por convidados. Profissionais
              individuais precisam ser validados um a um.
            </Text>
          </SectionCard>
        </View>

        {params.mode === 'company' ? (
          <View style={{ marginTop: 12 }}>
            <SectionCard title="Aprovação corporativa" icon="empresas">
              <Text style={[styles.label, { color: palette.text }]}>Empresa cadastrada no Admin</Text>
              <View style={styles.wrapRow}>
                {activeCompanies.slice(0, 8).map((company) => (
                  <Chip
                    key={company.id}
                    label={company.name}
                    selected={selectedCompany?.id === company.id}
                    onPress={() => {
                      setSelectedCompanyId(company.id);
                      setCompanyName(company.name);
                      setCostCenter(company.costCenters[0]?.label ?? costCenter);
                    }}
                  />
                ))}
              </View>
              {activeCompanies.length === 0 ? (
                <Text style={[styles.hint, { color: palette.warning }]}>Nenhuma empresa ativa; crie ou ative no Admin → Empresas.</Text>
              ) : (
                <Text style={[styles.hint, { color: palette.textMuted }]}>
                  {selectedCompany?.status === 'ativa' ? `Empresa ativa · aprovação ${selectedCompany.approvalRequired ? 'obrigatória' : 'não obrigatória'}` : 'Selecione uma empresa ativa.'}
                </Text>
              )}
              <TextInput
                value={companyName}
                onChangeText={setCompanyName}
                style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
              />
              <View style={styles.twoFields}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: palette.text }]}>Centro de custo</Text>
                  <TextInput
                    value={costCenter}
                    onChangeText={setCostCenter}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.label, { color: palette.text }]}>Aprovador</Text>
                  <TextInput
                    value={approver}
                    onChangeText={setApprover}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                </View>
              </View>
              <View style={styles.wrapRow}>
                <Chip
                  label="Aguardando aprovação"
                  selected={approvalState === 'pendente'}
                  onPress={() => setApprovalState('pendente')}
                />
                <Chip
                  label="Aprovar internamente (Demo)"
                  selected={approvalState === 'aprovado'}
                  onPress={() => {
                    setApprovalState('aprovado');
                    showToast('Aprovação interna simulada', `${approver} aprovou ${costCenter}.`, 'success');
                  }}
                />
              </View>
            </SectionCard>
          </View>
        ) : null}

        <View style={{ marginTop: 12 }}>
          <SectionCard
            title="3. Profissionais da equipe"
            subtitle={`${selectedChefs.length} selecionado(s) · ${candidateChefs.length} disponíveis para ${kindMeta.label}`}
            icon="chef"
          >
            <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
              {candidateChefs.slice(0, isDesktop ? 9 : 6).map((chef) => {
                const selected = selectedChefIds.includes(chef.id);
                const available = chef.availableDates.includes(date);
                return (
                  <Pressable
                    key={chef.id}
                    onPress={() => toggleChef(chef.id)}
                    style={[
                      styles.chefCard,
                      {
                        backgroundColor: selected ? palette.primarySoft : palette.surface,
                        borderColor: selected ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <CleanImage uri={chef.avatar} style={styles.avatar} />
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
                        {chef.name}
                      </Text>
                      <Text style={[styles.hint, { color: palette.textSecondary }]} numberOfLines={1}>
                        {chef.specialty}
                      </Text>
                      <View style={styles.wrapRow}>
                        <StatusPill
                          label={available ? 'Disponível na data' : 'Indisponível na data'}
                          tone={available ? 'success' : 'warning'}
                        />
                        <StatusPill label={`${formatBRL(chef.startingPrice)}/p`} tone="neutral" />
                      </View>
                    </View>
                    <Ionicons
                      name={selected ? 'checkmark-circle' : 'add-circle-outline'}
                      size={22}
                      color={selected ? palette.primary : palette.textMuted}
                    />
                  </Pressable>
                );
              })}
            </ResponsiveGrid>
            {unavailableSelected.length > 0 ? (
              <ErrorBanner
                title="Conflito de disponibilidade"
                message={`${unavailableSelected.map((c) => c.name).join(', ')} não está disponível em ${formatDateBR(
                  date
                )}. Esses profissionais não gerarão propostas até você escolher outra data.`}
                tone="warning"
              />
            ) : null}
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="4. Orçamento consolidado" icon="pagamentos">
            <BudgetRow label={`Profissionais (${selectedChefs.length})`} value={formatCents(professionalEstimateCents)} />
            <BudgetRow label={`Equipe complementar (${supportRoles.length})`} value={formatCents(supportEstimateCents)} />
            <BudgetRow label="Equipamentos e logística (demo)" value={formatCents(equipmentCents)} />
            <Divider />
            <View style={styles.totalRow}>
              <Text style={[styles.totalLabel, { color: palette.text }]}>Total demonstrativo</Text>
              <Text style={[styles.totalValue, { color: palette.primary }]}>{formatCents(totalCents)}</Text>
            </View>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Valor médio por convidado: {formatCents(Math.round(totalCents / Math.max(1, guests)))}
            </Text>
            <View style={styles.wrapRow}>
              <Button
                label="Gerar orçamentos para a equipe"
                icon="document-text-outline"
                onPress={generateQuotes}
                disabled={selectedChefs.length === 0}
              />
              <Button
                label={showPlan ? 'Ocultar plano operacional' : 'Ver cronograma e compras'}
                variant="outline"
                onPress={() => setShowPlan((v) => !v)}
              />
            </View>
            {quotesCreated > 0 ? (
              <View style={[styles.successBox, { backgroundColor: palette.successSoft, borderColor: palette.success }]}>
                <Ionicons name="checkmark-circle" size={20} color={palette.success} />
                <Text style={[styles.hint, { color: palette.success, flex: 1 }]}>
                  {quotesCreated} proposta(s) demonstrativas criadas. Abra Pedidos para comparar e aceitar.
                  {savedEventCode ? ` Evento ${savedEventCode} e equipe salvos localmente.` : ''}
                </Text>
                <Button label="Ver pedidos" size="sm" variant="outline" onPress={() => router.push('/client/bookings')} />
              </View>
            ) : null}
          </SectionCard>
        </View>

        {showPlan ? (
          <View style={{ marginTop: 12 }}>
            <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
              <SectionCard title="Cronograma" icon="agenda">
                {plan.timeline.map((item) => (
                  <View key={item} style={styles.planRow}>
                    <Ionicons name="time-outline" size={15} color={palette.primary} />
                    <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{item}</Text>
                  </View>
                ))}
              </SectionCard>
              <SectionCard title="Equipamentos" icon="equipamentos">
                {plan.equipment.map((item) => (
                  <View key={item} style={styles.planRow}>
                    <SemanticIcon name="equipamentos" size={15} color={palette.primary} />
                    <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{item}</Text>
                  </View>
                ))}
              </SectionCard>
              <SectionCard title="Lista de compras" icon="compras">
                {plan.shopping.map((item) => (
                  <View key={item} style={styles.planRow}>
                    <SemanticIcon name="ingredientes" size={15} color={palette.primary} />
                    <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{item}</Text>
                  </View>
                ))}
              </SectionCard>
            </ResponsiveGrid>
          </View>
        ) : null}

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Observações da demonstração" icon="seguranca_alimentar" tone="secondary">
            <Text style={[styles.hint, { color: palette.textSecondary }]}>
              Este módulo consolida orçamento e valida a disponibilidade de cada profissional, mas não
              contrata equipes reais. Propostas geradas usam os mesmos motores de preço, agenda e
              restrições alimentares do restante do aplicativo.
            </Text>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

function chefListByIds(chefs: Chef[], ids: string[]): Chef[] {
  return ids.map((id) => chefs.find((c) => c.id === id)).filter((c): c is Chef => Boolean(c));
}

function formatCents(cents: number): string {
  return formatBRL(Math.round(cents) / 100);
}

function BudgetRow({ label, value }: { label: string; value: string }) {
  const { palette } = useDuChef();
  return (
    <View style={styles.budgetRow}>
      <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>{label}</Text>
      <Text style={[styles.budgetValue, { color: palette.text }]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  stepperBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepperValue: { fontFamily: Fonts.bold, fontSize: 17 },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
  },
  twoFields: { flexDirection: 'row', gap: 10 },
  chefCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  chefName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  budgetRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  budgetValue: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  totalRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  totalLabel: { fontFamily: Fonts.bold, fontSize: 15 },
  totalValue: { fontFamily: Fonts.bold, fontSize: 21 },
  successBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  planRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
});

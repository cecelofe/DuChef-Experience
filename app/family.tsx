import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, StatTile } from '@/src/components/ui/Layout';
import { ALLERGY_OPTIONS } from '@/src/data/seed';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { RecurrenceFrequency, ServiceModalityId } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';

const FREQUENCY_LABEL: Record<RecurrenceFrequency, string> = {
  semanal: 'Semanal',
  quinzenal: 'Quinzenal',
  mensal: 'Mensal',
  refeicoes_semana: 'Refeições da semana',
  entregas_recorrentes: 'Entregas recorrentes',
  evento_repetido: 'Evento repetido',
};

const MODALITY_OPTIONS: { id: ServiceModalityId; label: string }[] = [
  { id: 'contratacao_recorrente', label: 'Chef fixo residencial' },
  { id: 'refeicoes_personalizadas', label: 'Refeições personalizadas' },
  { id: 'marmitas', label: 'Marmitas semanais' },
  { id: 'entregas_gastronomicas', label: 'Entregas gastronômicas' },
];

export default function FamilyScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const {
    palette,
    chefs,
    userProfile,
    recurringPlans,
    createRecurringPlan,
    updateRecurringPlanStatus,
    showToast,
  } = useDuChef();
  const { families, addFamilyMember, removeFamilyMember } = useDemoData();
  const family =
    families.find((item) => item.ownerName === userProfile.name) ?? families[0];
  const members = family?.members ?? [];

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );
  const [chefId, setChefId] = useState(approvedChefs[0]?.id ?? '');
  const chef = approvedChefs.find((c) => c.id === chefId) ?? approvedChefs[0];

  const [frequency, setFrequency] = useState<RecurrenceFrequency>('semanal');
  const [modalityId, setModalityId] = useState<ServiceModalityId>('contratacao_recorrente');
  const [startDate, setStartDate] = useState(
    approvedChefs[0]?.availableDates[0] ?? getRelativeIsoDate(3)
  );
  const [time, setTime] = useState('19:00');
  const [guests, setGuests] = useState(4);
  const [estimatedPerOccurrence, setEstimatedPerOccurrence] = useState(
    chef ? chef.startingPrice * 4 : 400
  );

  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRestrictions, setNewMemberRestrictions] = useState<string[]>([]);

  // A client sees only their own recurring plans.
  const myRecurringPlans = recurringPlans.filter(
    (p) => p.clientName === userProfile.name
  );
  const activePlans = myRecurringPlans.filter((p) => p.status !== 'cancelada');
  const weeklyPlan = useMemo(() => {
    const menus = chef?.menus ?? [];
    const labels = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];
    return labels.map((label, index) => ({
      day: label,
      iso: getRelativeIsoDate(index + 1),
      title: menus[index % Math.max(1, menus.length)]?.title ?? 'Menu do chef',
      note: index === 6 ? 'Almoço em família' : index % 2 === 0 ? 'Jantar' : 'Almoço',
    }));
  }, [chef]);

  const addMember = () => {
    const clean = newMemberName.trim();
    if (clean.length < 2) {
      showToast('Nome inválido', 'Informe ao menos 2 caracteres.', 'warning');
      return;
    }
    if (!family) {
      showToast('Família indisponível', 'Nenhum perfil familiar foi inicializado.', 'warning');
      return;
    }
    addFamilyMember(family.id, {
      name: clean,
      ageGroup: 'adulto',
      restrictions: newMemberRestrictions,
      preferences: [],
    });
    setNewMemberName('');
    setNewMemberRestrictions([]);
    showToast('Membro adicionado', clean, 'success');
  };

  const startPlan = () => {
    if (!chef) return;
    const ok = createRecurringPlan({
      chefId: chef.id,
      modalityId,
      frequency,
      startDateIso: startDate,
      time,
      guests,
      estimatedPerOccurrence,
    });
    if (ok) {
      // The context feedback already announces the generated REC code.
      return;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll>
        <PageHeader
          title="Família & Chef fixo"
          kicker="PLANEJAMENTO RECORRENTE · DEMONSTRAÇÃO"
          subtitle="Perfis familiares, restrições individuais e refeições recorrentes com o mesmo chef."
          icon="familia"
          onBack={() => router.back()}
          right={<StatusPill label={`${activePlans.length} planos ativos`} tone="primary" />}
        />

        <ResponsiveGrid columns={isDesktop ? 3 : 2} gap={12}>
          <StatTile label="Membros" value={String(members.length)} icon="familia" tone="primary" />
          <StatTile label="Plano" value={FREQUENCY_LABEL[frequency]} icon="agenda" />
          <StatTile
            label="Estimativa"
            value={formatBRL(estimatedPerOccurrence)}
            hint="por ocorrência demo"
            icon="pagamentos"
          />
        </ResponsiveGrid>

        <View style={{ marginTop: 16 }}>
          <SectionCard title="Perfis familiares" subtitle="Restrições individuais por membro" icon="familia">
            {members.map((member) => (
              <View
                key={member.id}
                style={[styles.memberRow, { borderColor: palette.border }]}
              >
                <View style={[styles.memberAvatar, { backgroundColor: palette.primarySoft }]}>
                  <Ionicons name="person-outline" size={18} color={palette.primary} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.memberName, { color: palette.text }]}>{member.name}</Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]} numberOfLines={1}>
                    {member.restrictions.length > 0
                      ? `Restrições: ${member.restrictions.join(', ')}`
                      : 'Sem restrições declaradas'}
                  </Text>
                </View>
                {member.id !== family?.members[0]?.id ? (
                  <Pressable
                    onPress={() => family && removeFamilyMember(family.id, member.id)}
                    accessibilityLabel={`Remover ${member.name}`}
                  >
                    <Ionicons name="trash-outline" size={18} color={palette.danger} />
                  </Pressable>
                ) : (
                  <StatusPill label="Titular" tone="neutral" />
                )}
              </View>
            ))}
            <Divider />
            <Text style={[styles.label, { color: palette.text }]}>Adicionar membro</Text>
            <View style={styles.twoFields}>
              <TextInput
                value={newMemberName}
                onChangeText={setNewMemberName}
                placeholder="Nome do familiar"
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.input,
                  { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                ]}
              />
              <Button label="Adicionar" size="sm" onPress={addMember} />
            </View>
            <View style={styles.wrapRow}>
              {ALLERGY_OPTIONS.slice(0, 6).map((tag) => (
                <Chip
                  key={tag}
                  label={tag}
                  selected={newMemberRestrictions.includes(tag)}
                  onPress={() =>
                    setNewMemberRestrictions((prev) =>
                      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
                    )
                  }
                />
              ))}
            </View>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Perfis familiares desta tela são memória de sessão demonstrativa. Não representam
              cadastro oficial de terceiros nem armazenam documentos.
            </Text>
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Criar chef fixo" subtitle="Recorrência validada por ocorrência" icon="agenda">
            <Text style={[styles.label, { color: palette.text }]}>Profissional</Text>
            <View style={styles.wrapRow}>
              {approvedChefs.slice(0, 6).map((c) => (
                <Chip
                  key={c.id}
                  label={c.name}
                  selected={chefId === c.id}
                  onPress={() => {
                    setChefId(c.id);
                    setEstimatedPerOccurrence(c.startingPrice * guests);
                    setStartDate(c.availableDates[0] ?? getRelativeIsoDate(3));
                  }}
                />
              ))}
            </View>
            {chef ? (
              <View style={styles.chefRow}>
                <CleanImage uri={chef.avatar} style={styles.chefAvatar} />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.memberName, { color: palette.text }]}>{chef.name}</Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]} numberOfLines={1}>
                    {chef.specialty} · agenda demonstrativa com {chef.availableDates.length} datas
                  </Text>
                </View>
                <StatusPill label={`${formatBRL(chef.startingPrice)}/p`} tone="primary" />
              </View>
            ) : null}
            <Text style={[styles.label, { color: palette.text }]}>Frequência</Text>
            <View style={styles.wrapRow}>
              {(['semanal', 'quinzenal', 'mensal'] as RecurrenceFrequency[]).map((freq) => (
                <Chip
                  key={freq}
                  label={FREQUENCY_LABEL[freq]}
                  selected={frequency === freq}
                  onPress={() => setFrequency(freq)}
                />
              ))}
            </View>
            <Text style={[styles.label, { color: palette.text }]}>Formato</Text>
            <View style={styles.wrapRow}>
              {MODALITY_OPTIONS.map((mode) => (
                <Chip
                  key={mode.id}
                  label={mode.label}
                  selected={modalityId === mode.id}
                  onPress={() => setModalityId(mode.id)}
                />
              ))}
            </View>
            <View style={styles.twoFields}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: palette.text }]}>Início</Text>
                <TextInput
                  value={startDate}
                  onChangeText={setStartDate}
                  placeholder="AAAA-MM-DD"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                  ]}
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: palette.text }]}>Horário</Text>
                <TextInput
                  value={time}
                  onChangeText={setTime}
                  placeholder="HH:MM"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                  ]}
                />
              </View>
            </View>
            <View style={styles.stepperRow}>
              <Text style={[styles.label, { color: palette.text }]}>Convidados: {guests}</Text>
              <Pressable
                onPress={() => setGuests((g) => Math.max(1, g - 1))}
                style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                accessibilityLabel="Diminuir convidados"
              >
                <Ionicons name="remove" size={16} color={palette.text} />
              </Pressable>
              <Pressable
                onPress={() => setGuests((g) => Math.min(40, g + 1))}
                style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                accessibilityLabel="Aumentar convidados"
              >
                <Ionicons name="add" size={16} color={palette.text} />
              </Pressable>
            </View>
            <View style={styles.twoFields}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.label, { color: palette.text }]}>Estimativa por ocorrência (R$)</Text>
                <TextInput
                  value={String(estimatedPerOccurrence)}
                  onChangeText={(value) => {
                    const parsed = Number(value);
                    setEstimatedPerOccurrence(Number.isFinite(parsed) ? Math.max(0, parsed) : 0);
                  }}
                  keyboardType="numeric"
                  style={[
                    styles.input,
                    { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                  ]}
                />
              </View>
              <Button label="Criar plano recorrente" onPress={startPlan} style={{ alignSelf: 'flex-end' }} />
            </View>
            <ErrorBanner
              title="Regras de recorrência preservadas"
              message="O motor valida conflitos, datas passadas e disponibilidade do chef. Nenhuma cobrança automática real será gerada."
              tone="warning"
            />
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Planejamento semanal" subtitle="Sugestão demonstrativa com o chef selecionado" icon="receitas">
            <ResponsiveGrid columns={isDesktop ? 4 : 2} gap={10}>
              {weeklyPlan.map((day) => (
                <View
                  key={day.day}
                  style={[styles.dayCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
                >
                  <Text style={[styles.dayLabel, { color: palette.primary }]}>{day.day}</Text>
                  <Text style={[styles.dayTitle, { color: palette.text }]} numberOfLines={2}>
                    {day.title}
                  </Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]}>{day.note}</Text>
                  <Text style={[styles.hint, { color: palette.textMuted }]}>{formatDateBR(day.iso)}</Text>
                </View>
              ))}
            </ResponsiveGrid>
            <Text style={[styles.hint, { color: palette.textMuted }]}>
              Planejamento apenas visual; nenhuma refeição é produzida ou entregue.
            </Text>
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Planos recorrentes" icon="agenda">
            {myRecurringPlans.length === 0 ? (
              <EmptyState
                icon="repeat-outline"
                title="Nenhum plano recorrente"
                description="Crie um chef fixo acima para visualizar pausas, reagendamentos e cancelamentos."
              />
            ) : (
              myRecurringPlans.slice(0, 8).map((plan) => {
                const planChef = chefs.find((c) => c.id === plan.chefId);
                return (
                  <View key={plan.id} style={[styles.planCard, { borderColor: palette.border }]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1, minWidth: 0 }}>
                        <Text style={[styles.memberName, { color: palette.text }]} numberOfLines={1}>
                          {plan.code} · {planChef?.name ?? 'Profissional'}
                        </Text>
                        <Text style={[styles.hint, { color: palette.textSecondary }]}>
                          {FREQUENCY_LABEL[plan.frequency]} · {plan.time} · {plan.guests} pessoas ·{' '}
                          {formatBRL(plan.estimatedPerOccurrence)}
                        </Text>
                      </View>
                      <StatusPill
                        label={plan.status === 'ativa' ? 'Ativa' : plan.status === 'pausada' ? 'Pausada' : 'Cancelada'}
                        tone={plan.status === 'ativa' ? 'success' : plan.status === 'pausada' ? 'warning' : 'danger'}
                      />
                    </View>
                    {plan.status !== 'cancelada' ? (
                      <View style={styles.wrapRow}>
                        <Button
                          label={plan.status === 'ativa' ? 'Pausar' : 'Retomar'}
                          size="sm"
                          variant="outline"
                          onPress={() =>
                            updateRecurringPlanStatus(plan.id, plan.status === 'ativa' ? 'pausada' : 'ativa')
                          }
                        />
                        <Button
                          label="Cancelar plano"
                          size="sm"
                          variant="danger"
                          onPress={() => updateRecurringPlanStatus(plan.id, 'cancelada')}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              })
            )}
          </SectionCard>
        </View>

        <View style={{ marginTop: 12 }}>
          <SectionCard title="Atalhos" icon="ia" tone="secondary">
            <View style={styles.wrapRow}>
              <Button label="Ver chefs" variant="outline" size="sm" onPress={() => router.push('/client/explore')} />
              <Button label="Meus pedidos" variant="outline" size="sm" onPress={() => router.push('/client/bookings')} />
              <Button label="Central Demo" variant="outline" size="sm" onPress={() => router.push('/demo-center')} />
            </View>
          </SectionCard>
        </View>
      </ScreenScroll>
    </View>
  );
}

const styles = StyleSheet.create({
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  memberAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  memberName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  label: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  twoFields: { flexDirection: 'row', gap: 10, alignItems: 'flex-end', flexWrap: 'wrap' },
  input: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
    width: '100%',
  },
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  chefAvatar: { width: 42, height: 42, borderRadius: 21 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepperBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCard: { borderRadius: Radii.md, borderWidth: 1, padding: 11, gap: 3, minHeight: 96 },
  dayLabel: { fontFamily: Fonts.bold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  dayTitle: { fontFamily: Fonts.semiBold, fontSize: 13.5, lineHeight: 18 },
  planCard: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: 10, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
});

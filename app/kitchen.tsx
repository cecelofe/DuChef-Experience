import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Button,
  Chip,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon } from '@/src/components/ui/GastronomyIcon';
import { PageHeader, ResponsiveGrid, ScreenScroll, SectionCard, TwoColumn } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, Radii } from '@/src/theme/tokens';

interface KitchenTimer {
  remainingSec: number;
  running: boolean;
}

export default function KitchenModeScreen() {
  const router = useRouter();
  const { isDesktop } = useResponsive();
  const { palette, bookings, chefs, proSettings, updateBookingStatus, showToast } = useDuChef();

  const proBookings = useMemo(
    () =>
      bookings.filter(
        (b) =>
          b.chefId === proSettings.activeChefId &&
          // Kitchen mode is an operational prep surface: only paid/preparing
          // bookings belong here, never merely accepted requests.
          ['pago_simulado', 'preparo', 'em_andamento'].includes(b.status)
      ),
    [bookings, proSettings.activeChefId]
  );

  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(null);
  const booking = proBookings.find((b) => b.id === selectedBookingId) ?? proBookings[0] ?? null;
  const chef = chefs.find((c) => c.id === booking?.chefId);
  const menu = chef?.menus.find((m) => m.id === booking?.menuId) ?? chef?.menus[0];

  const steps = useMemo(() => {
    const courses = menu?.courses ?? [];
    return [
      { id: 'mise', title: 'Mise en place e higienização', detail: 'Lavar mãos, separar utensílios e conferir ingredientes.', minutes: 15 },
      ...courses.map((course, index) => ({
        id: `course-${index}`,
        title: course,
        detail: `Etapa ${index + 1} do cardápio ${menu?.title ?? ''}`,
        minutes: index === courses.length - 1 ? 20 : 30,
      })),
      { id: 'plating', title: 'Montagem e conferência final', detail: 'Empratamento, temperatura e conferência de restrições.', minutes: 10 },
    ];
  }, [menu]);

  const [completed, setCompleted] = useState<Record<string, boolean>>({});
  const [timers, setTimers] = useState<Record<string, KitchenTimer>>({});
  const [notes, setNotes] = useState('');
  const [safetyChecked, setSafetyChecked] = useState<Record<string, boolean>>({});
  const [voiceDemo, setVoiceDemo] = useState<string | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setTimers((prev) => {
        let changed = false;
        const next: Record<string, KitchenTimer> = { ...prev };
        Object.keys(next).forEach((key) => {
          const timer = next[key];
          if (timer.running && timer.remainingSec > 0) {
            changed = true;
            const remainingSec = timer.remainingSec - 1;
            next[key] = { remainingSec, running: remainingSec > 0 };
          }
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const toggleTimer = (stepId: string, minutes: number) => {
    setTimers((prev) => {
      const current = prev[stepId] ?? { remainingSec: minutes * 60, running: false };
      return { ...prev, [stepId]: { ...current, running: !current.running } };
    });
  };

  const resetTimer = (stepId: string, minutes: number) => {
    setTimers((prev) => ({ ...prev, [stepId]: { remainingSec: minutes * 60, running: false } }));
  };

  const toggleStep = (stepId: string) => {
    setCompleted((prev) => ({ ...prev, [stepId]: !prev[stepId] }));
  };

  const completedCount = steps.filter((s) => completed[s.id]).length;
  const progress = steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  const safetyChecks = [
    'Higienização das mãos e superfícies',
    'Separação de utensílios para restrições',
    'Controle de temperatura dos ingredientes',
    'Rotulagem e armazenamento demonstrativos',
    'Conferência final de alérgenos com o cliente',
  ];
  const allSafetyChecked = safetyChecks.every((item) => safetyChecked[item]);

  const finishPreparation = () => {
    if (!booking) return;
    if (!allSafetyChecked) {
      showToast('Checklist incompleto', 'Confirme os itens de segurança alimentar antes de concluir.', 'warning');
      return;
    }
    if (completedCount < steps.length) {
      showToast('Etapas pendentes', 'Conclua todas as etapas do preparo na demonstração.', 'warning');
      return;
    }
    const nextStatus = booking.flowKind === 'entrega' ? 'embalando' : 'a_caminho';
    const ok = updateBookingStatus(booking.id, nextStatus);
    if (ok) {
      showToast('Preparo registrado', `Status avançado para ${BOOKING_STATUS_META[nextStatus].label}.`, 'success');
    }
  };

  const simulateVoiceCommand = () => {
    const pending = steps.find((step) => !completed[step.id]);
    if (pending) {
      toggleStep(pending.id);
      setVoiceDemo(`Comando reconhecido (demo): “concluir ${pending.title}”.`);
      showToast('Voz demonstrativa', 'Etapa marcada localmente.', 'info');
    } else {
      setVoiceDemo('Comando reconhecido (demo): “tudo concluído”.');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll maxWidth={1100}>
        <PageHeader
          title="Modo cozinha"
          kicker="OPERAÇÃO DE PREPARO · DEMONSTRAÇÃO"
          subtitle="Botões grandes, etapas, timers simultâneos e segurança alimentar."
          icon="receitas"
          onBack={() => router.back()}
          right={<StatusPill label={`${progress}% concluído`} tone={progress === 100 ? 'success' : 'warning'} />}
        />

        {!booking ? (
          <EmptyState
            icon="restaurant-outline"
            title="Nenhum atendimento ativo"
            description="Quando houver um serviço pago ou em preparo, ele aparecerá aqui com receitas e etapas."
            actionLabel="Voltar para Hoje"
            onAction={() => router.push('/pro')}
          />
        ) : (
          <>
            <SectionCard title="Atendimento em preparo" icon="agenda">
              <View style={styles.rowBetween}>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[styles.title, { color: palette.text }]}>
                    {booking.menuTitle} · {booking.guests} pessoas
                  </Text>
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    {booking.code} · {booking.clientName} · {booking.time} ·{' '}
                    {BOOKING_STATUS_META[booking.status].label}
                  </Text>
                </View>
                <StatusPill
                  label={BOOKING_STATUS_META[booking.status].label}
                  tone={BOOKING_STATUS_META[booking.status].tone}
                />
              </View>
              <View style={styles.wrapRow}>
                {proBookings.slice(0, 5).map((item) => (
                  <Chip
                    key={item.id}
                    label={item.code}
                    selected={booking.id === item.id}
                    onPress={() => {
                      setSelectedBookingId(item.id);
                      setCompleted({});
                      setTimers({});
                    }}
                  />
                ))}
              </View>
              {booking.allergies.length > 0 ? (
                <ErrorBanner
                  title="Restrições alimentares confirmadas"
                  message={`${booking.allergies.join(', ')} · confirme a segurança alimentar no checklist antes de concluir.`}
                  tone="warning"
                />
              ) : null}
            </SectionCard>

            <View style={{ marginTop: 14 }}>
              <TwoColumn
                asideWidth={340}
                main={
                  <View style={{ gap: 12 }}>
                    <SectionCard title="Etapas da receita" icon="receitas">
                      {steps.map((step, index) => {
                        const timer = timers[step.id];
                        const done = completed[step.id];
                        return (
                          <View
                            key={step.id}
                            style={[
                              styles.stepCard,
                              {
                                backgroundColor: done ? palette.successSoft : palette.surfaceSecondary,
                                borderColor: done ? palette.success : palette.border,
                              },
                            ]}
                          >
                            <Pressable
                              onPress={() => toggleStep(step.id)}
                              accessibilityRole="checkbox"
                              accessibilityState={{ checked: done }}
                              style={styles.stepMain}
                            >
                              <View
                                style={[
                                  styles.stepNumber,
                                  { backgroundColor: done ? palette.success : palette.primary },
                                ]}
                              >
                                {done ? (
                                  <Ionicons name="checkmark" size={18} color={palette.primaryText} />
                                ) : (
                                  <Text style={styles.stepNumberTxt}>{index + 1}</Text>
                                )}
                              </View>
                              <View style={{ flex: 1, minWidth: 0 }}>
                                <Text style={[styles.stepTitle, { color: palette.text }]}>{step.title}</Text>
                                <Text style={[styles.hint, { color: palette.textSecondary }]}>
                                  {step.detail}
                                </Text>
                              </View>
                            </Pressable>
                            <View style={styles.timerRow}>
                              <Text style={[styles.timerValue, { color: palette.text }]}>
                                {formatSeconds(timer?.remainingSec ?? step.minutes * 60)}
                              </Text>
                              <Button
                                label={timer?.running ? 'Pausar' : 'Iniciar timer'}
                                size="sm"
                                variant="outline"
                                onPress={() => toggleTimer(step.id, step.minutes)}
                              />
                              <Button
                                label="Zerar"
                                size="sm"
                                variant="ghost"
                                onPress={() => resetTimer(step.id, step.minutes)}
                              />
                            </View>
                          </View>
                        );
                      })}
                    </SectionCard>
                  </View>
                }
                aside={
                  <View style={{ gap: 12 }}>
                    <SectionCard title="Segurança alimentar" icon="seguranca_alimentar">
                      {safetyChecks.map((item) => (
                        <Pressable
                          key={item}
                          onPress={() =>
                            setSafetyChecked((prev) => ({ ...prev, [item]: !prev[item] }))
                          }
                          style={styles.safetyRow}
                          accessibilityRole="checkbox"
                          accessibilityState={{ checked: Boolean(safetyChecked[item]) }}
                        >
                          <Ionicons
                            name={safetyChecked[item] ? 'checkbox' : 'square-outline'}
                            size={20}
                            color={safetyChecked[item] ? palette.success : palette.textMuted}
                          />
                          <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>
                            {item}
                          </Text>
                        </Pressable>
                      ))}
                      <Text style={[styles.hint, { color: palette.textMuted }]}>
                        Checklist demonstrativo. Não representa certificação sanitária oficial.
                      </Text>
                    </SectionCard>

                    <SectionCard title="Observações do preparo" icon="ingredientes">
                      <TextInput
                        value={notes}
                        onChangeText={setNotes}
                        placeholder="Ex.: separar porção sem lactose..."
                        placeholderTextColor={palette.textMuted}
                        multiline
                        style={[
                          styles.textarea,
                          {
                            color: palette.text,
                            borderColor: palette.border,
                            backgroundColor: palette.surfaceSecondary,
                          },
                        ]}
                      />
                    </SectionCard>

                    <SectionCard title="Comandos por voz" icon="voz">
                      <Button
                        label="Simular comando de voz"
                        variant="outline"
                        icon="mic-outline"
                        onPress={simulateVoiceCommand}
                      />
                      <Text style={[styles.hint, { color: palette.textMuted }]}>
                        {voiceDemo ?? 'Reconhecimento de voz é simulado nesta demonstração; nenhum áudio é gravado.'}
                      </Text>
                    </SectionCard>

                    <SectionCard title="Concluir preparo" icon="cozinha">
                      <Text style={[styles.hint, { color: palette.textSecondary }]}>
                        {completedCount}/{steps.length} etapas concluídas · {progress}%
                      </Text>
                      <View style={styles.progressTrack}>
                        <View
                          style={[
                            styles.progressFill,
                            { width: `${progress}%`, backgroundColor: palette.primary },
                          ]}
                        />
                      </View>
                      <Button
                        label="Registrar preparo concluído"
                        icon="checkmark-done-outline"
                        onPress={finishPreparation}
                        fullWidth
                        disabled={!allSafetyChecked}
                      />
                      {!allSafetyChecked ? (
                        <Text style={[styles.hint, { color: palette.warning }]}>
                          Confirme todos os itens de segurança alimentar para habilitar.
                        </Text>
                      ) : null}
                    </SectionCard>
                  </View>
                }
              />
            </View>

            <View style={{ marginTop: 14 }}>
              <ResponsiveGrid columns={isDesktop ? 3 : 1} gap={12}>
                <SectionCard title="Receita completa" icon="receitas">
                  {menu?.courses.map((course, index) => (
                    <Text key={course} style={[styles.hint, { color: palette.textSecondary }]}>
                      {index + 1}. {course}
                    </Text>
                  )) ?? (
                    <Text style={[styles.hint, { color: palette.textMuted }]}>Sem cardápio vinculado.</Text>
                  )}
                </SectionCard>
                <SectionCard title="Ingredientes e substituições" icon="ingredientes">
                  <Text style={[styles.hint, { color: palette.textSecondary }]}>
                    {menu?.ingredientsSummary?.join(' · ') ??
                      'Resumo de ingredientes não cadastrado para este cardápio demonstrativo.'}
                  </Text>
                  <Divider />
                  <Text style={[styles.hint, { color: palette.textMuted }]}>
                    Substituições e riscos de contaminação cruzada são confirmados com o cliente antes do
                    pagamento simulado.
                  </Text>
                </SectionCard>
                <SectionCard title="Higiene e avisos" icon="seguranca_alimentar" tone="secondary">
                  <View style={styles.planRow}>
                    <SemanticIcon name="seguranca_alimentar" size={16} color={palette.primary} />
                    <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>
                      Etapas pendentes geram avisos ao tentar concluir o preparo.
                    </Text>
                  </View>
                  <View style={styles.planRow}>
                    <SemanticIcon name="equipamentos" size={16} color={palette.primary} />
                    <Text style={[styles.hint, { color: palette.textSecondary, flex: 1 }]}>
                      Equipamentos de apoio são demonstrativos e não são locados.
                    </Text>
                  </View>
                </SectionCard>
              </ResponsiveGrid>
            </View>
          </>
        )}
      </ScreenScroll>
    </View>
  );
}

function formatSeconds(total: number): string {
  const safe = Math.max(0, Math.round(total));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  title: { fontFamily: Fonts.bold, fontSize: 16 },
  hint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepCard: { borderRadius: Radii.md, borderWidth: 1, padding: 12, gap: 8 },
  stepMain: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepNumber: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberTxt: { color: '#FFFFFF', fontFamily: Fonts.bold, fontSize: 14 },
  stepTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  timerRow: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  timerValue: { fontFamily: Fonts.bold, fontSize: 17, minWidth: 58 },
  safetyRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 5 },
  textarea: {
    borderWidth: 1,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontFamily: Fonts.regular,
    fontSize: 14,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E5E7EB',
    overflow: 'hidden',
  },
  progressFill: { height: '100%', borderRadius: 4 },
  planRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 7 },
});

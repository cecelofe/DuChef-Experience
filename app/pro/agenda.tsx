import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  Divider,
  EmptyState,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { canStartLiveTracking } from '@/src/services/live/liveSession';
import { getModalityRule } from '@/src/services/modalities';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { formatMonthShortBR, getUpcomingCalendarDates } from '@/src/utils/dates';

export default function ProAgendaScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    bookings,
    recurringPlans,
    proSettings,
    toggleChefDateAvailability,
    confirmDietaryRestrictions,
    updateBookingStatus,
    cancelBooking,
    conversations,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const [filter, setFilter] = useState<'proximas' | 'entregas' | 'recorrencias' | 'clientes'>('proximas');
  const [rangeMode, setRangeMode] = useState<'dia' | 'semana' | 'mes'>('semana');
  const calendarDates = useMemo(
    () => getUpcomingCalendarDates(rangeMode === 'dia' ? 1 : rangeMode === 'semana' ? 7 : 21),
    [rangeMode]
  );

  const myBookings = useMemo(
    () => bookings.filter((b) => b.chefId === chef.id),
    [bookings, chef.id]
  );
  const myPlans = useMemo(
    () => recurringPlans.filter((r) => r.chefId === chef.id),
    [recurringPlans, chef.id]
  );
  const bookedDateSet = useMemo(
    () => new Set(myBookings.filter((b) => b.status !== 'cancelado').map((b) => b.date)),
    [myBookings]
  );
  const upcoming = myBookings.filter((b) => b.status !== 'concluido' && b.status !== 'cancelado');
  const deliveryQueue = upcoming.filter((b) => b.flowKind === 'entrega');
  const history = myBookings.filter((b) => b.status === 'concluido' || b.status === 'cancelado');
  const clientSummaries = useMemo(() => {
    const grouped = new Map<string, { name: string; count: number; total: number }>();
    for (const bk of myBookings) {
      const prev = grouped.get(bk.clientName) ?? { name: bk.clientName, count: 0, total: 0 };
      prev.count += 1;
      prev.total += bk.totalPrice;
      grouped.set(bk.clientName, prev);
    }
    return Array.from(grouped.values());
  }, [myBookings]);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={[styles.title, { color: palette.text }]}>Agenda & Disponibilidade</Text>

          {/* Interactive Calendar */}
          <View style={{ gap: 10 }}>
            <SectionTitle
              title="Datas disponíveis"
              subtitle="Toque para abrir ou bloquear na vitrine"
            />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Chip label="Dia" selected={rangeMode === 'dia'} onPress={() => setRangeMode('dia')} />
              <Chip label="Semana" selected={rangeMode === 'semana'} onPress={() => setRangeMode('semana')} />
              <Chip label="Mês (21d)" selected={rangeMode === 'mes'} onPress={() => setRangeMode('mes')} />
            </View>
            <View style={styles.calGrid}>
              {calendarDates.map((iso) => {
                const open = chef.availableDates.includes(iso);
                const booked = bookedDateSet.has(iso);
                return (
                  <Pressable
                    key={iso}
                    onPress={() => toggleChefDateAvailability(chef.id, iso)}
                    style={[
                      styles.calCell,
                      {
                        backgroundColor: booked
                          ? palette.infoSoft
                          : open
                            ? palette.primarySoft
                            : palette.surfaceSecondary,
                        borderColor: booked
                          ? palette.info
                          : open
                            ? palette.primary
                            : palette.border,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.calLabel,
                        { color: booked ? palette.info : open ? palette.primary : palette.textMuted },
                      ]}
                    >
                      {formatMonthShortBR(iso)}
                    </Text>
                    <Text style={[styles.calDay, { color: palette.text }]}>{iso.slice(8, 10)}</Text>
                    <Text
                      style={[
                        styles.calLabel,
                        { color: booked ? palette.info : open ? palette.primary : palette.textMuted },
                      ]}
                    >
                      {booked ? 'Reserva' : open ? 'Livre' : 'Bloq.'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <Divider />

          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            <Chip
              label={`Próximas (${upcoming.length})`}
              selected={filter === 'proximas'}
              onPress={() => setFilter('proximas')}
            />
            <Chip
              label={`Entregas (${deliveryQueue.length})`}
              selected={filter === 'entregas'}
              onPress={() => setFilter('entregas')}
            />
            <Chip
              label={`Recorrências (${myPlans.length})`}
              selected={filter === 'recorrencias'}
              onPress={() => setFilter('recorrencias')}
            />
            <Chip
              label={`Histórico (${history.length})`}
              selected={filter === 'clientes'}
              onPress={() => setFilter('clientes')}
            />
          </View>

          {filter === 'recorrencias' ? (
            myPlans.length === 0 ? (
              <EmptyState
                icon="repeat-outline"
                title="Sem contratos recorrentes"
                description="Planos semanais, quinzenais e mensais aparecerão aqui."
              />
            ) : (
              myPlans.map((plan) => (
                <View
                  key={plan.id}
                  style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.code, { color: palette.textMuted }]}>
                      {getModalityRule(plan.modalityId).label}
                    </Text>
                    <StatusPill label={plan.status.toUpperCase()} tone={plan.status === 'ativa' ? 'success' : 'warning'} />
                  </View>
                  <Text style={[styles.cardTitle, { color: palette.text }]}>
                    {plan.clientName} · {plan.frequency}
                  </Text>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>
                    Horário {plan.time} · {plan.guests} pessoas · Datas: {plan.occurrences.map((o) => formatDateBR(o.date)).join(', ')}
                  </Text>
                </View>
              ))
            )
          ) : null}

          {filter === 'clientes' && clientSummaries.length > 0 ? (
            <View style={{ gap: 8 }}>
              <SectionTitle title="Resumo por cliente" subtitle={`${clientSummaries.length} clientes atendidos`} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {clientSummaries.map((c) => (
                  <View
                    key={c.name}
                    style={[styles.card, { minWidth: 190, backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
                  >
                    <Text style={[styles.cardTitle, { color: palette.text, fontSize: 15 }]}>{c.name}</Text>
                    <Text style={[styles.sub, { color: palette.textSecondary, fontSize: 13 }]}>
                      {c.count} {c.count === 1 ? 'reserva' : 'reservas'} · {formatBRL(c.total)}
                    </Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {filter !== 'recorrencias' ? (
            (filter === 'proximas' ? upcoming : filter === 'entregas' ? deliveryQueue : history).length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Nenhum registro nesta aba"
                description="As reservas aparecerão aqui conforme forem movimentadas."
              />
            ) : (
              (filter === 'proximas' ? upcoming : filter === 'entregas' ? deliveryQueue : history).map((bk) => {
                const conv = conversations.find((c) => c.chefId === chef.id);
                const isDelivery = bk.flowKind === 'entrega';
                return (
                  <View
                    key={bk.id}
                    style={[
                      styles.card,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.code, { color: palette.textMuted }]}>
                        {bk.code} · {isDelivery ? 'Entrega' : 'Presencial'}
                      </Text>
                      <StatusPill
                        label={BOOKING_STATUS_META[bk.status]?.label ?? bk.status}
                        tone={BOOKING_STATUS_META[bk.status]?.tone ?? 'primary'}
                      />
                    </View>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {bk.clientName} · {bk.menuTitle}
                    </Text>
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>
                      {formatDateBR(bk.date)} · {bk.time}
                      {bk.endTime ? ` – ${bk.endTime}` : ''} · {bk.guests} pessoas · Líquido {formatBRL(bk.chefNetPayout)}
                    </Text>
                    {bk.allergies.length > 0 ? (
                      <Text
                        style={[
                          styles.sub,
                          {
                            color:
                              bk.dietaryConfirmationRequired && !bk.dietaryConfirmedByChef
                                ? palette.warning
                                : palette.success,
                          },
                        ]}
                      >
                        Restrições: {bk.allergies.join(', ')}
                        {bk.dietaryConfirmationRequired && !bk.dietaryConfirmedByChef
                          ? ' · Pendente confirmação do chef'
                          : ' · Confirmadas'}
                      </Text>
                    ) : null}
                    {bk.status === 'aceito' && bk.paymentStatus !== 'simulado_pago' ? (
                      <Text style={[styles.sub, { color: palette.info }]}>
                        Aguardando pagamento simulado do cliente antes de iniciar preparo.
                      </Text>
                    ) : null}
                    <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginTop: 4 }}>
                      {bk.dietaryConfirmationRequired && !bk.dietaryConfirmedByChef ? (
                        <Button
                          label="Confirmar restrições"
                          size="sm"
                          variant="outline"
                          onPress={() => confirmDietaryRestrictions(bk.id)}
                        />
                      ) : null}
                      {bk.status === 'solicitado' ? (
                        <Button
                          label="Aceitar"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'aceito')}
                        />
                      ) : null}
                      {bk.status === 'pago_simulado' && bk.paymentStatus === 'simulado_pago' ? (
                        <Button
                          label="Iniciar preparo"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'preparo')}
                        />
                      ) : null}
                      {bk.status === 'preparo' && !isDelivery ? (
                        <Button
                          label="Sair p/ local"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'a_caminho')}
                        />
                      ) : null}
                      {bk.status === 'preparo' && isDelivery ? (
                        <Button
                          label="Embalar pedido"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'embalando')}
                        />
                      ) : null}
                      {bk.status === 'embalando' ? (
                        <Button
                          label="Sair p/ entrega"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'saiu_entrega')}
                        />
                      ) : null}
                      {bk.status === 'saiu_entrega' ? (
                        <Button
                          label="Marcar entregue"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'entregue')}
                        />
                      ) : null}
                      {bk.status === 'a_caminho' ? (
                        <Button
                          label="Cheguei no local"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'chegou')}
                        />
                      ) : null}
                      {(bk.status === 'chegou' || bk.status === 'a_caminho') ? (
                        <Button
                          label="Iniciar serviço"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'em_andamento')}
                        />
                      ) : null}
                      {(bk.status === 'em_andamento' || bk.status === 'entregue') ? (
                        <Button
                          label="Concluir"
                          size="sm"
                          onPress={() => updateBookingStatus(bk.id, 'concluido')}
                        />
                      ) : null}
                      {canStartLiveTracking(bk).ok ? (
                        <Button
                          label="DuChef Live"
                          variant="outline"
                          size="sm"
                          onPress={() => router.push(`/live/${bk.id}`)}
                        />
                      ) : null}
                      {bk.status !== 'concluido' && bk.status !== 'cancelado' && bk.status !== 'em_andamento' ? (
                        <Button
                          label="Cancelar"
                          variant="outline"
                          size="sm"
                          onPress={() => cancelBooking(bk.id, 'Cancelado pelo chef (Demo)')}
                        />
                      ) : null}
                      {conv ? (
                        <Button
                          label="Mensagem"
                          variant="outline"
                          size="sm"
                          onPress={() => router.push(`/chat/${conv.id}`)}
                        />
                      ) : null}
                    </View>
                  </View>
                );
              })
            )
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 18 },
  title: { fontFamily: Fonts.bold, fontSize: 25 },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calCell: { width: 64, paddingVertical: 10, borderRadius: Radii.md, borderWidth: 1, alignItems: 'center', gap: 2 },
  calLabel: { fontFamily: Fonts.medium, fontSize: 12 },
  calDay: { fontFamily: Fonts.bold, fontSize: 18 },
  card: { borderRadius: Radii.lg, borderWidth: 1, padding: 15, gap: 6 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontFamily: Fonts.semiBold, fontSize: 13 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  sub: { fontFamily: Fonts.regular, fontSize: 14 },
});

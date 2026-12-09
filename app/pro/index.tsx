import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  CleanImage,
  Divider,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { canStartLiveTracking } from '@/src/services/live/liveSession';
import { fromCents } from '@/src/services/pricing';
import { useDuChef } from '@/src/store/DuChefContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

export default function ProTodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    bookings,
    proposals,
    recurringPlans,
    proSettings,
    confirmDietaryRestrictions,
    updateBookingStatus,
    cancelBooking,
    updateProposalStatus,
  } = useDuChef();
  const { cartOrders } = useDemoData();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];

  const myBookings = useMemo(
    () => bookings.filter((b) => b.chefId === chef.id),
    [bookings, chef.id]
  );

  const nextBooking = myBookings.find(
    (b) =>
      b.status === 'aceito' ||
      b.status === 'pago_simulado' ||
      b.status === 'preparo' ||
      b.status === 'embalando' ||
      b.status === 'saiu_entrega' ||
      b.status === 'a_caminho' ||
      b.status === 'chegou' ||
      b.status === 'em_andamento'
  );
  const newRequests = myBookings.filter((b) => b.status === 'solicitado');
  const todayAgenda = myBookings.filter(
    (b) => b.status !== 'concluido' && b.status !== 'cancelado'
  );
  const activeDeliveries = todayAgenda.filter((b) => b.flowKind === 'entrega').length;
  const activeRecurrences = recurringPlans.filter(
    (r) => r.chefId === chef.id && r.status === 'ativa'
  ).length;
  const pendingQuotes = proposals.filter(
    (p) => p.chefId === chef.id && p.status === 'solicitado'
  );
  const openShopping = proSettings.shoppingList.filter((i) => !i.checked).length;

  const monthlyEarningsCents = myBookings
    .filter((b) => b.status !== 'cancelado')
    .reduce((acc, b) => acc + b.chefNetPayoutCents, 0);
  const monthlyEarnings = fromCents(monthlyEarningsCents);
  const incomingCartOrders = cartOrders.filter((order) => order.status !== 'cancelado').slice(0, 3);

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
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1 }}>
              <CleanImage uri={chef.avatar} style={styles.avatar} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.kicker, { color: palette.primary }]}>DUCHEF PRO · HOJE</Text>
                <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
                  {chef.name}
                </Text>
              </View>
            </View>
            <Pressable
              onPress={() => router.push('/')}
              style={[styles.demoBtn, { borderColor: palette.border }]}
            >
              <Text style={[styles.demoTxt, { color: palette.textSecondary }]}>Demo</Text>
            </Pressable>
          </View>

          {/* Ganhos do mês — clean white/soft green summary */}
          <Pressable
            onPress={() => router.push('/pro/profile')}
            style={[
              styles.earningsCard,
              { backgroundColor: palette.primarySoft, borderColor: palette.primary },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[styles.earningsLbl, { color: palette.primary }]}>Ganhos do mês</Text>
              <Ionicons name="chevron-forward" size={18} color={palette.primary} />
            </View>
            <Text style={[styles.earningsVal, { color: palette.text }]}>
              {formatBRL(monthlyEarnings)}
            </Text>
            <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
              Disponível: {formatBRL(proSettings.walletBalance)} · A liberar: {formatBRL(proSettings.pendingBalance)}
            </Text>
            <Text style={[styles.subTxt, { color: palette.primary }]}>
              Ativos: {todayAgenda.length} · Entregas: {activeDeliveries} · Recorrências: {activeRecurrences}
            </Text>
          </Pressable>

          {incomingCartOrders.length > 0 ? (
            <View style={{ gap: 8 }}>
              <SectionTitle title="Pedidos da sacola" subtitle="Recebidos do checkout demonstrativo" />
              {incomingCartOrders.map((order) => (
                <View key={order.id} style={[styles.box, { backgroundColor: palette.surface, borderColor: palette.border }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.boxTitle, { color: palette.text }]}>{order.code}</Text>
                    <StatusPill label={order.status} tone={order.status === 'entregue' ? 'success' : 'warning'} />
                  </View>
                  <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
                    {order.items.length} itens · {formatBRL(order.totalCents / 100)} · {order.fulfillmentMode}
                  </Text>
                </View>
              ))}
            </View>
          ) : null}

          {/* Próximo atendimento */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Próximo atendimento" />
            {nextBooking ? (
              <View
                style={[
                  styles.box,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={styles.rowBetween}>
                  <StatusPill label={nextBooking.code} tone="primary" />
                  <Text style={[styles.priceTxt, { color: palette.text }]}>
                    {formatBRL(nextBooking.totalPrice)}
                  </Text>
                </View>
                <Text style={[styles.cardTitle, { color: palette.text }]}>
                  {nextBooking.clientName} · {nextBooking.menuTitle}
                </Text>
                <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
                  {formatDateBR(nextBooking.date)} · {nextBooking.time}
                  {nextBooking.endTime ? ` – ${nextBooking.endTime}` : ''} · {nextBooking.guests} pessoas
                </Text>
                <Text style={[styles.subTxt, { color: palette.textMuted }]}>
                  {nextBooking.address}
                </Text>
                {nextBooking.allergies.length > 0 ? (
                  <View style={{ gap: 6, marginTop: 4 }}>
                    <Text
                      style={[
                        styles.subTxt,
                        {
                          color:
                            nextBooking.dietaryConfirmationRequired && !nextBooking.dietaryConfirmedByChef
                              ? palette.warning
                              : palette.success,
                        },
                      ]}
                    >
                      Restrições: {nextBooking.allergies.join(', ')}
                      {nextBooking.dietaryConfirmationRequired && !nextBooking.dietaryConfirmedByChef
                        ? ' · Confirmação necessária antes do pagamento'
                        : ' · Confirmadas'}
                    </Text>
                    {nextBooking.dietaryConfirmationRequired && !nextBooking.dietaryConfirmedByChef ? (
                      <Button
                        label="Confirmar restrições alimentares"
                        size="sm"
                        variant="outline"
                        onPress={() => confirmDietaryRestrictions(nextBooking.id)}
                      />
                    ) : null}
                  </View>
                ) : null}
                {canStartLiveTracking(nextBooking).ok ? (
                  <Button
                    label="Abrir DuChef Live"
                    size="sm"
                    icon="navigate-outline"
                    onPress={() => router.push(`/live/${nextBooking.id}`)}
                  />
                ) : null}
              </View>
            ) : (
              <Text style={[styles.subTxt, { color: palette.textMuted }]}>
                Nenhum atendimento confirmado para os próximos dias.
              </Text>
            )}
          </View>

          <Divider />

          {/* Novas solicitações */}
          <View style={{ gap: 10 }}>
            <SectionTitle
              title={`Novas solicitações (${newRequests.length})`}
              actionLabel="Ver agenda"
              onAction={() => router.push('/pro/agenda')}
            />
            {newRequests.length === 0 ? (
              <Text style={[styles.subTxt, { color: palette.textMuted }]}>
                Tudo em dia! Nenhuma solicitação pendente.
              </Text>
            ) : (
              newRequests.map((bk) => (
                <View
                  key={bk.id}
                  style={[
                    styles.box,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.rowBetween}>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {bk.clientName} · {bk.guests} pessoas
                    </Text>
                    <Text style={[styles.priceTxt, { color: palette.primary }]}>
                      {formatBRL(bk.totalPrice)}
                    </Text>
                  </View>
                  <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
                    {bk.menuTitle} · {formatDateBR(bk.date)} · {bk.time}
                    {bk.endTime ? ` – ${bk.endTime}` : ''}
                  </Text>
                  {bk.allergies.length > 0 ? (
                    <Text style={[styles.subTxt, { color: palette.warning }]}>
                      Restrições: {bk.allergies.join(', ')}
                    </Text>
                  ) : null}
                  <View style={{ flexDirection: 'row', gap: 10, marginTop: 4 }}>
                    <Button
                      label="Aceitar"
                      size="sm"
                      onPress={() => updateBookingStatus(bk.id, 'aceito')}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Recusar"
                      variant="outline"
                      size="sm"
                      onPress={() => cancelBooking(bk.id, 'Recusado pelo chef (Demo)')}
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              ))
            )}
          </View>

          <Divider />

          {/* Agenda do dia */}
          <View style={{ gap: 10 }}>
            <SectionTitle title={`Agenda próxima (${todayAgenda.length})`} />
            {todayAgenda.slice(0, 4).map((bk) => (
              <View
                key={bk.id}
                style={[styles.agendaRow, { borderBottomColor: palette.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={[styles.agendaTitle, { color: palette.text }]}>
                    {formatDateBR(bk.date)} · {bk.time}
                    {bk.endTime ? `–${bk.endTime}` : ''} — {bk.clientName}
                  </Text>
                  <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
                    {bk.menuTitle} ({bk.guests} pessoas)
                  </Text>
                </View>
                <StatusPill
                  label={BOOKING_STATUS_META[bk.status]?.label ?? bk.status}
                  tone={BOOKING_STATUS_META[bk.status]?.tone ?? 'neutral'}
                />
              </View>
            ))}
          </View>

          <Divider />

          {/* Ações pendentes */}
          <View style={{ gap: 10 }}>
            <SectionTitle title="Ações pendentes" />
            {pendingQuotes.map((p) => (
              <View
                key={p.id}
                style={[
                  styles.box,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.agendaTitle, { color: palette.text }]}>
                  Orçamento {p.code} · {p.clientName}
                </Text>
                <Text style={[styles.subTxt, { color: palette.textSecondary }]}>
                  {p.guests} convidados em {formatDateBR(p.date)}
                </Text>
                <Button
                  label="Enviar proposta ao cliente"
                  variant="outline"
                  size="sm"
                  onPress={() => updateProposalStatus(p.id, 'enviada')}
                />
              </View>
            ))}
            <Pressable
              onPress={() => router.push('/pro/services')}
              style={[
                styles.actionRow,
                { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
              ]}
            >
              <Ionicons name="basket-outline" size={20} color={palette.primary} />
              <Text style={[styles.agendaTitle, { color: palette.text, flex: 1 }]}>
                {openShopping} itens pendentes na lista de compras
              </Text>
              <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 22 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  kicker: { fontFamily: Fonts.bold, fontSize: 12, letterSpacing: 0.7 },
  chefName: { fontFamily: Fonts.bold, fontSize: 21 },
  demoBtn: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.pill, borderWidth: 1 },
  demoTxt: { fontFamily: Fonts.medium, fontSize: 13 },
  earningsCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 18, gap: 4 },
  earningsLbl: { fontFamily: Fonts.semiBold, fontSize: 14 },
  earningsVal: { fontFamily: Fonts.bold, fontSize: 30 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  box: { borderRadius: Radii.lg, borderWidth: 1, padding: 15, gap: 8 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16 },
  boxTitle: { fontFamily: Fonts.semiBold, fontSize: 14 },
  priceTxt: { fontFamily: Fonts.bold, fontSize: 16 },
  subTxt: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  agendaRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 10, borderBottomWidth: 1 },
  agendaTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  actionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radii.md, borderWidth: 1 },
});

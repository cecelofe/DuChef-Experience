import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { canStartLiveTracking } from '@/src/services/live/liveSession';
import { getModalityRule } from '@/src/services/modalities';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';

const STATUS_MAP = BOOKING_STATUS_META;

export default function ClientBookingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    userProfile,
    bookings,
    proposals,
    recurringPlans,
    chefs,
    ensureConversationWithChef,
    acceptProposal,
    updateRecurringPlanStatus,
  } = useDuChef();
  const { cartOrders } = useDemoData();

  const [tab, setTab] = useState<'ativas' | 'orcamentos' | 'pedidos' | 'recorrencias' | 'concluidas'>('ativas');
  const [acceptingProposalId, setAcceptingProposalId] = useState<string | null>(null);

  const myBookings = useMemo(
    () => bookings.filter((b) => b.clientName === userProfile.name),
    [bookings, userProfile.name]
  );
  const myPlans = useMemo(
    () => recurringPlans.filter((r) => r.clientName === userProfile.name),
    [recurringPlans, userProfile.name]
  );

  const activeBookings = myBookings.filter(
    (b) => b.status !== 'concluido' && b.status !== 'cancelado'
  );
  const pastBookings = myBookings.filter(
    (b) => b.status === 'concluido' || b.status === 'cancelado'
  );
  const myProposals = proposals.filter((p) => p.clientName === userProfile.name);
  const myCartOrders = cartOrders.filter((order) => order.clientName === userProfile.name);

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
          <Text style={[styles.title, { color: palette.text }]}>Minhas Reservas</Text>

          <View style={styles.tabsRow}>
            <Chip
              label={`Ativas (${activeBookings.length})`}
              selected={tab === 'ativas'}
              onPress={() => setTab('ativas')}
            />
            <Chip
              label={`Orçamentos (${myProposals.length})`}
              selected={tab === 'orcamentos'}
              onPress={() => setTab('orcamentos')}
            />
            <Chip
              label={`Sacola (${myCartOrders.length})`}
              selected={tab === 'pedidos'}
              onPress={() => setTab('pedidos')}
            />
            <Chip
              label={`Recorrências (${myPlans.length})`}
              selected={tab === 'recorrencias'}
              onPress={() => setTab('recorrencias')}
            />
            <Chip
              label={`Histórico (${pastBookings.length})`}
              selected={tab === 'concluidas'}
              onPress={() => setTab('concluidas')}
            />
          </View>

          {tab === 'ativas' ? (
            activeBookings.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="Nenhuma reserva ativa"
                description="Explore os profissionais disponíveis para agendar sua próxima experiência."
                actionLabel="Explorar chefs"
                onAction={() => router.push('/client/explore')}
              />
            ) : (
              <View style={styles.list}>
                {activeBookings.map((bk) => {
                  const chef = chefs.find((c) => c.id === bk.chefId);
                  const st = STATUS_MAP[bk.status] ?? { label: bk.status, tone: 'neutral' as const };
                  return (
                    <Pressable
                      key={bk.id}
                      onPress={() => router.push(`/booking/${bk.id}`)}
                      style={[
                        styles.rowCard,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <View style={styles.rowTop}>
                        <Text style={[styles.code, { color: palette.textMuted }]}>{bk.code}</Text>
                        <StatusPill label={st.label} tone={st.tone} />
                      </View>
                      <Text style={[styles.cardTitle, { color: palette.text }]}>
                        {bk.menuTitle} · {chef?.name}
                      </Text>
                      <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                        {formatDateBR(bk.date)} às {bk.time} · {bk.guests} pessoas ·{' '}
                        {getModalityRule(bk.modalityId).flowKind === 'entrega' ? 'Entrega' : 'Presencial'}
                      </Text>
                      <View style={styles.rowBottom}>
                        <Text style={[styles.price, { color: palette.text }]}>
                          {formatBRL(bk.totalPrice)}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          {canStartLiveTracking(bk).ok ? (
                            <Button
                              label="DuChef Live"
                              variant="outline"
                              size="sm"
                              onPress={() => router.push(`/live/${bk.id}`)}
                            />
                          ) : null}
                          <Button
                            label="Conversar"
                            variant="outline"
                            size="sm"
                            onPress={() => {
                              const cid = ensureConversationWithChef(bk.chefId);
                              router.push(`/chat/${cid}`);
                            }}
                          />
                          <Button
                            label="Acompanhar"
                            size="sm"
                            onPress={() => router.push(`/booking/${bk.id}`)}
                          />
                        </View>
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            )
          ) : null}

          {tab === 'orcamentos' ? (
            myProposals.length === 0 ? (
              <EmptyState
                icon="document-text-outline"
                title="Nenhum orçamento solicitado"
                description="Você pode solicitar um orçamento personalizado direto no perfil de qualquer chef."
                actionLabel="Ver chefs"
                onAction={() => router.push('/client/explore')}
              />
            ) : (
              <View style={styles.list}>
                {myProposals.map((prop) => {
                  const chef = chefs.find((c) => c.id === prop.chefId);
                  return (
                    <View
                      key={prop.id}
                      style={[
                        styles.rowCard,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <View style={styles.rowTop}>
                        <Text style={[styles.code, { color: palette.textMuted }]}>{prop.code}</Text>
                        <StatusPill
                          label={prop.status.toUpperCase()}
                          tone={
                            prop.status === 'aceita'
                              ? 'success'
                              : prop.status === 'enviada'
                                ? 'primary'
                                : 'warning'
                          }
                        />
                      </View>
                      <Text style={[styles.cardTitle, { color: palette.text }]}>
                        {chef?.name} · {prop.menuTitle ?? prop.serviceType}
                      </Text>
                      <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                        {formatDateBR(prop.date)} às {prop.time} · {prop.guests} convidados
                      </Text>
                      {prop.allergies.length > 0 ? (
                        <Text style={[styles.cardSub, { color: palette.warning }]}>
                          Restrições: {prop.allergies.join(', ')}
                        </Text>
                      ) : null}
                      <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                        {prop.chefNote}
                      </Text>
                      <View style={styles.rowBottom}>
                        <Text style={[styles.price, { color: palette.text }]}>
                          {formatBRL(prop.estimatedTotal)}
                        </Text>
                        <View style={{ flexDirection: 'row', gap: 8 }}>
                          <Button
                            label="Chat"
                            variant="outline"
                            size="sm"
                            onPress={() => {
                              const cid = ensureConversationWithChef(prop.chefId);
                              router.push(`/chat/${cid}`);
                            }}
                          />
                          {prop.status === 'enviada' ? (
                            <Button
                              label={acceptingProposalId === prop.id ? 'Aceitando...' : 'Aceitar proposta'}
                              size="sm"
                              disabled={acceptingProposalId === prop.id}
                              onPress={() => {
                                if (acceptingProposalId === prop.id) return;
                                setAcceptingProposalId(prop.id);
                                try {
                                  const res = acceptProposal(prop.id);
                                  if (res.ok && res.booking) {
                                    router.push(`/booking/${res.booking.id}`);
                                  }
                                } finally {
                                  setAcceptingProposalId(null);
                                }
                              }}
                            />
                          ) : null}
                        </View>
                      </View>
                    </View>
                  );
                })}
              </View>
            )
          ) : null}

          {tab === 'recorrencias' ? (
            myPlans.length === 0 ? (
              <EmptyState
                icon="repeat-outline"
                title="Sem planos recorrentes"
                description="Ative a opção periódica ao contratar um cozinheiro residencial ou plano semanal."
              />
            ) : (
              <View style={styles.list}>
                {myPlans.map((plan) => {
                  const chef = chefs.find((c) => c.id === plan.chefId);
                  return (
                    <View
                      key={plan.id}
                      style={[
                        styles.rowCard,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <View style={styles.rowTop}>
                        <Text style={[styles.code, { color: palette.textMuted }]}>
                          {getModalityRule(plan.modalityId).label}
                        </Text>
                        <StatusPill
                          label={plan.status.toUpperCase()}
                          tone={plan.status === 'ativa' ? 'success' : plan.status === 'pausada' ? 'warning' : 'danger'}
                        />
                      </View>
                      <Text style={[styles.cardTitle, { color: palette.text }]}>
                        {chef?.name ?? 'Chef'} · {plan.frequency}
                      </Text>
                      <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                        Horário {plan.time} · {plan.guests} pessoas · {formatBRL(plan.estimatedPerOccurrence)}/ocorrência
                      </Text>
                      <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                        Próximas datas: {plan.occurrences.map((o) => formatDateBR(o.date)).join(', ')}
                      </Text>
                      {plan.occurrences.some((o) => o.conflictReason) ? (
                        <Text style={[styles.cardSub, { color: palette.warning }]}>
                          Aviso de agenda detectado em pelo menos uma ocorrência futura.
                        </Text>
                      ) : null}
                      {plan.status !== 'cancelada' ? (
                        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
                          <Button
                            label={plan.status === 'ativa' ? 'Pausar plano' : 'Retomar plano'}
                            size="sm"
                            variant="outline"
                            onPress={() =>
                              updateRecurringPlanStatus(plan.id, plan.status === 'ativa' ? 'pausada' : 'ativa')
                            }
                          />
                          <Button
                            label="Cancelar recorrência"
                            size="sm"
                            variant="outline"
                            onPress={() => updateRecurringPlanStatus(plan.id, 'cancelada')}
                          />
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>
            )
          ) : null}

          {tab === 'pedidos' ? (
            myCartOrders.length === 0 ? (
              <EmptyState
                icon="bag-handle-outline"
                title="Nenhum pedido da sacola"
                description="Pedidos confirmados na Sacola aparecerão aqui e também no histórico oficial da demonstração."
                actionLabel="Abrir sacola"
                onAction={() => router.push('/cart')}
              />
            ) : (
              <View style={styles.list}>
                {myCartOrders.map((order) => (
                  <View
                    key={order.id}
                    style={[
                      styles.rowCard,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={styles.rowTop}>
                      <Text style={[styles.code, { color: palette.textMuted }]}>{order.code}</Text>
                      <StatusPill
                        label={order.status}
                        tone={
                          order.status === 'entregue'
                            ? 'success'
                            : order.status === 'cancelado'
                              ? 'danger'
                              : 'info'
                        }
                      />
                    </View>
                    <Text style={[styles.cardTitle, { color: palette.text }]}>
                      {order.items.map((item) => `${item.quantity}x ${item.name}`).join(' · ')}
                    </Text>
                    <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                      {formatDateBR(order.createdAt.slice(0, 10))} · {order.fulfillmentMode} ·{' '}
                      {formatBRL(order.totalCents / 100)}
                    </Text>
                    <Text style={[styles.cardSub, { color: palette.textMuted }]}>
                      Pagamento: {order.paymentStatus}
                    </Text>
                  </View>
                ))}
              </View>
            )
          ) : null}

          {tab === 'concluidas' ? (
            pastBookings.length === 0 ? (
              <EmptyState
                icon="checkmark-circle-outline"
                title="Sem reservas concluídas"
                description="Seu histórico de eventos realizados aparecerá aqui."
              />
            ) : (
              <View style={styles.list}>
                {pastBookings.map((bk) => {
                  const chef = chefs.find((c) => c.id === bk.chefId);
                  return (
                    <Pressable
                      key={bk.id}
                      onPress={() => router.push(`/booking/${bk.id}`)}
                      style={[
                        styles.rowCard,
                        { backgroundColor: palette.surface, borderColor: palette.border },
                      ]}
                    >
                      <View style={styles.rowTop}>
                        <Text style={[styles.code, { color: palette.textMuted }]}>{bk.code}</Text>
                        <StatusPill label="Concluído" tone="success" />
                      </View>
                      <Text style={[styles.cardTitle, { color: palette.text }]}>
                        {bk.menuTitle} · {chef?.name}
                      </Text>
                      <Text style={[styles.cardSub, { color: palette.textSecondary }]}>
                        {formatDateBR(bk.date)} · {bk.guests} pessoas · {formatBRL(bk.totalPrice)}
                      </Text>
                      {!bk.reviewed ? (
                        <Button
                          label="Avaliar chef"
                          variant="outline"
                          size="sm"
                          onPress={() => router.push(`/booking/${bk.id}`)}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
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
  container: { width: '100%', maxWidth: 820, gap: 16 },
  title: { fontFamily: Fonts.bold, fontSize: 25 },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  list: { gap: 12 },
  rowCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 8 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  code: { fontFamily: Fonts.semiBold, fontSize: 13 },
  cardTitle: { fontFamily: Fonts.bold, fontSize: 16.5 },
  cardSub: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  rowBottom: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 4, flexWrap: 'wrap', gap: 10 },
  price: { fontFamily: Fonts.bold, fontSize: 17 },
});

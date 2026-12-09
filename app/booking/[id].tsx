import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { BOOKING_STATUS_META, canTransitionBookingStatus } from '@/src/services/bookingRules';
import { canStartLiveTracking } from '@/src/services/live/liveSession';
import { getModalityRule } from '@/src/services/modalities';
import { buildFoodSafetyProfile } from '@/src/services/safetyAndDelivery';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { BookingStatus } from '@/src/types/duchef';

const PRESENCIAL_TIMELINE: { status: BookingStatus; title: string; subtitle: string }[] = [
  { status: 'solicitado', title: 'Solicitação enviada', subtitle: 'Aguardando aprovação do profissional' },
  { status: 'aceito', title: 'Aceita pelo chef', subtitle: 'Data confirmada pelo profissional — libere o pagamento demo' },
  { status: 'pago_simulado', title: 'Pagamento simulado', subtitle: 'Reserva garantida na demonstração' },
  { status: 'preparo', title: 'Preparo & ingredientes', subtitle: 'Seleção de insumos frescos' },
  { status: 'a_caminho', title: 'Chef a caminho', subtitle: 'Chegada prevista antes do evento' },
  { status: 'chegou', title: 'Profissional no local', subtitle: 'Check-in validado na residência' },
  { status: 'em_andamento', title: 'Atendimento em andamento', subtitle: 'Serviço na sua cozinha' },
  { status: 'concluido', title: 'Concluído', subtitle: 'Pronto para avaliação e gorjeta opcional' },
];

const DELIVERY_TIMELINE: { status: BookingStatus; title: string; subtitle: string }[] = [
  { status: 'solicitado', title: 'Solicitação enviada', subtitle: 'Aguardando aceite do profissional' },
  { status: 'aceito', title: 'Aceita pelo chef', subtitle: 'Janela confirmada — libere o pagamento demo' },
  { status: 'pago_simulado', title: 'Pagamento simulado', subtitle: 'Pedido confirmado na demonstração' },
  { status: 'preparo', title: 'Em preparo', subtitle: 'Produção artesanal em cozinha' },
  { status: 'embalando', title: 'Embalando', subtitle: 'Acondicionamento térmico e lacre de segurança' },
  { status: 'saiu_entrega', title: 'Saiu para entrega', subtitle: 'Acompanhe no DuChef Live com código de entrega' },
  { status: 'entregue', title: 'Entregue', subtitle: 'Recebimento validado pelo cliente' },
  { status: 'concluido', title: 'Concluído', subtitle: 'Atendimento finalizado' },
];

export default function BookingTrackerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    role,
    proSettings,
    bookings,
    chefs,
    liveSessions,
    confirmDietaryRestrictions,
    updateBookingStatus,
    confirmSimulatedPayment,
    cancelBooking,
    verifyBookingConfirmationCode,
    logDeliveryAttempt,
    shareTrustedContact,
    requestExtraExpense,
    decideExtraExpense,
    addOptionalTip,
    addReview,
    ensureConversationWithChef,
    userProfile,
  } = useDuChef();

  const booking = bookings.find((b) => b.id === id);
  const [stars, setStars] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Pontualidade', 'Sabor memorável']);
  const [comment, setComment] = useState('');
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);
  const [pinInput, setPinInput] = useState('');
  const [showSafetyContact, setShowSafetyContact] = useState(false);
  const [trustedName, setTrustedName] = useState('Ana Paula (Familia)');
  const [trustedPhone, setTrustedPhone] = useState('(11) 99999-1234');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraAmount, setExtraAmount] = useState('');

  const chef = booking ? chefs.find((c) => c.id === booking.chefId) : undefined;
  const menu = useMemo(
    () => chef?.menus.find((m) => m.id === booking?.menuId),
    [chef, booking?.menuId]
  );

  if (!booking) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="calendar-outline"
          title="Reserva não encontrada"
          description="Volte para a aba Reservas."
          actionLabel="Ver reservas"
          onAction={() => router.replace('/client/bookings')}
        />
      </View>
    );
  }

  const canAccessBooking =
    role === 'admin' ||
    (role === 'pro'
      ? booking.chefId === proSettings.activeChefId
      : booking.clientName === userProfile.name);

  if (!canAccessBooking) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="lock-closed-outline"
          title="Acesso restrito à reserva"
          description="Somente o cliente titular, o profissional designado ou a operação podem acessar os dados desta contratação."
          actionLabel="Ver minhas reservas"
          onAction={() => router.replace('/client/bookings')}
        />
      </View>
    );
  }

  const isDelivery = booking.flowKind === 'entrega';
  const timeline = isDelivery ? DELIVERY_TIMELINE : PRESENCIAL_TIMELINE;
  const modRule = getModalityRule(booking.modalityId);
  const statusMeta = BOOKING_STATUS_META[booking.status];
  const effectiveStatus = booking.status === 'proposta_recebida' ? 'solicitado' : booking.status;
  const currentIdx = timeline.findIndex((t) => t.status === effectiveStatus);

  const liveEligible = canStartLiveTracking(booking).ok;
  const activeLive = liveSessions.find((s) => s.bookingId === booking.id && s.status === 'ativa');
  const codeRecord = isDelivery ? booking.deliveryCode : booking.arrivalCode;
  const codePurpose = isDelivery ? 'entrega' : 'chegada';
  const foodSafety = booking.foodSafety ?? buildFoodSafetyProfile(menu, booking.allergies);

  const advance = () => {
    if (currentIdx >= 0 && currentIdx < timeline.length - 1) {
      updateBookingStatus(booking.id, timeline[currentIdx + 1].status);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View style={styles.headerRow}>
            <Pressable onPress={() => router.back()} style={styles.backBtn} accessibilityLabel="Voltar">
              <Ionicons name="arrow-back" size={21} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.text }]}>Reserva {booking.code}</Text>
              <Text style={[styles.sub, { color: palette.textSecondary }]}>
                {formatDateBR(booking.date)} · {booking.time}
                {booking.endTime ? ` – ${booking.endTime}` : ''} · {booking.guests} pessoas
              </Text>
            </View>
            <Button
              label="Chat"
              variant="outline"
              size="sm"
              icon="chatbubble-outline"
              onPress={() => {
                const cid = ensureConversationWithChef(booking.chefId);
                router.push(`/chat/${cid}`);
              }}
            />
          </View>

          {/* Main Booking Card */}
          <View style={[styles.box, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
            <View style={styles.chefRow}>
              <CleanImage uri={chef?.avatar ?? ''} style={styles.avatar} label={chef?.name} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.chefName, { color: palette.text }]}>{chef?.name ?? 'Chef demonstrativo'}</Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>
                  {booking.menuTitle} · {modRule.label}
                </Text>
              </View>
              <StatusPill label={statusMeta.label} tone={statusMeta.tone} />
            </View>
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>{booking.address}</Text>
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
              Preparo {booking.prepMinutes ?? 60} min · Deslocamento est. {booking.travelMinutes ?? 30} min
            </Text>
            {booking.allergies.length > 0 ? (
              <Text
                style={[
                  styles.smallTxt,
                  {
                    color:
                      booking.dietaryConfirmationRequired && !booking.dietaryConfirmedByChef
                        ? palette.warning
                        : palette.success,
                  },
                ]}
              >
                Restrições alimentares: {booking.allergies.join(', ')}
                {booking.dietaryConfirmationRequired && !booking.dietaryConfirmedByChef
                  ? ' · Aguardando confirmação do chef'
                  : ' · Restrições verificadas'}
              </Text>
            ) : null}

            <Divider />
            <View style={{ gap: 4 }}>
              <View style={styles.rowBetween}>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Honorários ({booking.guests}x)</Text>
                <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.baseSubtotal)}</Text>
              </View>
              <View style={styles.rowBetween}>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Ingredientes</Text>
                <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.ingredientsCost)}</Text>
              </View>
              {booking.travelFee > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Deslocamento</Text>
                  <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.travelFee)}</Text>
                </View>
              ) : null}
              {(booking.deliveryFee ?? 0) > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Taxa de entrega</Text>
                  <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.deliveryFee ?? 0)}</Text>
                </View>
              ) : null}
              {booking.addonsTotal > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Adicionais</Text>
                  <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.addonsTotal)}</Text>
                </View>
              ) : null}
              {(booking.extraExpensesTotal ?? 0) > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Despesas extras aprovadas</Text>
                  <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.extraExpensesTotal ?? 0)}</Text>
                </View>
              ) : null}
              <View style={styles.rowBetween}>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Taxa de serviço</Text>
                <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.platformFee)}</Text>
              </View>
              {booking.discountAmount > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.success }]}>Desconto ({booking.couponCode})</Text>
                  <Text style={[styles.smallTxt, { color: palette.success }]}>-{formatBRL(booking.discountAmount)}</Text>
                </View>
              ) : null}
              {(booking.tipAmount ?? 0) > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.primary }]}>Gorjeta opcional</Text>
                  <Text style={[styles.smallTxt, { color: palette.primary }]}>{formatBRL(booking.tipAmount ?? 0)}</Text>
                </View>
              ) : null}
              <View style={styles.rowBetween}>
                <Text style={[styles.chefName, { color: palette.text }]}>
                  Total ({booking.paymentStatus === 'simulado_pago' ? 'Pago demo' : booking.paymentStatus === 'reembolsado_demo' ? 'Estornado demo' : 'Pendente'})
                </Text>
                <Text style={[styles.price, { color: palette.primary }]}>{formatBRL(booking.totalPrice)}</Text>
              </View>
            </View>
          </View>

          {/* DuChef Live Banner */}
          {liveEligible || activeLive ? (
            <Pressable
              onPress={() => router.push(`/live/${booking.id}`)}
              style={[
                styles.liveCard,
                { backgroundColor: palette.primarySoft, borderColor: palette.primary },
              ]}
            >
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={[styles.chefName, { color: palette.primary }]}>
                  {activeLive ? 'DuChef Live ativo agora' : 'Acompanhar no DuChef Live'}
                </Text>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  {activeLive
                    ? `${activeLive.distanceRemainingKm.toFixed(2)} km restantes · ~${activeLive.etaMinutes} min (estimativa aprox.)`
                    : 'Mapa interativo em tempo real (Demo ou GPS autorizado)'}
                </Text>
              </View>
              <Button
                label="Abrir DuChef Live"
                size="sm"
                icon="navigate-outline"
                onPress={() => router.push(`/live/${booking.id}`)}
              />
            </Pressable>
          ) : null}

          {booking.status === 'cancelado' ? (
            <ErrorBanner
              title="Reserva cancelada"
              message={booking.cancelReason ?? 'Esta reserva foi cancelada.'}
            />
          ) : null}

          {paymentFeedback ? (
            <ErrorBanner title="Pagamento demonstrativo" message={paymentFeedback} tone="warning" />
          ) : null}

          {/* Payment & Cancellation Controls */}
          {booking.status !== 'concluido' && booking.status !== 'cancelado' ? (
            <View style={{ gap: 10 }}>
              {booking.dietaryConfirmationRequired && !booking.dietaryConfirmedByChef ? (
                <>
                  <ErrorBanner
                    title="Confirmação alimentar pendente"
                    message={`O profissional precisa confirmar que atende com segurança: ${booking.allergies.join(', ')} antes da liberação do pagamento simulado.`}
                    tone="warning"
                  />
                  <Button
                    label="Confirmar restrições pelo chef (Demo)"
                    variant="outline"
                    icon="shield-checkmark-outline"
                    onPress={() => {
                      const res = confirmDietaryRestrictions(booking.id);
                      if (res.ok) setPaymentFeedback(null);
                    }}
                    fullWidth
                  />
                </>
              ) : null}

              {booking.status === 'solicitado' || booking.status === 'proposta_recebida' ? (
                <Button
                  label="Simular aceite do chef (Demo)"
                  variant="outline"
                  onPress={() => updateBookingStatus(booking.id, 'aceito')}
                  fullWidth
                />
              ) : null}

              {booking.status === 'aceito' && booking.paymentStatus === 'pendente' ? (
                <Button
                  label={`Confirmar pagamento simulado (${formatBRL(booking.totalPrice)})`}
                  icon="card-outline"
                  disabled={!!(booking.dietaryConfirmationRequired && !booking.dietaryConfirmedByChef)}
                  onPress={() => {
                    const res = confirmSimulatedPayment(booking.id);
                    if (!res.ok) setPaymentFeedback(res.message);
                    else setPaymentFeedback(null);
                  }}
                  fullWidth
                />
              ) : null}

              {canTransitionBookingStatus(booking.status, 'cancelado') ? (
                <Button
                  label="Cancelar reserva"
                  variant="outline"
                  onPress={() => cancelBooking(booking.id, 'Cancelado pelo cliente (Demo)')}
                  fullWidth
                />
              ) : null}
            </View>
          ) : null}

          {/* Unified Presencial / Delivery Timeline */}
          <View style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>
                {isDelivery ? 'Acompanhamento de entrega' : 'Acompanhamento presencial'}
              </Text>
              {booking.status === 'pago_simulado' ||
              booking.status === 'preparo' ||
              booking.status === 'embalando' ||
              booking.status === 'saiu_entrega' ||
              booking.status === 'entregue' ||
              booking.status === 'a_caminho' ||
              booking.status === 'chegou' ||
              booking.status === 'em_andamento' ? (
                <Button label="Avançar etapa" size="sm" variant="outline" onPress={advance} />
              ) : null}
            </View>

            {timeline.map((item, idx) => {
              const done = currentIdx >= idx;
              const current = currentIdx === idx;
              return (
                <View key={item.status} style={styles.tlRow}>
                  <View
                    style={[
                      styles.tlDot,
                      {
                        backgroundColor: done ? palette.primary : palette.surfaceSecondary,
                        borderColor: done ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={done ? 'checkmark' : 'ellipse-outline'}
                      size={15}
                      color={done ? palette.primaryText : palette.textMuted}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Text style={[styles.tlTitle, { color: done ? palette.text : palette.textMuted }]}>
                        {item.title}
                      </Text>
                      {current ? <StatusPill label="Atual" tone="primary" /> : null}
                    </View>
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>{item.subtitle}</Text>
                  </View>
                </View>
              );
            })}
          </View>

          <Divider />

          {/* Safety Code, Check-in/Out, Delivery Attempts & Trusted Contact */}
          {booking.paymentStatus === 'simulado_pago' ? (
            <View style={[styles.box, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <Text style={[styles.chefName, { color: palette.text }]}>
                {isDelivery ? 'Código de entrega & logística' : 'Código de chegada & segurança presencial'}
              </Text>
              {codeRecord ? (
                <View style={{ gap: 8 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                      Código PIN ({codePurpose}): {codeRecord.code}
                    </Text>
                    <StatusPill
                      label={
                        codeRecord.verifiedAt
                          ? 'Validado'
                          : codeRecord.locked
                            ? 'Bloqueado'
                            : `${codeRecord.maxAttempts - codeRecord.attempts} tentativas`
                      }
                      tone={codeRecord.verifiedAt ? 'success' : codeRecord.locked ? 'danger' : 'info'}
                    />
                  </View>
                  {!codeRecord.verifiedAt && !codeRecord.locked ? (
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        value={pinInput}
                        onChangeText={setPinInput}
                        keyboardType="numeric"
                        maxLength={6}
                        placeholder="Digite o código PIN"
                        placeholderTextColor={palette.textMuted}
                        style={[
                          styles.pinInput,
                          { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                        ]}
                      />
                      <Button
                        label="Validar código"
                        size="sm"
                        onPress={() => {
                          verifyBookingConfirmationCode(booking.id, codePurpose, pinInput);
                          setPinInput('');
                        }}
                      />
                    </View>
                  ) : null}
                </View>
              ) : null}

              {booking.checkInOut?.checkedInAt ? (
                <Text style={[styles.smallTxt, { color: palette.success }]}>
                  Check-in registrado: {booking.checkInOut.checkedInAt.slice(11, 16)}
                  {booking.checkInOut.checkedOutAt
                    ? ` · Check-out: ${booking.checkInOut.checkedOutAt.slice(11, 16)}`
                    : ''}
                </Text>
              ) : null}

              {booking.deliveryDetails ? (
                <View style={{ gap: 6 }}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                    Modalidade logística: {booking.deliveryDetails.fulfillmentMode} · Destinatário:{' '}
                    {booking.deliveryDetails.recipientName}
                  </Text>
                  {booking.deliveryDetails.attempts.map((att) => (
                    <Text key={att.id} style={[styles.smallTxt, { color: palette.textMuted }]}>
                      • {att.outcome}: {att.note}
                    </Text>
                  ))}
                  {booking.status === 'saiu_entrega' ? (
                    <Button
                      label="Registrar destinatário ausente (Demo)"
                      variant="outline"
                      size="sm"
                      onPress={() =>
                        logDeliveryAttempt(
                          booking.id,
                          'destinatario_ausente',
                          'Portaria acionada; aguardando 15 min conforme política.',
                          'aguardar_15_min'
                        )
                      }
                    />
                  ) : null}
                </View>
              ) : null}

              <Divider />

              {booking.trustedContact ? (
                <Text style={[styles.smallTxt, { color: palette.info }]}>
                  {booking.trustedContact.summaryText}
                </Text>
              ) : (
                <>
                  <Button
                    label={showSafetyContact ? 'Ocultar contato de confiança' : 'Compartilhar com contato de confiança'}
                    variant="outline"
                    size="sm"
                    icon="people-outline"
                    onPress={() => setShowSafetyContact((v) => !v)}
                  />
                  {showSafetyContact ? (
                    <View style={{ gap: 8 }}>
                      <TextInput
                        value={trustedName}
                        onChangeText={setTrustedName}
                        placeholder="Nome do contato"
                        style={[
                          styles.pinInput,
                          { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                        ]}
                      />
                      <TextInput
                        value={trustedPhone}
                        onChangeText={setTrustedPhone}
                        placeholder="Telefone do contato"
                        style={[
                          styles.pinInput,
                          { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                        ]}
                      />
                      <Button
                        label="Gerar resumo seguro (Demo)"
                        size="sm"
                        onPress={() => shareTrustedContact(booking.id, trustedName, trustedPhone)}
                      />
                    </View>
                  ) : null}
                </>
              )}
            </View>
          ) : null}

          {/* Food Safety Dossier */}
          <View style={[styles.box, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.chefName, { color: palette.text }]}>Segurança alimentar & ficha do cardápio</Text>
            <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
              Ingredientes principais: {foodSafety.allergens.join(', ')}
            </Text>
            {foodSafety.intolerances.length > 0 ? (
              <Text style={[styles.smallTxt, { color: palette.warning }]}>
                Restrições protegidas: {foodSafety.intolerances.join(', ')}
              </Text>
            ) : null}
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
              Contaminação cruzada: {foodSafety.crossContaminationRisks.join(' ')}
            </Text>
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
              Conservação / consumo: {foodSafety.storageInstructions}
            </Text>
          </View>

          {/* Extra Expenses & Optional Tip */}
          <View style={[styles.box, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <Text style={[styles.chefName, { color: palette.text }]}>Despesas extras & aprovação explícita</Text>
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
              Nenhuma despesa extra é incluída no total sem sua aprovação explícita.
            </Text>
            {(booking.extraExpenses ?? []).map((exp) => (
              <View
                key={exp.id}
                style={[styles.expItem, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { fontFamily: Fonts.semiBold, color: palette.text }]}>
                    {exp.description}
                  </Text>
                  <Text style={[styles.smallTxt, { fontFamily: Fonts.bold, color: palette.primary }]}>
                    {formatBRL(exp.amount)}
                  </Text>
                </View>
                <StatusPill
                  label={exp.status === 'aprovada' ? 'Aprovada' : exp.status === 'recusada' ? 'Recusada' : 'Pendente'}
                  tone={exp.status === 'aprovada' ? 'success' : exp.status === 'recusada' ? 'danger' : 'warning'}
                />
                {exp.status === 'pendente' ? (
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <Button
                      label="Aprovar despesa"
                      size="sm"
                      onPress={() => decideExtraExpense(booking.id, exp.id, 'aprovada')}
                    />
                    <Button
                      label="Recusar"
                      size="sm"
                      variant="outline"
                      onPress={() => decideExtraExpense(booking.id, exp.id, 'recusada')}
                    />
                  </View>
                ) : null}
              </View>
            ))}

            {booking.paymentStatus === 'simulado_pago' && booking.status !== 'concluido' && booking.status !== 'cancelado' ? (
              <View style={{ gap: 8 }}>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={extraDesc}
                    onChangeText={setExtraDesc}
                    placeholder="Insumo extra ou estacionamento"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.pinInput,
                      { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                    ]}
                  />
                  <TextInput
                    value={extraAmount}
                    onChangeText={setExtraAmount}
                    keyboardType="numeric"
                    placeholder="R$"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.amtInput,
                      { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary },
                    ]}
                  />
                </View>
                <Button
                  label="Solicitar aprovação de despesa extra (Demo Pro)"
                  variant="outline"
                  size="sm"
                  onPress={() => {
                    const parsed = Number(extraAmount.replace(',', '.'));
                    if (extraDesc.trim() && Number.isFinite(parsed) && parsed > 0) {
                      requestExtraExpense(booking.id, extraDesc.trim(), parsed, 'Comprovante anexo (Demo)');
                      setExtraDesc('');
                      setExtraAmount('');
                    }
                  }}
                />
              </View>
            ) : null}

            {(booking.status === 'concluido' || booking.status === 'entregue') && !(booking.tipAmountCents && booking.tipAmountCents > 0) ? (
              <View style={{ gap: 8, marginTop: 6 }}>
                <Divider />
                <Text style={[styles.smallTxt, { fontFamily: Fonts.semiBold, color: palette.text }]}>
                  Gorjeta opcional para {chef?.name ?? 'o chef'}
                </Text>
                <View style={styles.wrapRow}>
                  {[20, 40, 80].map((val) => (
                    <Chip key={val} label={`+ ${formatBRL(val)}`} onPress={() => addOptionalTip(booking.id, val)} />
                  ))}
                </View>
              </View>
            ) : null}
          </View>

          <Button
            label="Precisa de ajuda ou relatar incidente?"
            variant="outline"
            icon="help-buoy-outline"
            onPress={() => router.push(`/help?bookingId=${booking.id}`)}
          />

          <Divider />

          {/* Avaliação */}
          <View style={{ gap: 12 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Avaliar profissional</Text>
            {booking.reviewed ? (
              <StatusPill label="Avaliação publicada!" tone="success" />
            ) : (
              <>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Pressable key={s} onPress={() => setStars(s)} hitSlop={6}>
                      <Ionicons
                        name={s <= stars ? 'star' : 'star-outline'}
                        size={30}
                        color={s <= stars ? palette.primary : palette.textMuted}
                      />
                    </Pressable>
                  ))}
                </View>
                <View style={styles.wrapRow}>
                  {['Pontualidade', 'Sabor memorável', 'Cozinha limpa', 'Simpatia'].map((t) => (
                    <Chip
                      key={t}
                      label={t}
                      selected={selectedTags.includes(t)}
                      onPress={() =>
                        setSelectedTags((prev) =>
                          prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]
                        )
                      }
                    />
                  ))}
                </View>
                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  placeholder="Conte como foi sua experiência..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text },
                  ]}
                />
                <Button
                  label="Publicar avaliação"
                  onPress={() =>
                    addReview({
                      chefId: booking.chefId,
                      bookingId: booking.id,
                      authorName: userProfile.name,
                      authorCity: userProfile.city,
                      rating: stars,
                      eventType: `${booking.menuTitle} · ${booking.guests} pessoas`,
                      comment: comment.trim() || 'Atendimento excelente e comida maravilhosa!',
                      tags: selectedTags,
                    })
                  }
                />
              </>
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 20 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  backBtn: { padding: 6 },
  title: { fontFamily: Fonts.bold, fontSize: 21 },
  sub: { fontFamily: Fonts.regular, fontSize: 13.5 },
  smallTxt: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  box: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 10 },
  liveCard: { borderRadius: Radii.lg, borderWidth: 1.5, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  chefName: { fontFamily: Fonts.bold, fontSize: 16 },
  price: { fontFamily: Fonts.bold, fontSize: 17 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  secTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  tlRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tlDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tlTitle: { fontFamily: Fonts.semiBold, fontSize: 15 },
  starsRow: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, borderRadius: Radii.md, padding: 12, fontFamily: Fonts.regular, fontSize: 15, minHeight: 74 },
  pinInput: { flex: 1, borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
  amtInput: { width: 76, borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 10, paddingVertical: 9, fontFamily: Fonts.regular, fontSize: 14 },
  expItem: { borderRadius: Radii.md, borderWidth: 1, padding: 10, gap: 8 },
});

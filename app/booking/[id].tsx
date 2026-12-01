import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { BookingStatus } from '@/src/types/duchef';

const TIMELINE: { status: BookingStatus; title: string; subtitle: string }[] = [
  { status: 'solicitado', title: 'Solicitação enviada', subtitle: 'Aguardando aprovação do profissional' },
  { status: 'aceito', title: 'Aceita pelo chef', subtitle: 'Data confirmada pelo profissional — libere o pagamento demo' },
  { status: 'pago_simulado', title: 'Pagamento simulado', subtitle: 'Reserva garantida na demonstração' },
  { status: 'preparo', title: 'Preparo & ingredientes', subtitle: 'Seleção de insumos frescos' },
  { status: 'a_caminho', title: 'Chef a caminho', subtitle: 'Chegada prevista antes do evento' },
  { status: 'em_andamento', title: 'Atendimento em andamento', subtitle: 'Serviço na sua cozinha' },
  { status: 'concluido', title: 'Concluído', subtitle: 'Pronto para avaliação' },
];

export default function BookingTrackerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    bookings,
    chefs,
    confirmDietaryRestrictions,
    updateBookingStatus,
    confirmSimulatedPayment,
    cancelBooking,
    addReview,
    ensureConversationWithChef,
    userProfile,
  } = useDuChef();

  const booking = bookings.find((b) => b.id === id);
  const [stars, setStars] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Pontualidade', 'Sabor memorável']);
  const [comment, setComment] = useState('');
  const [paymentFeedback, setPaymentFeedback] = useState<string | null>(null);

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

  const chef = chefs.find((c) => c.id === booking.chefId);
  const statusMeta = BOOKING_STATUS_META[booking.status];
  const effectiveStatus = booking.status === 'proposta_recebida' ? 'solicitado' : booking.status;
  const currentIdx = TIMELINE.findIndex((t) => t.status === effectiveStatus);

  const advance = () => {
    if (currentIdx >= 0 && currentIdx < TIMELINE.length - 1) {
      updateBookingStatus(booking.id, TIMELINE[currentIdx + 1].status);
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
            <Pressable onPress={() => router.back()} style={styles.backBtn}>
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

          <View style={[styles.box, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
            <View style={styles.chefRow}>
              <CleanImage uri={chef?.avatar ?? ''} style={styles.avatar} label={chef?.name} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.chefName, { color: palette.text }]}>{chef?.name ?? 'Chef demonstrativo'}</Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>{booking.menuTitle}</Text>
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
              <View style={styles.rowBetween}>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Deslocamento</Text>
                <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.travelFee)}</Text>
              </View>
              {booking.addonsTotal > 0 ? (
                <View style={styles.rowBetween}>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Adicionais</Text>
                  <Text style={[styles.smallTxt, { color: palette.text }]}>{formatBRL(booking.addonsTotal)}</Text>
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
              <View style={styles.rowBetween}>
                <Text style={[styles.chefName, { color: palette.text }]}>Total ({booking.paymentStatus === 'simulado_pago' ? 'Pago demo' : booking.paymentStatus === 'reembolsado_demo' ? 'Estornado demo' : 'Pendente'})</Text>
                <Text style={[styles.price, { color: palette.primary }]}>{formatBRL(booking.totalPrice)}</Text>
              </View>
            </View>
          </View>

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

          <View style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Acompanhamento</Text>
              {booking.status === 'pago_simulado' ||
              booking.status === 'preparo' ||
              booking.status === 'a_caminho' ||
              booking.status === 'em_andamento' ? (
                <Button label="Avançar etapa" size="sm" variant="outline" onPress={advance} />
              ) : null}
            </View>

            {TIMELINE.map((item, idx) => {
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
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 50, height: 50, borderRadius: 25 },
  chefName: { fontFamily: Fonts.bold, fontSize: 16 },
  price: { fontFamily: Fonts.bold, fontSize: 17 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  secTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  tlRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tlDot: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  tlTitle: { fontFamily: Fonts.semiBold, fontSize: 15 },
  starsRow: { flexDirection: 'row', gap: 8 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  input: { borderWidth: 1, borderRadius: Radii.md, padding: 12, fontFamily: Fonts.regular, fontSize: 15, minHeight: 74 },
});

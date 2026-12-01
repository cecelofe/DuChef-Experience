import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Chip,
  DuBadge,
  DuButton,
  DuCard,
  EmptyState,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { BookingStatus } from '@/src/types/duchef';

const TIMELINE: { status: BookingStatus; title: string; subtitle: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { status: 'solicitado', title: 'Solicitação enviada', subtitle: 'Aguardando confirmação do chef', icon: 'paper-plane-outline' },
  { status: 'confirmado', title: 'Confirmado pelo Chef', subtitle: 'Data reservada e cardápio alinhado', icon: 'checkmark-circle-outline' },
  { status: 'preparo', title: 'Compras & Mise en Place', subtitle: 'Seleção de ingredientes frescos', icon: 'basket-outline' },
  { status: 'a_caminho', title: 'Chef a caminho', subtitle: 'Previsão de chegada com 1h30 de antecedência', icon: 'car-outline' },
  { status: 'em_andamento', title: 'Serviço em andamento', subtitle: 'Preparação e serviço dos tempos na sua casa', icon: 'flame-outline' },
  { status: 'concluido', title: 'Experiência concluída', subtitle: 'Cozinha entregue limpa · Pronto para avaliação', icon: 'sparkles-outline' },
];

const REVIEW_TAGS = [
  'Pontualidade',
  'Sabor memorável',
  'Apresentação impecável',
  'Cozinha impecável',
  'Atendimento VIP',
  'Custo-benefício',
];

export default function BookingTrackerScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    bookings,
    chefs,
    updateBookingStatus,
    addReview,
    ensureConversationWithChef,
    userProfile,
  } = useDuChef();

  const booking = bookings.find((b) => b.id === id);
  const [stars, setStars] = useState(5);
  const [selectedTags, setSelectedTags] = useState<string[]>(['Sabor memorável', 'Cozinha impecável']);
  const [comment, setComment] = useState('');

  if (!booking) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="receipt-outline"
          title="Reserva não encontrada"
          description="Volte ao seu perfil para acompanhar suas contratações."
          actionLabel="Ir ao perfil"
          onAction={() => router.replace('/(client)/profile')}
        />
      </View>
    );
  }

  const chef = chefs.find((c) => c.id === booking.chefId);
  const currentIdx = TIMELINE.findIndex((t) => t.status === booking.status);

  const advanceStage = () => {
    if (currentIdx >= 0 && currentIdx < TIMELINE.length - 1) {
      updateBookingStatus(booking.id, TIMELINE[currentIdx + 1].status);
    }
  };

  const toggleTag = (t: string) => {
    setSelectedTags((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
  };

  const submitReview = () => {
    addReview({
      chefId: booking.chefId,
      bookingId: booking.id,
      authorName: userProfile.name,
      authorCity: userProfile.city,
      rating: stars,
      eventType: `${booking.menuTitle} · ${booking.guests} pessoas`,
      comment:
        comment.trim() ||
        'Experiência gastronômica impecável do início ao fim. Recomendo fortemente!',
      tags: selectedTags.length > 0 ? selectedTags : ['Sabor memorável'],
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 10, 18), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Top Bar */}
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => router.back()}
              style={[styles.backBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              <Ionicons name="arrow-back" size={19} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.text }]}>Acompanhamento</Text>
              <Text style={[styles.sub, { color: palette.champagneDark }]}>
                Reserva {booking.code} · Modo Demonstração
              </Text>
            </View>
            <DuButton
              label="Chat"
              size="sm"
              variant="outline"
              icon="chatbubble-outline"
              onPress={() => {
                const cid = ensureConversationWithChef(booking.chefId);
                router.push(`/chat/${cid}`);
              }}
            />
          </View>

          {/* Chef & Summary Card */}
          <DuCard style={{ gap: 12 }}>
            <View style={styles.chefRow}>
              <SmartImage uri={chef?.avatar ?? ''} style={styles.chefAvatar} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.chefName, { color: palette.text }]}>
                  {chef?.name ?? 'Chef DuChef'}
                </Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>
                  {booking.menuTitle} · {booking.serviceType}
                </Text>
                <Text style={[styles.smallMuted, { color: palette.textMuted }]}>
                  {formatDateBR(booking.date)} às {booking.time} · {booking.guests} convidados
                </Text>
              </View>
            </View>
            <View style={[styles.infoBox, { backgroundColor: palette.surfaceMuted }]}>
              <Ionicons name="location-outline" size={16} color={palette.forest} />
              <Text style={[styles.smallMuted, { color: palette.text, flex: 1 }]}>
                {booking.address}
              </Text>
            </View>
          </DuCard>

          {/* Stage 14: Live Service Status Timeline */}
          <DuCard style={{ gap: 14 }}>
            <View style={styles.rowBetween}>
              <View>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  14. Status do serviço em tempo real
                </Text>
                <Text style={[styles.smallMuted, { color: palette.textMuted }]}>
                  Simule o avanço das etapas ao vivo durante a demonstração
                </Text>
              </View>
              {booking.status !== 'concluido' && booking.status !== 'cancelado' ? (
                <DuButton
                  label="Avançar etapa"
                  size="sm"
                  variant="gold"
                  iconRight="play-forward"
                  onPress={advanceStage}
                />
              ) : null}
            </View>

            <View style={{ gap: 12 }}>
              {TIMELINE.map((item, idx) => {
                const done = currentIdx >= idx;
                const current = currentIdx === idx;
                return (
                  <View key={item.status} style={styles.timelineRow}>
                    <View
                      style={[
                        styles.timelineDot,
                        {
                          backgroundColor: done ? palette.forest : palette.surfaceMuted,
                          borderColor: current ? palette.champagne : 'transparent',
                          borderWidth: current ? 2.5 : 0,
                        },
                      ]}
                    >
                      <Ionicons
                        name={item.icon}
                        size={16}
                        color={done ? '#C9A66B' : palette.textMuted}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                        <Text
                          style={[
                            styles.tlTitle,
                            { color: done ? palette.text : palette.textMuted },
                          ]}
                        >
                          {item.title}
                        </Text>
                        {current ? <DuBadge label="Atual" tone="gold" /> : null}
                      </View>
                      <Text style={[styles.smallMuted, { color: palette.textMuted }]}>
                        {item.subtitle}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          </DuCard>

          {/* Stage 15: Review Professional */}
          <DuCard style={{ gap: 12 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>
              15. Avaliar o profissional
            </Text>
            {booking.reviewed ? (
              <View style={[styles.reviewedBox, { backgroundColor: palette.successSoft }]}>
                <Ionicons name="checkmark-circle" size={22} color={palette.success} />
                <Text style={[styles.tlTitle, { color: palette.success }]}>
                  Avaliação registrada com sucesso no perfil do chef!
                </Text>
              </View>
            ) : (
              <>
                <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>
                  {booking.status === 'concluido'
                    ? 'Conte como foi sua experiência gastronômica:'
                    : 'Você já pode testar o fluxo de avaliação ou avançar o status até "Concluído".'}
                </Text>
                <View style={styles.starsRow}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <Pressable key={s} onPress={() => setStars(s)} hitSlop={6}>
                      <Ionicons
                        name={s <= stars ? 'star' : 'star-outline'}
                        size={32}
                        color={palette.champagne}
                      />
                    </Pressable>
                  ))}
                </View>

                <View style={styles.wrapRow}>
                  {REVIEW_TAGS.map((tag) => (
                    <Chip
                      key={tag}
                      label={tag}
                      selected={selectedTags.includes(tag)}
                      onPress={() => toggleTag(tag)}
                    />
                  ))}
                </View>

                <TextInput
                  value={comment}
                  onChangeText={setComment}
                  multiline
                  placeholder="Escreva um comentário sobre o sabor, pontualidade e organização..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.reviewInput,
                    { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
                  ]}
                />

                <DuButton
                  label="Publicar avaliação"
                  variant="primary"
                  icon="star"
                  onPress={submitReview}
                  fullWidth
                />
              </>
            )}
          </DuCard>

          {/* Financial Receipt */}
          <DuCard style={{ gap: 8 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Resumo financeiro (Simulado)</Text>
            <View style={styles.rowBetween}>
              <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>Honorário base</Text>
              <Text style={[styles.tlTitle, { color: palette.text }]}>{formatBRL(booking.baseSubtotal)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>Ingredientes ({booking.ingredientProvider})</Text>
              <Text style={[styles.tlTitle, { color: palette.text }]}>{formatBRL(booking.ingredientsCost)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>Personalizações</Text>
              <Text style={[styles.tlTitle, { color: palette.text }]}>{formatBRL(booking.addonsTotal)}</Text>
            </View>
            <View style={styles.rowBetween}>
              <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>Taxa DuChef</Text>
              <Text style={[styles.tlTitle, { color: palette.text }]}>{formatBRL(booking.platformFee)}</Text>
            </View>
            {booking.discountAmount > 0 ? (
              <View style={styles.rowBetween}>
                <Text style={[styles.smallMuted, { color: palette.success }]}>Desconto ({booking.couponCode})</Text>
                <Text style={[styles.tlTitle, { color: palette.success }]}>-{formatBRL(booking.discountAmount)}</Text>
              </View>
            ) : null}
            <View style={[styles.totalRow, { borderTopColor: palette.border }]}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Total</Text>
              <Text style={[styles.totalVal, { color: palette.forest }]}>{formatBRL(booking.totalPrice)}</Text>
            </View>
            <DuButton
              label="Voltar para a Home"
              variant="outline"
              onPress={() => router.replace('/(client)')}
              fullWidth
              style={{ marginTop: 6 }}
            />
          </DuCard>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 16 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontFamily: Fonts.displayBold, fontSize: 22 },
  sub: { fontFamily: Fonts.sansMedium, fontSize: 12.5 },
  smallMuted: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  chefRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  chefAvatar: { width: 56, height: 56, borderRadius: 28 },
  chefName: { fontFamily: Fonts.displayBold, fontSize: 18 },
  infoBox: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: Radii.md },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  timelineRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timelineDot: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  tlTitle: { fontFamily: Fonts.sansBold, fontSize: 14 },
  reviewedBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radii.md },
  starsRow: { flexDirection: 'row', gap: 8, paddingVertical: 4 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  reviewInput: { borderWidth: 1, borderRadius: Radii.md, padding: 12, fontFamily: Fonts.sans, fontSize: 14, minHeight: 74 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
  totalVal: { fontFamily: Fonts.displayBold, fontSize: 22 },
});

import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { ALLERGY_OPTIONS } from '@/src/data/seed';
import { calculateBookingPrice } from '@/src/services/pricing';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Dish } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';

export default function ChefProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    dishes,
    reviews,
    favoriteChefIds,
    toggleFavoriteChef,
    ensureConversationWithChef,
    requestQuote,
    sendMessage,
    userProfile,
    platformSettings,
    showToast,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === id);
  const [selectedDate, setSelectedDate] = useState(chef?.availableDates[0] ?? getRelativeIsoDate(3));
  const [quoteModal, setQuoteModal] = useState(false);
  const [quoteGuests, setQuoteGuests] = useState('8');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteAllergies, setQuoteAllergies] = useState<string[]>([]);
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);

  if (!chef) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="person-outline"
          title="Profissional não encontrado"
          description="Volte para a lista de chefs para escolher outro profissional."
          actionLabel="Voltar"
          onAction={() => router.back()}
        />
      </View>
    );
  }

  const isFav = favoriteChefIds.includes(chef.id);
  const chefDishes = dishes.filter((d) => d.chefId === chef.id);
  const chefReviews = reviews.filter((r) => r.chefId === chef.id && r.visible);

  const handleOpenChat = () => {
    const cid = ensureConversationWithChef(chef.id);
    router.push(`/chat/${cid}`);
  };

  const handleSendQuoteRequest = () => {
    const parsedGuests = Number(quoteGuests);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 120) {
      showToast('Convidados inválidos', 'Informe um número inteiro entre 1 e 120 pessoas.', 'warning');
      return;
    }
    const quoteMenu = chef.menus[0];
    const calc = calculateBookingPrice({
      pricePerGuest: quoteMenu?.pricePerGuest ?? chef.startingPrice,
      guests: parsedGuests,
      ingredientProvider: 'chef',
      addons: [],
      distanceKm: chef.distanceKm,
      commissionPercent: platformSettings.commissionPercent,
      clientServiceFeePercent: platformSettings.clientServiceFeePercent,
    });
    const prop = requestQuote({
      chefId: chef.id,
      serviceType: chef.services[0] ?? 'Jantar personalizado',
      menuId: quoteMenu?.id,
      menuTitle: quoteMenu?.title,
      durationHours: quoteMenu?.durationHours,
      date: selectedDate,
      time: '20:00',
      guests: parsedGuests,
      address: userProfile.address,
      dietaryNotes: quoteNotes.trim(),
      allergies: quoteAllergies,
      ingredientProvider: 'chef',
      estimatedTotal: calc.totalPrice,
    });
    const cid = ensureConversationWithChef(chef.id);
    const restrictionSuffix =
      quoteAllergies.length > 0 ? ` Restrições: ${quoteAllergies.join(', ')}.` : '';
    sendMessage(cid, {
      sender: 'client',
      kind: 'text',
      text: `Solicitei orçamento (${prop.code}) para ${parsedGuests} pessoas em ${formatDateBR(selectedDate)} (${quoteMenu?.title ?? chef.services[0]}). Estimativa: ${formatBRL(calc.totalPrice)}.${restrictionSuffix}`,
    });
    setQuoteModal(false);
    setQuoteAllergies([]);
    setQuoteNotes('');
    router.push(`/chat/${cid}`);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 112 }}>
        {/* 1. Fotografia profissional */}
        <View style={styles.heroWrap}>
          <CleanImage uri={chef.coverImage} style={styles.heroImg} label={chef.name} />
          <View style={[styles.heroActions, { top: Math.max(insets.top + 8, 14) }]}>
            <Pressable
              onPress={() => router.back()}
              accessibilityLabel="Voltar"
              style={styles.circleBtn}
            >
              <Ionicons name="arrow-back" size={20} color="#111816" />
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() =>
                  showToast('Link copiado (Demo)', `Perfil demonstrativo de ${chef.name} pronto para compartilhar.`)
                }
                accessibilityLabel="Compartilhar chef"
                style={styles.circleBtn}
              >
                <Ionicons name="share-outline" size={19} color="#111816" />
              </Pressable>
              <Pressable
                onPress={handleOpenChat}
                accessibilityLabel="Conversar com chef"
                style={styles.circleBtn}
              >
                <Ionicons name="chatbubble-outline" size={19} color="#111816" />
              </Pressable>
              <Pressable
                onPress={() => toggleFavoriteChef(chef.id)}
                accessibilityLabel="Favoritar chef"
                style={styles.circleBtn}
              >
                <Ionicons
                  name={isFav ? 'heart' : 'heart-outline'}
                  size={20}
                  color={isFav ? '#EF4444' : '#111816'}
                />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.container}>
          {/* 2. Nome e especialidade + 3. Avaliações */}
          <View style={styles.identityBlock}>
            <View style={styles.avatarRow}>
              <CleanImage uri={chef.avatar} style={styles.avatar} />
              <View style={{ flex: 1, gap: 4 }}>
                <StatusPill label="Perfil demonstrativo" tone="neutral" />
                <Text style={[styles.name, { color: palette.text }]}>{chef.name}</Text>
                <Text style={[styles.specialty, { color: palette.textSecondary }]}>
                  {chef.specialty}
                </Text>
              </View>
            </View>

            <View style={[styles.metricsStrip, { backgroundColor: palette.surfaceSecondary }]}>
              <View style={styles.metricItem}>
                <Text style={[styles.metricVal, { color: palette.text }]}>★ {chef.rating.toFixed(2)}</Text>
                <Text style={[styles.metricLbl, { color: palette.textMuted }]}>{chef.reviewCount} avaliações</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={[styles.metricVal, { color: palette.text }]}>{chef.distanceKm} km</Text>
                <Text style={[styles.metricLbl, { color: palette.textMuted }]}>{chef.neighborhood}</Text>
              </View>
              <View style={styles.metricItem}>
                <Text style={[styles.metricVal, { color: palette.primary }]}>{formatBRL(chef.startingPrice)}</Text>
                <Text style={[styles.metricLbl, { color: palette.textMuted }]}>por pessoa</Text>
              </View>
            </View>
          </View>

          <Divider />

          {/* 4. Apresentação */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Apresentação</Text>
            <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{chef.bio}</Text>
            {chef.credentials.length > 0 ? (
              <View style={[styles.wrapRow, { marginTop: 4 }]}>
                {chef.credentials.map((cred) => (
                  <StatusPill key={cred} label={cred} tone="neutral" />
                ))}
              </View>
            ) : null}
          </View>

          <Divider />

          {/* 5. Serviços disponíveis */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Serviços disponíveis</Text>
            <View style={styles.wrapRow}>
              {chef.services.map((srv) => (
                <StatusPill key={srv} label={srv} tone="primary" />
              ))}
            </View>
          </View>

          <Divider />

          {/* 6. Cardápios */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Cardápios</Text>
            {chef.menus.map((menu) => (
              <View
                key={menu.id}
                style={[styles.menuBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
              >
                <View style={styles.rowBetween}>
                  <Text style={[styles.menuTitle, { color: palette.text }]}>{menu.title}</Text>
                  <Text style={[styles.menuPrice, { color: palette.primary }]}>
                    {formatBRL(menu.pricePerGuest)}/pessoa
                  </Text>
                </View>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>{menu.subtitle}</Text>
                {menu.courses.map((c, idx) => (
                  <Text key={c} style={[styles.courseTxt, { color: palette.text }]}>
                    {idx + 1}. {c}
                  </Text>
                ))}
                <Button
                  label="Escolher este cardápio"
                  variant="outline"
                  size="sm"
                  onPress={() =>
                    router.push({
                      pathname: '/booking/new',
                      params: { chefId: chef.id, menuId: menu.id, date: selectedDate },
                    })
                  }
                />
              </View>
            ))}
          </View>

          <Divider />

          {/* 7. Fotografias dos pratos */}
          {chefDishes.length > 0 ? (
            <>
              <View style={styles.section}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Fotografias dos pratos</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                  {chefDishes.map((dish) => (
                    <Pressable
                      key={dish.id}
                      onPress={() => setSelectedDish(dish)}
                      style={[styles.dishCard, { borderColor: palette.border, backgroundColor: palette.surface }]}
                    >
                      <CleanImage uri={dish.image} style={styles.dishImg} label={dish.name} />
                      <View style={{ padding: 10, gap: 2 }}>
                        <Text style={[styles.dishName, { color: palette.text }]} numberOfLines={2}>
                          {dish.name}
                        </Text>
                        <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                          {dish.course} · Ver detalhes
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
              <Divider />
            </>
          ) : null}

          {/* 8. Disponibilidade */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Disponibilidade</Text>
            <View style={styles.wrapRow}>
              {chef.availableDates.map((iso) => (
                <Chip
                  key={iso}
                  label={formatDateBR(iso)}
                  selected={selectedDate === iso}
                  onPress={() => setSelectedDate(iso)}
                />
              ))}
            </View>
          </View>

          <Divider />

          {/* 9. Informações sobre ingredientes */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Sobre os ingredientes</Text>
            <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>
              {chef.ingredientPolicy}
            </Text>
          </View>

          <Divider />

          {/* 10. Comentários dos clientes */}
          <View style={styles.section}>
            <Text style={[styles.secTitle, { color: palette.text }]}>
              Comentários dos clientes ({chefReviews.length})
            </Text>
            {chefReviews.length === 0 ? (
              <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                Ainda sem comentários visíveis.
              </Text>
            ) : (
              <>
                {(showAllReviews ? chefReviews : chefReviews.slice(0, 4)).map((rev) => (
                  <View
                    key={rev.id}
                    style={[styles.reviewBox, { backgroundColor: palette.surfaceSecondary }]}
                  >
                    <View style={styles.rowBetween}>
                      <Text style={[styles.revAuthor, { color: palette.text }]}>{rev.authorName}</Text>
                      <Text style={[styles.revRating, { color: palette.text }]}>★ {rev.rating.toFixed(1)}</Text>
                    </View>
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                      {rev.eventType} · {formatDateBR(rev.date)}
                    </Text>
                    <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{rev.comment}</Text>
                  </View>
                ))}
                {chefReviews.length > 4 ? (
                  <Button
                    label={showAllReviews ? 'Mostrar menos avaliações' : `Ver todas as avaliações (${chefReviews.length})`}
                    variant="outline"
                    size="sm"
                    onPress={() => setShowAllReviews((prev) => !prev)}
                  />
                ) : null}
              </>
            )}
          </View>
        </View>
      </ScrollView>

      {/* Fixed Bottom Action Bar: Contratar chef + Solicitar orçamento */}
      <View
        style={[
          styles.stickyBar,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom + 10, 14),
          },
        ]}
      >
        <View style={styles.stickyInner}>
          <Button
            label="Pedir orçamento"
            variant="outline"
            onPress={() => setQuoteModal(true)}
            style={{ flex: 1 }}
          />
          <Button
            label="Contratar chef"
            onPress={() =>
              router.push({
                pathname: '/booking/new',
                params: { chefId: chef.id, date: selectedDate },
              })
            }
            style={{ flex: 1 }}
          />
        </View>
      </View>

      {/* Dish Detail Modal */}
      <Modal
        visible={!!selectedDish}
        transparent
        animationType="fade"
        onRequestClose={() => setSelectedDish(null)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          {selectedDish ? (
            <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <CleanImage uri={selectedDish.image} style={{ width: '100%', height: 180, borderRadius: Radii.md }} />
              <View style={styles.rowBetween}>
                <StatusPill label={selectedDish.course} tone="primary" />
                <Pressable onPress={() => setSelectedDish(null)} hitSlop={8}>
                  <Ionicons name="close" size={22} color={palette.textSecondary} />
                </Pressable>
              </View>
              <Text style={[styles.secTitle, { color: palette.text }]}>{selectedDish.name}</Text>
              <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>
                {selectedDish.description}
              </Text>
              <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                Tempo médio de preparo: {selectedDish.prepTimeMin} min · Estimativa {formatBRL(selectedDish.priceEstimate)}/pessoa
              </Text>
              {selectedDish.dietaryTags.length > 0 ? (
                <View style={styles.wrapRow}>
                  {selectedDish.dietaryTags.map((tag) => (
                    <StatusPill key={tag} label={tag} tone="neutral" />
                  ))}
                </View>
              ) : null}
              <Button
                label="Incluir em uma reserva"
                fullWidth
                onPress={() => {
                  setSelectedDish(null);
                  router.push({
                    pathname: '/booking/new',
                    params: { chefId: chef.id, date: selectedDate },
                  });
                }}
              />
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Request Quote Modal */}
      <Modal visible={quoteModal} transparent animationType="fade" onRequestClose={() => setQuoteModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Solicitar orçamento</Text>
              <Pressable onPress={() => setQuoteModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
              Data selecionada: {formatDateBR(selectedDate)} · {chef.name}
            </Text>
            <TextInput
              value={quoteGuests}
              onChangeText={setQuoteGuests}
              keyboardType="numeric"
              placeholder="Número de pessoas"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
            />
            <TextInput
              value={quoteNotes}
              onChangeText={setQuoteNotes}
              multiline
              placeholder="Preferências, restrições ou dúvidas..."
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { minHeight: 74, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
            />
            <View style={{ gap: 6 }}>
              <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>Restrições alimentares</Text>
              <View style={styles.wrapRow}>
                {ALLERGY_OPTIONS.slice(0, 5).map((tag) => (
                  <Chip
                    key={tag}
                    label={tag}
                    selected={quoteAllergies.includes(tag)}
                    onPress={() =>
                      setQuoteAllergies((prev) =>
                        prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                      )
                    }
                  />
                ))}
              </View>
            </View>
            <Button
              label="Enviar solicitação e abrir chat"
              onPress={handleSendQuoteRequest}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroWrap: { height: 260, position: 'relative' },
  heroImg: { width: '100%', height: '100%' },
  heroActions: {
    position: 'absolute',
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.92)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  container: { width: '100%', maxWidth: 820, alignSelf: 'center', padding: 18, gap: 22 },
  identityBlock: { gap: 14 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 68, height: 68, borderRadius: 34 },
  name: { fontFamily: Fonts.bold, fontSize: 23 },
  specialty: { fontFamily: Fonts.regular, fontSize: 15 },
  metricsStrip: { flexDirection: 'row', borderRadius: Radii.md, padding: 14, justifyContent: 'space-around' },
  metricItem: { alignItems: 'center' },
  metricVal: { fontFamily: Fonts.bold, fontSize: 16.5 },
  metricLbl: { fontFamily: Fonts.regular, fontSize: 12.5, marginTop: 2 },
  section: { gap: 10 },
  secTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  bodyTxt: { fontFamily: Fonts.regular, fontSize: 15, lineHeight: 22 },
  smallTxt: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  menuBox: { borderRadius: Radii.md, borderWidth: 1, padding: 14, gap: 8 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  menuTitle: { fontFamily: Fonts.bold, fontSize: 16, flex: 1 },
  menuPrice: { fontFamily: Fonts.bold, fontSize: 15 },
  courseTxt: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  dishCard: { width: 190, borderRadius: Radii.md, borderWidth: 1, overflow: 'hidden' },
  dishImg: { width: '100%', height: 118 },
  dishName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  reviewBox: { borderRadius: Radii.md, padding: 14, gap: 5 },
  revAuthor: { fontFamily: Fonts.bold, fontSize: 14.5 },
  revRating: { fontFamily: Fonts.semiBold, fontSize: 14 },
  stickyBar: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  stickyInner: { width: '100%', maxWidth: 820, flexDirection: 'row', gap: 10 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 12 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 13, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 15 },
});

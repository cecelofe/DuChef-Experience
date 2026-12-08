import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  Share,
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
import { useCart } from '@/src/store/CartContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Dish } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';

type ProfileTab = 'sobre' | 'cardapios' | 'avaliacoes' | 'politicas';

const TABS: { id: ProfileTab; label: string }[] = [
  { id: 'sobre', label: 'Sobre' },
  { id: 'cardapios', label: 'Cardápios & pratos' },
  { id: 'avaliacoes', label: 'Avaliações' },
  { id: 'politicas', label: 'Políticas' },
];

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
  const { addDish, itemCount } = useCart();

  const chef = chefs.find((c) => c.id === id);
  const [selectedDate, setSelectedDate] = useState(chef?.availableDates[0] ?? getRelativeIsoDate(3));
  const [quoteModal, setQuoteModal] = useState(false);
  const [quoteGuests, setQuoteGuests] = useState('8');
  const [quoteNotes, setQuoteNotes] = useState('');
  const [quoteAllergies, setQuoteAllergies] = useState<string[]>([]);
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [showAllReviews, setShowAllReviews] = useState(false);
  const [activeTab, setActiveTab] = useState<ProfileTab>('sobre');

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

  const handleShare = async () => {
    try {
      await Share.share({
        message: `Conheça ${chef.name} — ${chef.specialty}. Perfil demonstrativo DuChef.`,
      });
      showToast('Perfil compartilhado', 'Convite demonstrativo gerado.', 'info');
    } catch {
      showToast('Compartilhamento indisponível', 'Este ambiente não permite compartilhar diretamente.', 'warning');
    }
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

  const addSelectedDishToCart = () => {
    if (!selectedDish) return;
    addDish(selectedDish);
    showToast('Adicionado à sacola', `${selectedDish.name} está na sua sacola demo.`, 'success');
    setSelectedDish(null);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 112 }}>
        <View style={styles.heroWrap}>
          <CleanImage uri={chef.coverImage} style={styles.heroImg} label={chef.name} />
          <View style={[styles.heroActions, { top: Math.max(insets.top + 8, 14) }]}>
            <Pressable onPress={() => router.back()} accessibilityLabel="Voltar" style={styles.circleBtn}>
              <Ionicons name="arrow-back" size={20} color="#111816" />
            </Pressable>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable onPress={handleShare} accessibilityLabel="Compartilhar chef" style={styles.circleBtn}>
                <Ionicons name="share-outline" size={19} color="#111816" />
              </Pressable>
              <Pressable
                onPress={() => router.push('/cart')}
                accessibilityLabel={`Abrir sacola com ${itemCount} itens`}
                style={styles.circleBtn}
              >
                <Ionicons name="bag-handle-outline" size={19} color="#111816" />
                {itemCount > 0 ? (
                  <View style={[styles.cartBadge, { backgroundColor: palette.primary }]}>
                    <Text style={styles.cartBadgeTxt}>{itemCount > 9 ? '9+' : itemCount}</Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable onPress={handleOpenChat} accessibilityLabel="Conversar com chef" style={styles.circleBtn}>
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
              <View style={styles.metricItem}>
                <Text style={[styles.metricVal, { color: palette.text }]}>até {chef.maxGuests}</Text>
                <Text style={[styles.metricLbl, { color: palette.textMuted }]}>convidados</Text>
              </View>
            </View>
          </View>

          <View style={styles.tabsRow}>
            {TABS.map((tab) => (
              <Chip
                key={tab.id}
                label={tab.label}
                selected={activeTab === tab.id}
                onPress={() => setActiveTab(tab.id)}
              />
            ))}
          </View>

          <Divider />

          {activeTab === 'sobre' ? (
            <>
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

              <View style={styles.section}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Serviços disponíveis</Text>
                <View style={styles.wrapRow}>
                  {chef.services.map((srv) => (
                    <StatusPill key={srv} label={srv} tone="primary" />
                  ))}
                </View>
              </View>

              <Divider />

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
                <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                  Agenda demonstrativa. A data final é validada novamente pelo motor de reservas no
                  momento da contratação.
                </Text>
              </View>

              <Divider />

              <View style={styles.section}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Experiência e áreas de atendimento</Text>
                <View style={styles.wrapRow}>
                  <StatusPill label={`${chef.yearsExperience} anos de experiência`} tone="info" />
                  <StatusPill label={`${chef.completedEvents} eventos demo`} tone="neutral" />
                  <StatusPill label={`Resposta em ${chef.responseTime}`} tone="success" />
                  <StatusPill label={`Atende ${chef.city}`} tone="neutral" />
                </View>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  Especialidades: {chef.specialties.join(' · ')}
                </Text>
                <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                  Idiomas: {chef.languages.join(', ')}
                </Text>
              </View>
            </>
          ) : null}

          {activeTab === 'cardapios' ? (
            <>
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
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                      Mínimo {menu.minGuests} convidados · {menu.durationHours}h ·{' '}
                      {menu.dietaryTags.join(', ') || 'sem tags declaradas'}
                    </Text>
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

              {chefDishes.length > 0 ? (
                <View style={styles.section}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>Fotografias dos pratos</Text>
                  <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                    Toque em um prato para ver detalhes, ingredientes e adicionar à sacola.
                  </Text>
                  <View style={styles.dishesGrid}>
                    {chefDishes.map((dish) => (
                      <Pressable
                        key={dish.id}
                        onPress={() => setSelectedDish(dish)}
                        accessibilityRole="button"
                        accessibilityLabel={`Ver detalhes de ${dish.name}`}
                        style={[styles.dishCard, { borderColor: palette.border, backgroundColor: palette.surface }]}
                      >
                        <CleanImage uri={dish.image} style={styles.dishImg} label={dish.name} />
                        <View style={{ padding: 10, gap: 2 }}>
                          <Text style={[styles.dishName, { color: palette.text }]} numberOfLines={2}>
                            {dish.name}
                          </Text>
                          <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                            {dish.course} · {formatBRL(dish.priceEstimate)}
                          </Text>
                        </View>
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}
            </>
          ) : null}

          {activeTab === 'avaliacoes' ? (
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
                  {(showAllReviews ? chefReviews : chefReviews.slice(0, 6)).map((rev) => (
                    <View key={rev.id} style={[styles.reviewBox, { backgroundColor: palette.surfaceSecondary }]}>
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
                  {chefReviews.length > 6 ? (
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
          ) : null}

          {activeTab === 'politicas' ? (
            <View style={{ gap: 16 }}>
              <View style={styles.section}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Ingredientes e segurança alimentar</Text>
                <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{chef.ingredientPolicy}</Text>
                <View style={styles.wrapRow}>
                  {chef.verifiedDietaryTags.length > 0 ? (
                    chef.verifiedDietaryTags.map((tag) => (
                      <StatusPill key={tag} label={`Tag demo: ${tag}`} tone="success" />
                    ))
                  ) : (
                    <StatusPill label="Sem tags alimentares declaradas" tone="neutral" />
                  )}
                </View>
                <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                  Tags são demonstrativas e não representam certificação oficial. Toda restrição
                  alimentar exige confirmação explícita do chef antes do pagamento simulado.
                </Text>
              </View>

              <Divider />

              <View style={styles.section}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Políticas demonstrativas</Text>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  • Cancelamento: disponível antes do início do preparo, com estorno demonstrativo.
                </Text>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  • Deslocamento: calculado pela distância cadastrada, sem rastreamento real por padrão.
                </Text>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  • Despesas extras: sempre enviadas para aprovação explícita do cliente.
                </Text>
                <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                  • Privacidade: endereço completo protegido antes da autorização de acompanhamento.
                </Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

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
                label={`Adicionar à sacola · ${formatBRL(selectedDish.priceEstimate)}`}
                icon="bag-add-outline"
                onPress={addSelectedDishToCart}
                fullWidth
              />
              <Button
                label="Incluir em uma reserva"
                variant="outline"
                onPress={() => {
                  setSelectedDish(null);
                  router.push({
                    pathname: '/booking/new',
                    params: { chefId: chef.id, date: selectedDate },
                  });
                }}
                fullWidth
              />
            </View>
          ) : null}
        </View>
      </Modal>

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
            <Button label="Enviar solicitação e abrir chat" onPress={handleSendQuoteRequest} fullWidth />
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
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeTxt: { color: '#FFFFFF', fontFamily: Fonts.bold, fontSize: 9.5 },
  container: { width: '100%', maxWidth: 980, alignSelf: 'center', padding: 18, gap: 18 },
  identityBlock: { gap: 14 },
  avatarRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 68, height: 68, borderRadius: 34 },
  name: { fontFamily: Fonts.bold, fontSize: 23 },
  specialty: { fontFamily: Fonts.regular, fontSize: 15 },
  metricsStrip: { flexDirection: 'row', borderRadius: Radii.md, padding: 14, justifyContent: 'space-around', flexWrap: 'wrap', gap: 12 },
  metricItem: { alignItems: 'center', minWidth: 72 },
  metricVal: { fontFamily: Fonts.bold, fontSize: 16.5 },
  metricLbl: { fontFamily: Fonts.regular, fontSize: 12.5, marginTop: 2 },
  tabsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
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
  dishesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  dishCard: { width: 190, borderRadius: Radii.md, borderWidth: 1, overflow: 'hidden' },
  dishImg: { width: '100%', height: 118 },
  dishName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  reviewBox: { borderRadius: Radii.md, padding: 14, gap: 5 },
  revAuthor: { fontFamily: Fonts.bold, fontSize: 14.5 },
  revRating: { fontFamily: Fonts.semiBold, fontSize: 14 },
  stickyBar: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  stickyInner: { width: '100%', maxWidth: 980, flexDirection: 'row', gap: 10 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 12 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 13, paddingVertical: 11, fontFamily: Fonts.regular, fontSize: 15 },
});

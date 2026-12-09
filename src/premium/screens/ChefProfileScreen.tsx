import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, Share, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanImage } from '@/src/components/ui/CleanPrimitives';
import { ALLERGY_OPTIONS } from '@/src/data/seed';
import { calculateBookingPrice } from '@/src/services/pricing';
import { useCart } from '@/src/store/CartContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Dish } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';
import {
  PremiumButton,
  PremiumIconButton,
  PremiumPill,
  PremiumPressable,
  PremiumSheet,
  usePremiumLayout,
  usePremiumTheme,
} from '../components';
import { PremiumGlass } from '../glass';
import { PremiumRadius, PremiumShadow, PremiumTheme, PremiumType } from '../tokens';

type Tab = 'sobre' | 'cardapios' | 'avaliacoes' | 'politicas';

const TABS: { id: Tab; label: string }[] = [
  { id: 'sobre', label: 'Sobre' },
  { id: 'cardapios', label: 'Cardápios & pratos' },
  { id: 'avaliacoes', label: 'Avaliações' },
  { id: 'politicas', label: 'Políticas' },
];

export function PremiumChefProfileScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const theme = usePremiumTheme();
  const { isDesktop, isCompact } = usePremiumLayout();
  const {
    chefs,
    dishes,
    reviews,
    favoriteChefIds,
    toggleFavoriteChef,
    requestQuote,
    userProfile,
    platformSettings,
    showToast,
  } = useDuChef();
  const { addDish } = useCart();
  const chef = chefs.find((item) => item.id === id);
  const [tab, setTab] = useState<Tab>('sobre');
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [guests, setGuests] = useState('8');
  const [notes, setNotes] = useState('');
  const [allergies, setAllergies] = useState<string[]>([]);
  const [selectedDate, setSelectedDate] = useState(chef?.availableDates[0] ?? getRelativeIsoDate(3));

  const chefDishes = useMemo(() => dishes.filter((dish) => dish.chefId === chef?.id), [dishes, chef?.id]);
  const chefReviews = useMemo(
    () => reviews.filter((review) => review.chefId === chef?.id && review.visible),
    [reviews, chef?.id]
  );
  if (!chef) {
    return (
      <View style={{ flex: 1, backgroundColor: theme.background, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Text style={[PremiumType.h2, { color: theme.text }]}>Profissional não encontrado</Text>
        <PremiumButton label="Voltar" onPress={() => router.back()} style={{ marginTop: 16 }} />
      </View>
    );
  }
  const favorite = favoriteChefIds.includes(chef.id);

  const hire = () => {
    router.push({ pathname: '/booking/new', params: { chefId: chef.id, date: selectedDate } });
  };

  const share = async () => {
    try {
      await Share.share({ message: `Conheça ${chef.name} — ${chef.specialty}. Perfil demonstrativo DuChef.` });
    } catch {
      showToast('Compartilhamento indisponível', 'Este ambiente não permite compartilhar diretamente.', 'warning');
    }
  };

  const openQuote = () => setQuoteOpen(true);

  const sendQuote = () => {
    const parsedGuests = Number(guests);
    if (!Number.isInteger(parsedGuests) || parsedGuests < 1 || parsedGuests > 120) {
      showToast('Convidados inválidos', 'Informe um número entre 1 e 120.', 'warning');
      return;
    }
    const baseMenu = chef.menus[0];
    const calc = calculateBookingPrice({
      pricePerGuest: baseMenu?.pricePerGuest ?? chef.startingPrice,
      guests: parsedGuests,
      ingredientProvider: 'chef',
      addons: [],
      distanceKm: chef.distanceKm,
      commissionPercent: platformSettings.commissionPercent,
      clientServiceFeePercent: platformSettings.clientServiceFeePercent,
    });
    requestQuote({
      chefId: chef.id,
      serviceType: chef.services[0] ?? 'Jantar personalizado',
      menuId: baseMenu?.id,
      menuTitle: baseMenu?.title,
      durationHours: baseMenu?.durationHours,
      date: selectedDate,
      time: '20:00',
      guests: parsedGuests,
      address: userProfile.address,
      dietaryNotes: notes.trim(),
      allergies,
      ingredientProvider: 'chef',
      estimatedTotal: calc.totalPrice,
    });
    setQuoteOpen(false);
    showToast('Solicitação enviada', 'O chef responderá com uma proposta demonstrativa.', 'success');
    router.push('/client/bookings?tab=proposals');
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 146 + insets.bottom }}
      >
        <View style={[styles.hero, { height: isDesktop ? 340 : 300 }]}>
          <CleanImage uri={chef.coverImage} style={StyleSheet.absoluteFill} label={chef.name} />
          <LinearGradient
            colors={['rgba(5,12,8,0.30)', 'rgba(5,12,8,0.02)', 'rgba(5,12,8,0.62)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={[styles.heroTop, { paddingTop: Math.max(insets.top + 8, 18) }]}>
            <PremiumIconButton icon="chevron-back" label="Voltar" onPress={() => router.back()} />
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <PremiumIconButton icon="share-outline" label="Compartilhar perfil" onPress={share} />
              <PremiumIconButton
                icon={favorite ? 'heart' : 'heart-outline'}
                label={favorite ? 'Remover dos favoritos' : 'Favoritar chef'}
                onPress={() => toggleFavoriteChef(chef.id)}
              />
            </View>
          </View>
          <View style={styles.heroBottom}>
            <View style={styles.heroBadges}>
              <View style={styles.heroBadge}>
                <Ionicons name="star" size={12} color="#F2C98A" />
                <Text style={styles.heroBadgeText}>{chef.rating.toFixed(2)}</Text>
              </View>
              {chef.availableToday ? (
                <View style={[styles.heroBadge, { backgroundColor: 'rgba(255,253,248,0.9)' }]}>
                  <View style={styles.availableDot} />
                  <Text style={[styles.heroBadgeText, { color: '#1E4D3A' }]}>Disponível hoje</Text>
                </View>
              ) : null}
            </View>
            <Text style={styles.heroName}>{chef.name}</Text>
            <Text style={styles.heroSpecialty}>{chef.specialty}</Text>
            <Text style={styles.heroLocation}>
              <Ionicons name="location-outline" size={13} /> {chef.neighborhood}, {chef.city} · {chef.distanceKm.toFixed(1)} km
            </Text>
          </View>
        </View>

        <View style={[styles.content, isDesktop && styles.contentDesktop]}>
          <View style={styles.factsRow}>
            <Fact icon="people-outline" label={`${chef.maxGuests} convidados`} />
            <Fact icon="time-outline" label={chef.responseTime} />
            <Fact icon="sparkles-outline" label={`${chef.yearsExperience} anos`} />
          </View>

          <View style={styles.tabs}>
            {TABS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setTab(item.id)}
                accessibilityRole="tab"
                accessibilityState={{ selected: tab === item.id }}
                style={[styles.tab, tab === item.id && { borderBottomColor: theme.primary }]}
              >
                <Text style={[styles.tabText, { color: tab === item.id ? theme.primary : theme.textMuted }]}>
                  {item.label}
                </Text>
              </Pressable>
            ))}
          </View>

          {tab === 'sobre' ? (
            <View style={{ gap: 20 }}>
              <Text style={[styles.body, { color: theme.textSecondary }]}>{chef.bio}</Text>
              <View style={{ gap: 8 }}>
                <Text style={[styles.blockTitle, { color: theme.text }]}>Especialidades</Text>
                <View style={styles.wrap}>
                  {chef.specialties.slice(0, 8).map((specialty) => (
                    <PremiumPill key={specialty} label={specialty} tone="gold" />
                  ))}
                </View>
              </View>
              <View style={{ gap: 8 }}>
                <Text style={[styles.blockTitle, { color: theme.text }]}>Próximas datas</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {chef.availableDates.slice(0, 6).map((date) => (
                    <PremiumPressable key={date} onPress={() => setSelectedDate(date)} label={`Selecionar ${date}`}>
                      <View style={[styles.dateChip, { backgroundColor: selectedDate === date ? theme.primary : theme.surfaceElevated, borderColor: selectedDate === date ? theme.primary : theme.border }]}>
                        <Text style={[styles.dateText, { color: selectedDate === date ? theme.primaryText : theme.text }]}>
                          {new Date(`${date}T12:00:00`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short' })}
                        </Text>
                      </View>
                    </PremiumPressable>
                  ))}
                </ScrollView>
              </View>
              <View style={{ gap: 8 }}>
                <Text style={[styles.blockTitle, { color: theme.text }]}>O que os clientes dizem</Text>
                {chefReviews.slice(0, 2).map((review) => (
                  <View key={review.id} style={[styles.reviewCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                    <View style={styles.reviewHeader}>
                      <Text style={[styles.reviewAuthor, { color: theme.text }]}>{review.authorName}</Text>
                      <Text style={[styles.reviewRating, { color: theme.gold }]}>★ {review.rating.toFixed(1)}</Text>
                    </View>
                    <Text style={[styles.reviewBody, { color: theme.textSecondary }]}>{review.comment}</Text>
                  </View>
                ))}
              </View>
            </View>
          ) : null}

          {tab === 'cardapios' ? (
            <View style={{ gap: 16 }}>
              {chef.menus.slice(0, 3).map((item) => (
                <View key={item.id} style={[styles.menuCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={[styles.menuTitle, { color: theme.text }]}>{item.title}</Text>
                    <Text style={[styles.menuSubtitle, { color: theme.textSecondary }]}>{item.courses.join(' · ')}</Text>
                    <Text style={[styles.menuPrice, { color: theme.primary }]}>
                      R$ {item.pricePerGuest}/pessoa · mínimo {item.minGuests}
                    </Text>
                  </View>
                  <PremiumButton label="Escolher" variant="secondary" onPress={() => router.push({ pathname: '/booking/new', params: { chefId: chef.id, menuId: item.id, date: selectedDate } })} style={{ minHeight: 40 }} />
                </View>
              ))}
              <Text style={[styles.blockTitle, { color: theme.text }]}>Pratos do chef</Text>
              {chefDishes.map((dish) => (
                <PremiumPressable
                  key={dish.id}
                  onPress={() => setSelectedDish(dish)}
                  label={`Ver detalhes de ${dish.name}`}
                  style={[styles.dishRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
                >
                  <CleanImage uri={dish.image} style={styles.dishPhoto} label={dish.name} />
                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={[styles.dishName, { color: theme.text }]}>{dish.name}</Text>
                    <Text style={[styles.dishDesc, { color: theme.textSecondary }]} numberOfLines={2}>{dish.description}</Text>
                    <Text style={[styles.dishPrice, { color: theme.primary }]}>R$ {dish.priceEstimate}</Text>
                  </View>
                  <Ionicons name="chevron-forward" size={17} color={theme.textMuted} />
                </PremiumPressable>
              ))}
            </View>
          ) : null}

          {tab === 'avaliacoes' ? (
            <View style={{ gap: 10 }}>
              {chefReviews.map((review) => (
                <View key={review.id} style={[styles.reviewCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                  <View style={styles.reviewHeader}>
                    <Text style={[styles.reviewAuthor, { color: theme.text }]}>{review.authorName}</Text>
                    <Text style={[styles.reviewRating, { color: theme.gold }]}>★ {review.rating.toFixed(1)}</Text>
                  </View>
                  <Text style={[styles.reviewBody, { color: theme.textSecondary }]}>{review.comment}</Text>
                  <Text style={[styles.reviewMeta, { color: theme.textMuted }]}>{review.eventType} · {review.date}</Text>
                </View>
              ))}
            </View>
          ) : null}

          {tab === 'politicas' ? (
            <View style={{ gap: 12 }}>
              <Policy theme={theme} icon="calendar-outline" title="Cancelamento" body="Cancelamento demonstrativo com antecedência mínima de 48 horas. Regras financeiras preservadas." />
              <Policy theme={theme} icon="shield-checkmark-outline" title="Segurança alimentar" body="Restrições e alergias são confirmadas antes do pagamento simulado. O checklist é obrigatório." />
              <Policy theme={theme} icon="people-outline" title="Convidados" body={`Capacidade demonstrativa de até ${chef.maxGuests} convidados por experiência.`} />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 12), backgroundColor: theme.background }]}>
        <PremiumGlass style={[styles.bottomGlass, { borderColor: theme.border }]}>
          <View style={[styles.bottomPriceWrap, isCompact && { flexBasis: '100%' }]}>
            <Text style={[styles.bottomLabel, { color: theme.textMuted }]}>A partir de</Text>
            <Text style={[styles.bottomPrice, { color: theme.text }]}>R$ {chef.startingPrice}<Text style={styles.bottomUnit}> /pessoa</Text></Text>
          </View>
          <PremiumButton
            label={isCompact ? 'Orçamento' : 'Solicitar orçamento'}
            variant="secondary"
            onPress={openQuote}
            style={[styles.bottomButton, isCompact && { flex: 1 }]}
          />
          <PremiumButton
            label="Contratar chef"
            onPress={hire}
            style={[styles.bottomButton, isCompact && { flex: 1.2 }]}
          />
        </PremiumGlass>
      </View>

      <PremiumSheet visible={Boolean(selectedDish)} onClose={() => setSelectedDish(null)} title={selectedDish?.name}>
        {selectedDish ? (
          <View style={{ gap: 16 }}>
            <CleanImage uri={selectedDish.image} style={styles.dishHero} label={selectedDish.name} />
            <Text style={[styles.body, { color: theme.textSecondary }]}>{selectedDish.description}</Text>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <Text style={[styles.menuPrice, { color: theme.primary }]}>R$ {selectedDish.priceEstimate}</Text>
              <Text style={[styles.reviewMeta, { color: theme.textMuted }]}>Prato demonstrativo</Text>
            </View>
            <PremiumButton
              label="Adicionar à sacola"
              icon="bag-add-outline"
              onPress={() => {
                addDish(selectedDish);
                setSelectedDish(null);
                showToast('Adicionado à sacola', `${selectedDish.name} está na sua sacola demo.`, 'success');
              }}
            />
          </View>
        ) : null}
      </PremiumSheet>

      <PremiumSheet visible={quoteOpen} onClose={() => setQuoteOpen(false)} title="Solicitar orçamento">
        <Text style={[styles.sheetLead, { color: theme.textSecondary }]}>
          Conte o essencial. O chef responde com uma proposta demonstrativa.
        </Text>
        <Text style={[styles.inputLabel, { color: theme.text }]}>Convidados</Text>
        <TextInput
          value={guests}
          onChangeText={setGuests}
          keyboardType="number-pad"
          style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
        />
        <Text style={[styles.inputLabel, { color: theme.text }]}>Observações e restrições</Text>
        <TextInput
          value={notes}
          onChangeText={setNotes}
          multiline
          placeholder="Conte sobre a ocasião, o menu desejado e restrições alimentares."
          placeholderTextColor={theme.textMuted}
          style={[styles.input, styles.textarea, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surfaceElevated }]}
        />
        <View style={styles.wrap}>
          {ALLERGY_OPTIONS.slice(0, 8).map((option) => (
            <Pressable
              key={option}
              onPress={() => setAllergies((prev) => prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option])}
              style={[styles.allergyChip, { backgroundColor: allergies.includes(option) ? theme.primarySoft : theme.surfaceElevated, borderColor: allergies.includes(option) ? theme.primary : theme.border }]}
            >
              <Text style={[styles.allergyText, { color: allergies.includes(option) ? theme.primary : theme.textSecondary }]}>{option}</Text>
            </Pressable>
          ))}
        </View>
        <PremiumButton label="Enviar solicitação" onPress={sendQuote} style={{ marginTop: 14 }} />
      </PremiumSheet>
    </View>
  );
}

function Fact({ icon, label }: { icon: keyof typeof Ionicons.glyphMap; label: string }) {
  const theme = usePremiumTheme();
  return (
    <View style={[styles.fact, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
      <Ionicons name={icon} size={16} color={theme.primary} />
      <Text style={[styles.factText, { color: theme.textSecondary }]} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function Policy({ theme, icon, title, body }: { theme: PremiumTheme; icon: keyof typeof Ionicons.glyphMap; title: string; body: string }) {
  return (
    <View style={[styles.policy, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
      <View style={[styles.policyIcon, { backgroundColor: theme.primarySoft }]}>
        <Ionicons name={icon} size={19} color={theme.primary} />
      </View>
      <View style={{ flex: 1, gap: 3 }}>
        <Text style={[styles.policyTitle, { color: theme.text }]}>{title}</Text>
        <Text style={[styles.policyBody, { color: theme.textSecondary }]}>{body}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { position: 'relative', overflow: 'hidden' },
  heroTop: { position: 'absolute', top: 0, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  heroBottom: { position: 'absolute', left: 20, right: 20, bottom: 22, gap: 5 },
  heroBadges: { flexDirection: 'row', gap: 7, marginBottom: 3 },
  heroBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 5, borderRadius: PremiumRadius.pill, backgroundColor: 'rgba(10,16,12,0.36)' },
  heroBadgeText: { ...PremiumType.caption, color: '#FFFDF8', fontWeight: '700', fontSize: 11 },
  availableDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: '#2F6B4B' },
  heroName: { ...PremiumType.display, color: '#FFFDF8', fontSize: 36, lineHeight: 40 },
  heroSpecialty: { ...PremiumType.bodyStrong, color: 'rgba(255,253,248,0.86)' },
  heroLocation: { ...PremiumType.caption, color: 'rgba(255,253,248,0.72)' },
  content: { paddingHorizontal: 20, paddingTop: 16, gap: 18, width: '100%', alignSelf: 'center' },
  contentDesktop: { maxWidth: 980, paddingHorizontal: 32 },
  factsRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  fact: { flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 11, paddingVertical: 8 },
  factText: { ...PremiumType.caption, fontSize: 11.5 },
  tabs: { flexDirection: 'row', gap: 18, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: 'rgba(17,23,19,0.10)' },
  tab: { paddingVertical: 11, borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabText: { ...PremiumType.subhead, fontWeight: '600' },
  body: { ...PremiumType.body, lineHeight: 23 },
  blockTitle: { ...PremiumType.h3 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  dateChip: { paddingHorizontal: 13, paddingVertical: 9, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth },
  dateText: { ...PremiumType.caption, fontWeight: '600' },
  reviewCard: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 13, gap: 5, ...PremiumShadow.card },
  reviewHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  reviewAuthor: { ...PremiumType.bodyStrong, fontSize: 14 },
  reviewRating: { ...PremiumType.caption, fontWeight: '700' },
  reviewBody: { ...PremiumType.caption, lineHeight: 18 },
  reviewMeta: { ...PremiumType.caption, fontSize: 10.5 },
  menuCard: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 12 },
  menuTitle: { ...PremiumType.h3, fontSize: 16 },
  menuSubtitle: { ...PremiumType.caption },
  menuPrice: { ...PremiumType.subhead, fontWeight: '700' },
  dishRow: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 9, flexDirection: 'row', alignItems: 'center', gap: 11 },
  dishPhoto: { width: 78, height: 78, borderRadius: 14 },
  dishName: { ...PremiumType.bodyStrong, fontSize: 14 },
  dishDesc: { ...PremiumType.caption, lineHeight: 16 },
  dishPrice: { ...PremiumType.caption, fontWeight: '700' },
  policy: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 14, flexDirection: 'row', gap: 11 },
  policyIcon: { width: 38, height: 38, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  policyTitle: { ...PremiumType.bodyStrong, fontSize: 14 },
  policyBody: { ...PremiumType.caption, lineHeight: 17 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 14, paddingTop: 8 },
  bottomGlass: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, borderRadius: PremiumRadius.xl, padding: 8, borderWidth: StyleSheet.hairlineWidth, ...PremiumShadow.floating },
  bottomPriceWrap: { flex: 1, minWidth: 110 },
  bottomButton: { minHeight: 44 },
  bottomLabel: { ...PremiumType.kicker, fontSize: 9 },
  bottomPrice: { ...PremiumType.h3 },
  bottomUnit: { ...PremiumType.caption, fontWeight: '400' },
  dishHero: { width: '100%', height: 210, borderRadius: PremiumRadius.lg },
  sheetLead: { ...PremiumType.body, marginBottom: 14 },
  inputLabel: { ...PremiumType.subhead, fontWeight: '700', marginTop: 10, marginBottom: 6 },
  input: { minHeight: 48, borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, paddingHorizontal: 13, paddingVertical: 10, ...PremiumType.body },
  textarea: { minHeight: 92, textAlignVertical: 'top' },
  allergyChip: { borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.pill, paddingHorizontal: 10, paddingVertical: 7 },
  allergyText: { ...PremiumType.caption },
});

import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  DuBadge,
  DuButton,
  DuCard,
  EmptyState,
  SectionHeader,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii, Shadows } from '@/src/theme/tokens';
import { Dish } from '@/src/types/duchef';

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
    showToast,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === id);
  const [videoModal, setVideoModal] = useState(false);
  const [videoPlaying, setVideoPlaying] = useState(true);
  const [videoProgress, setVideoProgress] = useState(18);
  const [selectedDish, setSelectedDish] = useState<Dish | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(chef?.availableDates[0] ?? '2026-12-05');

  useEffect(() => {
    if (!videoModal || !videoPlaying) return;
    const t = setInterval(() => {
      setVideoProgress((p) => (p >= 100 ? 0 : p + 4));
    }, 500);
    return () => clearInterval(t);
  }, [videoModal, videoPlaying]);

  if (!chef) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="person-outline"
          title="Profissional não encontrado"
          description="Este perfil não está disponível no catálogo atual."
          actionLabel="Voltar ao catálogo"
          onAction={() => router.replace('/(client)/explore')}
        />
      </View>
    );
  }

  const isFav = favoriteChefIds.includes(chef.id);
  const chefDishes = dishes.filter((d) => d.chefId === chef.id);
  const chefReviews = reviews.filter((r) => r.chefId === chef.id && r.visible);

  const handleChat = () => {
    const convId = ensureConversationWithChef(chef.id);
    router.push(`/chat/${convId}`);
  };

  const handleShare = () => {
    showToast('Link copiado (Demo)', `duchef.app/chef/${chef.id} pronto para compartilhar.`, 'info');
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 120 }}>
        {/* Cover Hero */}
        <View style={styles.heroWrap}>
          <SmartImage uri={chef.coverImage} style={styles.heroImg} />
          <LinearGradient
            colors={['rgba(9,30,23,0.4)', 'rgba(9,30,23,0.15)', 'rgba(9,30,23,0.92)']}
            style={[styles.heroGrad, { paddingTop: Math.max(insets.top + 8, 16) }]}
          >
            <View style={styles.heroTopBar}>
              <Pressable onPress={() => router.back()} style={styles.circleBtn}>
                <Ionicons name="arrow-back" size={20} color="#FAF8F4" />
              </Pressable>
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Pressable onPress={handleShare} style={styles.circleBtn} accessibilityLabel="Compartilhar perfil">
                  <Ionicons name="share-outline" size={19} color="#FAF8F4" />
                </Pressable>
                <Pressable
                  onPress={() => toggleFavoriteChef(chef.id)}
                  style={styles.circleBtn}
                  accessibilityLabel="Favoritar chef"
                >
                  <Ionicons
                    name={isFav ? 'heart' : 'heart-outline'}
                    size={19}
                    color={isFav ? '#F16B6B' : '#FAF8F4'}
                  />
                </Pressable>
              </View>
            </View>

            <View style={styles.heroBottom}>
              <SmartImage uri={chef.avatar} style={styles.portrait} />
              <View style={{ flex: 1, gap: 4 }}>
                <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                  {chef.verified ? (
                    <DuBadge label="Profissional Verificado (Demo)" tone="gold" icon="shield-checkmark" />
                  ) : null}
                  {chef.availableToday ? <DuBadge label="Disponível hoje" tone="success" /> : null}
                </View>
                <Text style={styles.heroName}>{chef.name}</Text>
                <Text style={styles.heroRole}>{chef.title}</Text>
                <Text style={styles.heroLoc}>
                  {chef.neighborhood}, {chef.city} · {chef.distanceKm} km · Responde em {chef.responseTime}
                </Text>
              </View>
            </View>
          </LinearGradient>
        </View>

        <View style={styles.contentWrap}>
          {/* Metrics Strip */}
          <DuCard style={styles.metricsRow}>
            <View style={styles.metricBox}>
              <Text style={[styles.metricVal, { color: palette.text }]}>★ {chef.rating.toFixed(2)}</Text>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>{chef.reviewCount} avaliações</Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: palette.border }]} />
            <View style={styles.metricBox}>
              <Text style={[styles.metricVal, { color: palette.text }]}>{chef.yearsExperience} anos</Text>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>Experiência</Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: palette.border }]} />
            <View style={styles.metricBox}>
              <Text style={[styles.metricVal, { color: palette.text }]}>{chef.completedEvents}+</Text>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>Eventos</Text>
            </View>
            <View style={[styles.metricDiv, { backgroundColor: palette.border }]} />
            <View style={styles.metricBox}>
              <Text style={[styles.metricVal, { color: palette.forest }]}>
                {formatBRL(chef.startingPrice)}
              </Text>
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}>Inicial/pessoa</Text>
            </View>
          </DuCard>

          {/* Bio & Credentials */}
          <DuCard style={{ gap: 12 }}>
            <Text style={[styles.secTitle, { color: palette.text }]}>Sobre o profissional</Text>
            <Text style={[styles.bioTxt, { color: palette.textSecondary }]}>{chef.bio}</Text>

            <View style={styles.tagsWrap}>
              {chef.specialties.map((sp) => (
                <DuBadge key={sp} label={sp} tone="muted" />
              ))}
            </View>

            <View style={{ gap: 6, marginTop: 4 }}>
              {chef.credentials.map((cred) => (
                <View key={cred} style={styles.credRow}>
                  <Ionicons name="ribbon-outline" size={16} color={palette.champagneDark} />
                  <Text style={[styles.credTxt, { color: palette.text }]}>{cred}</Text>
                </View>
              ))}
            </View>
          </DuCard>

          {/* Demo Video Presentation Card */}
          <Pressable
            onPress={() => {
              setVideoPlaying(true);
              setVideoModal(true);
            }}
            style={[styles.videoCard, { borderColor: palette.champagne }, Shadows.card]}
          >
            <SmartImage uri={chef.coverImage} style={styles.videoThumb} />
            <View style={styles.videoOverlay}>
              <View style={styles.playCircle}>
                <Ionicons name="play" size={24} color="#0F2E24" />
              </View>
              <View style={{ flex: 1 }}>
                <DuBadge label={`Vídeo de Apresentação · ${chef.videoDuration}`} tone="gold" />
                <Text style={styles.videoTitle}>{chef.videoTitle}</Text>
                <Text style={styles.videoSub}>Toque para assistir à apresentação demonstrativa</Text>
              </View>
            </View>
          </Pressable>

          {/* Dish Portfolio */}
          {chefDishes.length > 0 ? (
            <View>
              <SectionHeader
                title="Portfólio gastronômico"
                subtitle="Toque em qualquer prato para ver detalhes"
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                {chefDishes.map((dish) => (
                  <Pressable
                    key={dish.id}
                    onPress={() => setSelectedDish(dish)}
                    style={[
                      styles.dishCard,
                      { backgroundColor: palette.card, borderColor: palette.border },
                      Shadows.card,
                    ]}
                  >
                    <SmartImage uri={dish.image} style={styles.dishImg} />
                    <View style={styles.dishBody}>
                      <DuBadge label={dish.course} tone="muted" />
                      <Text style={[styles.dishName, { color: palette.text }]} numberOfLines={2}>
                        {dish.name}
                      </Text>
                      <Text style={[styles.dishPrice, { color: palette.champagneDark }]}>
                        ~{formatBRL(dish.priceEstimate)}/porção
                      </Text>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* Available Menus */}
          <View style={{ gap: 12 }}>
            <SectionHeader title="Cardápios disponíveis" subtitle="Personalizáveis para alergias e preferências" />
            {chef.menus.map((menu) => (
              <DuCard key={menu.id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>{menu.title}</Text>
                    <Text style={[styles.menuSub, { color: palette.textSecondary }]}>{menu.subtitle}</Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={[styles.menuPrice, { color: palette.forest }]}>
                      {formatBRL(menu.pricePerGuest)}
                    </Text>
                    <Text style={[styles.metricLbl, { color: palette.textMuted }]}>por pessoa</Text>
                  </View>
                </View>

                <View style={{ gap: 5 }}>
                  {menu.courses.map((course, idx) => (
                    <Text key={course} style={[styles.courseTxt, { color: palette.textSecondary }]}>
                      {idx + 1}. {course}
                    </Text>
                  ))}
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                    Mínimo {menu.minGuests} convidados · {menu.durationHours}h de serviço
                  </Text>
                  <DuButton
                    label="Escolher este menu"
                    size="sm"
                    onPress={() =>
                      router.push({
                        pathname: '/booking/new',
                        params: { chefId: chef.id, menuId: menu.id, date: selectedDate },
                      })
                    }
                  />
                </View>
              </DuCard>
            ))}
          </View>

          {/* Availability Calendar */}
          <DuCard style={{ gap: 12 }}>
            <SectionHeader
              title="Calendário de disponibilidade"
              subtitle="Selecione uma data livre para iniciar sua contratação"
            />
            <View style={styles.datesGrid}>
              {chef.availableDates.map((iso) => {
                const active = selectedDate === iso;
                return (
                  <Pressable
                    key={iso}
                    onPress={() => setSelectedDate(iso)}
                    style={[
                      styles.datePill,
                      {
                        backgroundColor: active ? palette.forest : palette.background,
                        borderColor: active ? palette.champagne : palette.border,
                      },
                    ]}
                  >
                    <Text style={[styles.dateDay, { color: active ? '#C9A66B' : palette.textMuted }]}>
                      Dez
                    </Text>
                    <Text style={[styles.dateNum, { color: active ? '#FAF8F4' : palette.text }]}>
                      {iso.slice(8, 10)}
                    </Text>
                    <Text style={[styles.dateStatus, { color: active ? '#FAF8F4' : palette.success }]}>
                      Livre
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </DuCard>

          {/* Reviews */}
          <View style={{ gap: 10 }}>
            <SectionHeader
              title={`Avaliações (${chefReviews.length})`}
              subtitle="Comentários reais da base demonstrativa"
            />
            {chefReviews.map((rev) => (
              <DuCard key={rev.id} style={{ gap: 8 }}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={[styles.revAuthor, { color: palette.text }]}>{rev.authorName}</Text>
                    <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                      {rev.eventType} · {formatDateBR(rev.date)}
                    </Text>
                  </View>
                  <DuBadge label={`★ ${rev.rating.toFixed(1)}`} tone="gold" />
                </View>
                <Text style={[styles.bioTxt, { color: palette.textSecondary }]}>{rev.comment}</Text>
                <View style={styles.tagsWrap}>
                  {rev.tags.map((t) => (
                    <DuBadge key={t} label={t} tone="muted" />
                  ))}
                </View>
              </DuCard>
            ))}
          </View>
        </View>
      </ScrollView>

      {/* Sticky Action Bar */}
      <View
        style={[
          styles.stickyBar,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom + 10, 14),
          },
          Shadows.elevated,
        ]}
      >
        <View style={styles.stickyInner}>
          <View>
            <Text style={[styles.metricLbl, { color: palette.textMuted }]}>A partir de</Text>
            <Text style={[styles.stickyPrice, { color: palette.text }]}>
              {formatBRL(chef.startingPrice)}
              <Text style={[styles.metricLbl, { color: palette.textMuted }]}> /pessoa</Text>
            </Text>
          </View>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <DuButton label="Conversar" variant="outline" icon="chatbubble-outline" onPress={handleChat} />
            <DuButton
              label="Contratar Chef"
              variant="gold"
              icon="calendar-outline"
              onPress={() =>
                router.push({
                  pathname: '/booking/new',
                  params: { chefId: chef.id, date: selectedDate },
                })
              }
            />
          </View>
        </View>
      </View>

      {/* Simulated Video Modal */}
      <Modal visible={videoModal} transparent animationType="fade" onRequestClose={() => setVideoModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: 'rgba(9,30,23,0.88)' }]}>
          <View style={[styles.videoModalCard, { backgroundColor: '#0F2E24', borderColor: '#C9A66B' }]}>
            <View style={styles.rowBetween}>
              <DuBadge label="Vídeo Demonstrativo" tone="gold" icon="videocam" />
              <Pressable onPress={() => setVideoModal(false)} hitSlop={8}>
                <Ionicons name="close" size={24} color="#FAF8F4" />
              </Pressable>
            </View>
            <View style={styles.videoPlayerFrame}>
              <SmartImage uri={chef.coverImage} style={styles.videoPlayerImg} />
              <View style={styles.videoPlayerOverlay}>
                <Pressable
                  onPress={() => setVideoPlaying((v) => !v)}
                  style={styles.playCircle}
                >
                  <Ionicons name={videoPlaying ? 'pause' : 'play'} size={24} color="#0F2E24" />
                </Pressable>
                <View style={styles.progressBarWrap}>
                  <View style={[styles.progressBarFill, { width: `${videoProgress}%` }]} />
                </View>
              </View>
            </View>
            <Text style={styles.videoTitle}>{chef.videoTitle}</Text>
            <Text style={styles.videoTranscript}>“{chef.videoTranscript}”</Text>
            <DuButton
              label="Contratar este profissional"
              variant="gold"
              fullWidth
              onPress={() => {
                setVideoModal(false);
                router.push({ pathname: '/booking/new', params: { chefId: chef.id } });
              }}
            />
          </View>
        </View>
      </Modal>

      {/* Dish Detail Modal */}
      <Modal visible={!!selectedDish} transparent animationType="fade" onRequestClose={() => setSelectedDish(null)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          {selectedDish ? (
            <View style={[styles.dishModal, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <SmartImage uri={selectedDish.image} style={styles.dishModalImg} />
              <View style={{ padding: 18, gap: 10 }}>
                <View style={styles.rowBetween}>
                  <DuBadge label={selectedDish.course} tone="gold" />
                  <Text style={[styles.metricLbl, { color: palette.textMuted }]}>
                    Preparo ~{selectedDish.prepTimeMin} min
                  </Text>
                </View>
                <Text style={[styles.secTitle, { color: palette.text }]}>{selectedDish.name}</Text>
                <Text style={[styles.bioTxt, { color: palette.textSecondary }]}>
                  {selectedDish.description}
                </Text>
                <View style={styles.tagsWrap}>
                  {selectedDish.dietaryTags.map((t) => (
                    <DuBadge key={t} label={t} tone="muted" />
                  ))}
                </View>
                <DuButton label="Fechar" variant="outline" onPress={() => setSelectedDish(null)} fullWidth />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  heroWrap: { height: 320, position: 'relative', backgroundColor: '#091E17' },
  heroImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  heroGrad: { flex: 1, justifyContent: 'space-between', paddingHorizontal: 16, paddingBottom: 20 },
  heroTopBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', maxWidth: 920, width: '100%', alignSelf: 'center' },
  circleBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(9,30,23,0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: { flexDirection: 'row', alignItems: 'flex-end', gap: 14, maxWidth: 920, width: '100%', alignSelf: 'center' },
  portrait: { width: 76, height: 76, borderRadius: 38, borderWidth: 2.5, borderColor: '#C9A66B' },
  heroName: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 24 },
  heroRole: { color: '#E8D5B0', fontFamily: Fonts.sansMedium, fontSize: 13.5 },
  heroLoc: { color: 'rgba(250,248,244,0.75)', fontFamily: Fonts.sans, fontSize: 12 },
  contentWrap: { width: '100%', maxWidth: 920, alignSelf: 'center', padding: 16, gap: 18 },
  metricsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 14 },
  metricBox: { flex: 1, alignItems: 'center' },
  metricVal: { fontFamily: Fonts.displayBold, fontSize: 16 },
  metricLbl: { fontFamily: Fonts.sans, fontSize: 11.5, marginTop: 2 },
  metricDiv: { width: 1, height: 28 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 19 },
  bioTxt: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 21 },
  tagsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  credRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  credTxt: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  videoCard: { height: 150, borderRadius: Radii.xl, overflow: 'hidden', borderWidth: 1, position: 'relative' },
  videoThumb: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  videoOverlay: {
    flex: 1,
    backgroundColor: 'rgba(9,30,23,0.72)',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    padding: 18,
  },
  playCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: '#C9A66B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTitle: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 17, marginTop: 4 },
  videoSub: { color: 'rgba(250,248,244,0.75)', fontFamily: Fonts.sans, fontSize: 12, marginTop: 2 },
  dishCard: { width: 200, borderRadius: Radii.lg, borderWidth: 1, overflow: 'hidden' },
  dishImg: { width: '100%', height: 120 },
  dishBody: { padding: 11, gap: 5 },
  dishName: { fontFamily: Fonts.sansBold, fontSize: 13.5, lineHeight: 18 },
  dishPrice: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  menuTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  menuSub: { fontFamily: Fonts.sans, fontSize: 12.5, marginTop: 2 },
  menuPrice: { fontFamily: Fonts.displayBold, fontSize: 20 },
  courseTxt: { fontFamily: Fonts.sans, fontSize: 13.5, lineHeight: 20 },
  datesGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  datePill: { width: 64, paddingVertical: 10, borderRadius: Radii.md, borderWidth: 1, alignItems: 'center', gap: 2 },
  dateDay: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  dateNum: { fontFamily: Fonts.displayBold, fontSize: 18 },
  dateStatus: { fontFamily: Fonts.sansSemiBold, fontSize: 10 },
  revAuthor: { fontFamily: Fonts.sansBold, fontSize: 14 },
  stickyBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 12,
    alignItems: 'center',
  },
  stickyInner: { width: '100%', maxWidth: 920, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  stickyPrice: { fontFamily: Fonts.displayBold, fontSize: 20 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  videoModalCard: { width: '100%', maxWidth: 500, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
  videoPlayerFrame: { height: 210, borderRadius: Radii.lg, overflow: 'hidden', position: 'relative' },
  videoPlayerImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  videoPlayerOverlay: { flex: 1, backgroundColor: 'rgba(9,30,23,0.45)', alignItems: 'center', justifyContent: 'center', padding: 16 },
  progressBarWrap: { position: 'absolute', bottom: 14, left: 16, right: 16, height: 5, backgroundColor: 'rgba(255,255,255,0.28)', borderRadius: 4, overflow: 'hidden' },
  progressBarFill: { height: '100%', backgroundColor: '#C9A66B' },
  videoTranscript: { color: 'rgba(250,248,244,0.85)', fontFamily: Fonts.sans, fontSize: 13.5, lineHeight: 20, fontStyle: 'italic' },
  dishModal: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, overflow: 'hidden' },
  dishModalImg: { width: '100%', height: 210 },
});

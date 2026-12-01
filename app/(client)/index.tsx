import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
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
import { ChefCard } from '@/src/components/ui/ChefCard';
import {
  DuBadge,
  DuButton,
  SectionHeader,
  SkeletonChefCard,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii, Shadows } from '@/src/theme/tokens';

export default function ClientHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    themeMode,
    toggleTheme,
    userProfile,
    updateUserProfile,
    chefs,
    categories,
    experiences,
    notifications,
    bookings,
    showToast,
  } = useDuChef();

  const [search, setSearch] = useState('');
  const [locationModal, setLocationModal] = useState(false);
  const [refreshingSkeleton, setRefreshingSkeleton] = useState(false);

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const activeCategories = useMemo(() => categories.filter((c) => c.active), [categories]);

  const nearbyChefs = useMemo(
    () => [...approvedChefs].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 6),
    [approvedChefs]
  );

  const topRatedChefs = useMemo(
    () => [...approvedChefs].sort((a, b) => b.rating - a.rating).slice(0, 6),
    [approvedChefs]
  );

  const availableChefs = useMemo(
    () => approvedChefs.filter((c) => c.availableToday).slice(0, 6),
    [approvedChefs]
  );

  const recommendedChefs = useMemo(() => {
    const prefs = userProfile.preferences;
    const matched = approvedChefs.filter((c) =>
      c.categories.some((cat) => prefs.includes(cat))
    );
    return (matched.length > 0 ? matched : approvedChefs).slice(0, 5);
  }, [approvedChefs, userProfile.preferences]);

  const activeBooking = useMemo(
    () =>
      bookings.find(
        (b) =>
          b.clientName === userProfile.name &&
          b.status !== 'concluido' &&
          b.status !== 'cancelado'
      ),
    [bookings, userProfile.name]
  );

  const unreadNotifs = notifications.filter(
    (n) => !n.read && (n.audience === 'client' || n.audience === 'all')
  ).length;

  const firstName = userProfile.name.split(' ')[0];

  const handleSmartSearch = () => {
    router.push({
      pathname: '/(client)/explore',
      params: search.trim() ? { q: search.trim() } : {},
    });
  };

  const simulateRefresh = () => {
    setRefreshingSkeleton(true);
    setTimeout(() => {
      setRefreshingSkeleton(false);
      showToast('Vitrine atualizada', `Mostrando chefs próximos a ${userProfile.neighborhood}.`, 'info');
    }, 650);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 10, 18), paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Header: Greeting, Location & Quick Controls */}
          <View style={styles.headerRow}>
            <View style={{ flex: 1 }}>
              <Pressable
                onPress={() => setLocationModal(true)}
                style={styles.locationPill}
                accessibilityLabel="Alterar localização demonstrativa"
              >
                <Ionicons name="location" size={14} color={palette.champagne} />
                <Text style={[styles.locationText, { color: palette.textSecondary }]} numberOfLines={1}>
                  {userProfile.neighborhood}, {userProfile.city}
                </Text>
                <Ionicons name="chevron-down" size={14} color={palette.textMuted} />
              </Pressable>
              <Text style={[styles.greeting, { color: palette.text }]}>
                Olá, {firstName}
              </Text>
            </View>

            <View style={styles.headerIcons}>
              <Pressable
                onPress={simulateRefresh}
                accessibilityLabel="Atualizar vitrine"
                style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <Ionicons name="refresh-outline" size={18} color={palette.text} />
              </Pressable>
              <Pressable
                onPress={toggleTheme}
                accessibilityLabel="Alternar modo claro e escuro"
                style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <Ionicons
                  name={themeMode === 'dark' ? 'sunny-outline' : 'moon-outline'}
                  size={18}
                  color={palette.text}
                />
              </Pressable>
              <Pressable
                onPress={() => router.push('/(client)/profile')}
                accessibilityLabel="Notificações e perfil"
                style={[styles.iconBtn, { backgroundColor: palette.surface, borderColor: palette.border }]}
              >
                <Ionicons name="notifications-outline" size={18} color={palette.text} />
                {unreadNotifs > 0 ? <View style={styles.notifDot} /> : null}
              </Pressable>
              <Pressable
                onPress={() => router.push('/')}
                accessibilityLabel="Trocar modo de demonstração"
                style={[styles.modeChip, { backgroundColor: palette.forest }]}
              >
                <Ionicons name="swap-horizontal" size={14} color="#C9A66B" />
                <Text style={styles.modeChipText}>Demo</Text>
              </Pressable>
            </View>
          </View>

          {/* Smart Search Bar */}
          <View
            style={[
              styles.searchBar,
              { backgroundColor: palette.surface, borderColor: palette.border },
              Shadows.card,
            ]}
          >
            <Ionicons name="search-outline" size={19} color={palette.champagneDark} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              onSubmitEditing={handleSmartSearch}
              returnKeyType="search"
              placeholder="Buscar chef, italiana, churrasco, jantar romântico..."
              placeholderTextColor={palette.textMuted}
              style={[styles.searchInput, { color: palette.text }]}
            />
            <Pressable
              onPress={handleSmartSearch}
              style={[styles.searchBtn, { backgroundColor: palette.forest }]}
            >
              <Ionicons name="options-outline" size={16} color="#FAF8F4" />
            </Pressable>
          </View>

          {/* Active Booking Shortcut */}
          {activeBooking ? (
            <Pressable
              onPress={() => router.push(`/booking/${activeBooking.id}`)}
              style={[
                styles.activeBookingBanner,
                { backgroundColor: palette.forest, borderColor: palette.champagne },
              ]}
            >
              <View style={styles.activeIcon}>
                <Ionicons name="time-outline" size={18} color="#0F2E24" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.activeLabel}>RESERVA ATIVA · {activeBooking.code}</Text>
                <Text style={styles.activeTitle} numberOfLines={1}>
                  {activeBooking.menuTitle} · {activeBooking.guests} convidados
                </Text>
              </View>
              <Text style={styles.activeCta}>Acompanhar →</Text>
            </Pressable>
          ) : null}

          {/* Editorial Experience Banners Carousel */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.horizontalPad}
          >
            {experiences.slice(0, 4).map((exp) => (
              <Pressable
                key={exp.id}
                onPress={() => router.push(`/experience/${exp.id}`)}
                style={[styles.heroBanner, Shadows.elevated]}
              >
                <SmartImage uri={exp.image} style={styles.heroBannerImg} />
                <LinearGradient
                  colors={['rgba(9,30,23,0.12)', 'rgba(9,30,23,0.78)', '#091E17']}
                  style={styles.heroBannerGrad}
                >
                  <DuBadge label={exp.badge} tone="gold" icon="sparkles" />
                  <View style={{ gap: 4 }}>
                    <Text style={styles.heroBannerTitle} numberOfLines={2}>
                      {exp.title}
                    </Text>
                    <Text style={styles.heroBannerSub} numberOfLines={2}>
                      {exp.subtitle}
                    </Text>
                    <View style={styles.heroBannerFooter}>
                      <Text style={styles.heroBannerPrice}>
                        {formatBRL(exp.pricePerGuest)}/pessoa · {exp.duration}
                      </Text>
                      <Text style={styles.heroBannerLink}>Explorar →</Text>
                    </View>
                  </View>
                </LinearGradient>
              </Pressable>
            ))}
          </ScrollView>

          {/* DuChef AI Concierge Banner */}
          <Pressable
            onPress={() => router.push('/(client)/ai')}
            style={[
              styles.aiCard,
              {
                backgroundColor: palette.mode === 'dark' ? '#172520' : '#0F2E24',
                borderColor: palette.champagne,
              },
              Shadows.card,
            ]}
          >
            <View style={styles.aiIconBox}>
              <Ionicons name="sparkles" size={22} color="#0F2E24" />
            </View>
            <View style={{ flex: 1, gap: 3 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Text style={styles.aiTitle}>DuChef AI</Text>
                <DuBadge label="Demo" tone="gold" />
              </View>
              <Text style={styles.aiSub} numberOfLines={2}>
                “Quero um chef italiano para 6 pessoas no sábado com R$ 800” — peça ao concierge.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color="#C9A66B" />
          </Pressable>

          {/* 13 Gastronomic Categories */}
          <View>
            <SectionHeader
              title="Categorias gastronômicas"
              subtitle="13 especialidades curadas para cada ocasião"
              actionLabel="Ver todas"
              onAction={() => router.push('/(client)/explore')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalPad}
            >
              {activeCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    router.push({ pathname: '/(client)/explore', params: { category: cat.id } })
                  }
                  style={[
                    styles.catCard,
                    { backgroundColor: palette.card, borderColor: palette.border },
                    Shadows.card,
                  ]}
                >
                  <SmartImage uri={cat.image} style={styles.catImg} />
                  <View style={styles.catBody}>
                    <View style={[styles.catIconMini, { backgroundColor: palette.champagneLight }]}>
                      <Ionicons
                        name={cat.icon as keyof typeof Ionicons.glyphMap}
                        size={13}
                        color={palette.forest}
                      />
                    </View>
                    <Text style={[styles.catName, { color: palette.text }]} numberOfLines={2}>
                      {cat.name}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {refreshingSkeleton ? (
            <View style={{ gap: 14 }}>
              <SkeletonChefCard />
              <SkeletonChefCard />
            </View>
          ) : (
            <>
              {/* Nearby Chefs */}
              <View>
                <SectionHeader
                  title="Chefs próximos a você"
                  subtitle={`Atendendo ${userProfile.neighborhood} e região`}
                  actionLabel="Mapa"
                  onAction={() =>
                    router.push({ pathname: '/(client)/explore', params: { view: 'map' } })
                  }
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalPad}
                >
                  {nearbyChefs.map((chef) => (
                    <ChefCard
                      key={chef.id}
                      chef={chef}
                      compact
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  ))}
                </ScrollView>
              </View>

              {/* Top Rated Chefs */}
              <View>
                <SectionHeader
                  title="Mais bem avaliados"
                  subtitle="Excelência comprovada pelos anfitriões DuChef"
                  actionLabel="Explorar"
                  onAction={() => router.push('/(client)/explore')}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalPad}
                >
                  {topRatedChefs.map((chef) => (
                    <ChefCard
                      key={chef.id}
                      chef={chef}
                      compact
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  ))}
                </ScrollView>
              </View>

              {/* Available Today */}
              <View>
                <SectionHeader
                  title="Disponíveis hoje"
                  subtitle="Resposta rápida para reservas de última hora"
                  actionLabel="Filtrar"
                  onAction={() =>
                    router.push({ pathname: '/(client)/explore', params: { available: 'true' } })
                  }
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalPad}
                >
                  {availableChefs.map((chef) => (
                    <ChefCard
                      key={chef.id}
                      chef={chef}
                      compact
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  ))}
                </ScrollView>
              </View>

              {/* Personalized Recommendations */}
              <View>
                <SectionHeader
                  title="Recomendados para o seu paladar"
                  subtitle="Baseado nas suas preferências gastronômicas"
                />
                <View style={{ gap: 14 }}>
                  {recommendedChefs.slice(0, 3).map((chef) => (
                    <ChefCard
                      key={chef.id}
                      chef={chef}
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  ))}
                </View>
              </View>

              {/* Exclusive Experiences */}
              <View>
                <SectionHeader
                  title="Experiências exclusivas"
                  subtitle={`${experiences.length} roteiros gastronômicos prontos para reservar`}
                />
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.horizontalPad}
                >
                  {experiences.slice(4, 12).map((exp) => (
                    <Pressable
                      key={exp.id}
                      onPress={() => router.push(`/experience/${exp.id}`)}
                      style={[
                        styles.expMiniCard,
                        { backgroundColor: palette.card, borderColor: palette.border },
                        Shadows.card,
                      ]}
                    >
                      <SmartImage uri={exp.image} style={styles.expMiniImg} />
                      <View style={styles.expMiniBody}>
                        <DuBadge label={exp.badge} tone="gold" />
                        <Text style={[styles.expMiniTitle, { color: palette.text }]} numberOfLines={2}>
                          {exp.title}
                        </Text>
                        <Text style={[styles.expMiniMeta, { color: palette.textMuted }]}>
                          {exp.duration} · {exp.minGuests}-{exp.maxGuests} convidados
                        </Text>
                        <Text style={[styles.expMiniPrice, { color: palette.forest }]}>
                          {formatBRL(exp.pricePerGuest)}/pessoa
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      {/* Location Selector Modal */}
      <Modal
        visible={locationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLocationModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View
            style={[
              styles.modalSheet,
              { backgroundColor: palette.surface, borderColor: palette.border },
            ]}
          >
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                Localização demonstrativa
              </Text>
              <Pressable onPress={() => setLocationModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <View style={{ gap: 8 }}>
              {DEMO_LOCATIONS.map((loc) => {
                const selected = loc.neighborhood === userProfile.neighborhood;
                return (
                  <Pressable
                    key={loc.neighborhood}
                    onPress={() => {
                      updateUserProfile({
                        city: loc.city,
                        neighborhood: loc.neighborhood,
                        address: loc.address,
                      });
                      setLocationModal(false);
                      showToast('Localização atualizada', `${loc.neighborhood}, ${loc.city}`, 'info');
                    }}
                    style={[
                      styles.locOption,
                      {
                        backgroundColor: selected ? palette.champagneLight : palette.background,
                        borderColor: selected ? palette.champagne : palette.border,
                      },
                    ]}
                  >
                    <Ionicons name="location" size={18} color={palette.forest} />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.locOptTitle, { color: palette.text }]}>
                        {loc.neighborhood} · {loc.city}
                      </Text>
                      <Text style={[styles.locOptSub, { color: palette.textMuted }]} numberOfLines={1}>
                        {loc.address}
                      </Text>
                    </View>
                    {selected ? <Ionicons name="checkmark-circle" size={20} color={palette.forest} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <DuButton label="Fechar" variant="outline" onPress={() => setLocationModal(false)} />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 960, gap: 22 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontFamily: Fonts.sansMedium,
    fontSize: 12.5,
  },
  greeting: {
    fontFamily: Fonts.displayBold,
    fontSize: 26,
    marginTop: 2,
  },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#C9A66B',
  },
  modeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 9,
    borderRadius: Radii.pill,
  },
  modeChipText: {
    color: '#FAF8F4',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
    paddingVertical: 6,
  },
  searchBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeBookingBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  activeIcon: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#C9A66B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeLabel: {
    color: '#C9A66B',
    fontFamily: Fonts.sansBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  activeTitle: {
    color: '#FAF8F4',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 13.5,
  },
  activeCta: {
    color: '#C9A66B',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
  },
  horizontalPad: {
    gap: 14,
    paddingRight: 16,
    paddingVertical: 2,
  },
  heroBanner: {
    width: 310,
    height: 210,
    borderRadius: Radii.xl,
    overflow: 'hidden',
    backgroundColor: '#091E17',
  },
  heroBannerImg: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    width: '100%',
    height: '100%',
  },
  heroBannerGrad: {
    flex: 1,
    padding: 18,
    justifyContent: 'space-between',
  },
  heroBannerTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
    lineHeight: 25,
    color: '#FAF8F4',
  },
  heroBannerSub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    color: 'rgba(250,248,244,0.82)',
  },
  heroBannerFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  heroBannerPrice: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    color: '#C9A66B',
  },
  heroBannerLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    color: '#FAF8F4',
  },
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 15,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  aiIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#C9A66B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiTitle: {
    color: '#FAF8F4',
    fontFamily: Fonts.displayBold,
    fontSize: 17,
  },
  aiSub: {
    color: 'rgba(250,248,244,0.8)',
    fontFamily: Fonts.sans,
    fontSize: 12.5,
    lineHeight: 17,
  },
  catCard: {
    width: 132,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  catImg: {
    width: '100%',
    height: 78,
  },
  catBody: {
    padding: 10,
    gap: 6,
  },
  catIconMini: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catName: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  expMiniCard: {
    width: 235,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  expMiniImg: {
    width: '100%',
    height: 122,
  },
  expMiniBody: {
    padding: 12,
    gap: 6,
  },
  expMiniTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 15.5,
    lineHeight: 20,
  },
  expMiniMeta: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
  expMiniPrice: {
    fontFamily: Fonts.sansBold,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalSheet: {
    width: '100%',
    maxWidth: 440,
    borderRadius: Radii.xl,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 20,
  },
  locOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  locOptTitle: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 14,
  },
  locOptSub: {
    fontFamily: Fonts.sans,
    fontSize: 12,
  },
});

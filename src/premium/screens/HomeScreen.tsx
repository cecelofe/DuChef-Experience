import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { CleanImage } from '@/src/components/ui/CleanPrimitives';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { FOOD_PHOTOS } from '@/src/data/photos';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { useCart } from '@/src/store/CartContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import {
  PremiumActiveOrder,
  PremiumCategoryRail,
  PremiumChefCard,
  PremiumExperienceCard,
  PremiumHeader,
  PremiumPressable,
  PremiumScreen,
  PremiumSearch,
  PremiumSectionHeader,
  PremiumSheet,
  usePremiumLayout,
  usePremiumTheme,
} from '../components';
import { PremiumRadius, PremiumShadow, PremiumType } from '../tokens';

const CATEGORY_ORDER = [
  'chef-em-casa',
  'churrasqueiro',
  'refeicoes-da-semana',
  'festas-e-eventos',
  'jantar-romantico',
  'confeitaria',
  'alimentacao-saudavel',
  'outros-servicos',
];

const CATEGORY_LABELS: Record<string, string> = {
  'chef-em-casa': 'Chefs',
  churrasqueiro: 'Churrasco',
  'refeicoes-da-semana': 'Refeições',
  marmitas: 'Marmitas',
  'festas-e-eventos': 'Eventos',
  confeitaria: 'Confeitaria',
  buffet: 'Buffet',
  'experiencias-culinarias': 'Experiências',
  'jantar-romantico': 'Romântico',
  'aulas-de-cozinha': 'Aulas',
  'alimentacao-saudavel': 'Saudável',
  'outros-servicos': 'Outros',
};

export function PremiumHomeScreen() {
  const router = useRouter();
  const theme = usePremiumTheme();
  const { isDesktop, isTablet } = usePremiumLayout();
  const {
    userProfile,
    updateUserProfile,
    chefs,
    categories,
    experiences,
    bookings,
    notifications,
    markAllNotificationsRead,
    showToast,
  } = useDuChef();
  const { itemCount } = useCart();
  const { campaigns } = useDemoData();
  const [search, setSearch] = useState('');
  const [locationOpen, setLocationOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  const approvedChefs = useMemo(() => chefs.filter((chef) => chef.approvalStatus === 'approved'), [chefs]);
  const primaryCategories = useMemo(
    () =>
      CATEGORY_ORDER
        .map((id) => categories.find((category) => category.id === id && category.active))
        .filter((category): category is (typeof categories)[number] => Boolean(category))
        .map((category) => ({
          ...category,
          shortName:
            CATEGORY_LABELS[category.id] ?? category.shortName.split(' ')[0],
        })),
    [categories]
  );
  const nearbyChefs = useMemo(() => {
    const city = userProfile.city.toLowerCase();
    return [...approvedChefs]
      .sort((a, b) => {
        const cityOrder = Number(a.city.toLowerCase() !== city) - Number(b.city.toLowerCase() !== city);
        return cityOrder || a.distanceKm - b.distanceKm || b.rating - a.rating;
      })
      .slice(0, isDesktop ? 6 : isTablet ? 4 : 6);
  }, [approvedChefs, userProfile.city, isDesktop, isTablet]);

  const userBookings = useMemo(
    () => bookings.filter((booking) => booking.clientName.trim() === userProfile.name.trim()),
    [bookings, userProfile.name]
  );
  const activeBooking = useMemo(
    () =>
      userBookings.find(
        (booking) => !['concluido', 'cancelado', 'entregue'].includes(booking.status)
      ),
    [userBookings]
  );
  const clientNotifications = useMemo(
    () => notifications.filter((item) => item.audience === 'client' || item.audience === 'all'),
    [notifications]
  );
  const unread = clientNotifications.filter((item) => !item.read).length;
  const campaign = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return campaigns
      .filter(
        (item) =>
          item.status === 'ativa' &&
          item.startDate <= today &&
          item.endDate >= today &&
          (item.segmentCity === 'Todas' ||
            item.segmentCity.toLowerCase() === userProfile.city.toLowerCase())
      )
      .sort((a, b) => a.priority - b.priority)[0];
  }, [campaigns, userProfile.city]);

  const submitSearch = () => {
    router.push({ pathname: '/client/explore', params: search.trim() ? { q: search.trim() } : {} });
  };

  const openNotifications = () => {
    setNotificationsOpen(true);
    markAllNotificationsRead();
  };

  const heroTitle = campaign?.title ?? 'Seu próximo jantar começa aqui';
  const heroSubtitle =
    campaign?.subtitle ?? 'Menus autorais, ingredientes frescos e uma noite sem complicação.';

  return (
    <>
      <PremiumScreen contentContainerStyle={{ gap: 16 }}>
        <PremiumHeader
          location={`${userProfile.neighborhood}, ${userProfile.city}`}
          onLocation={() => setLocationOpen(true)}
          onNotifications={openNotifications}
          onCart={() => router.push('/cart')}
          cartCount={itemCount}
          notificationCount={unread}
        />

        <Text maxFontSizeMultiplier={1.4} style={[styles.attendance, { color: theme.textMuted }]}>
          Atendendo {userProfile.neighborhood} e arredores
        </Text>

        <View style={{ gap: 7 }}>
          <Text style={[styles.greeting, { color: theme.gold }]}>
            OLÁ, {userProfile.name.split(' ')[0].toUpperCase()}
          </Text>
          <Text maxFontSizeMultiplier={1.3} style={[styles.title, { color: theme.text }]}>O que você gostaria de contratar?</Text>
        </View>

        <PremiumSearch value={search} onChangeText={setSearch} onSubmit={submitSearch} />

        <View style={{ gap: 12 }}>
          <PremiumSectionHeader
            title="Explore por ocasião"
            actionLabel="Ver tudo"
            onAction={() => router.push('/client/explore')}
          />
          <PremiumCategoryRail
            categories={primaryCategories}
            onAll={() => router.push('/client/explore')}
            onSelect={(category) =>
              router.push({ pathname: '/client/explore', params: { category: category.id } })
            }
          />
        </View>

        {activeBooking ? (
          <PremiumActiveOrder
            code={activeBooking.code}
            status={BOOKING_STATUS_META[activeBooking.status]?.label ?? activeBooking.status}
            title={activeBooking.menuTitle || activeBooking.serviceType}
            onPress={() => router.push(`/booking/${activeBooking.id}`)}
          />
        ) : null}

        <View style={{ gap: 13 }}>
          <PremiumSectionHeader
            title="Chefs perto de você"
            subtitle="Disponíveis para transformar a sua próxima ocasião"
            actionLabel="Ver todos"
            onAction={() => router.push('/client/explore')}
          />
          {isDesktop || isTablet ? (
            <View style={[styles.chefGrid, isDesktop ? styles.chefGridDesktop : styles.chefGridTablet]}>
              {nearbyChefs.slice(0, isDesktop ? 6 : 4).map((chef) => (
                <View key={chef.id} style={{ width: isDesktop ? '32%' : '48.5%' }}>
                  <PremiumChefCard
                    chef={chef}
                    variant="grid"
                    onPress={() => router.push(`/chef/${chef.id}`)}
                  />
                </View>
              ))}
            </View>
          ) : (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chefRail}
            >
              {nearbyChefs.map((chef) => (
                <PremiumChefCard
                  key={chef.id}
                  chef={chef}
                  onPress={() => router.push(`/chef/${chef.id}`)}
                />
              ))}
            </ScrollView>
          )}
        </View>

        <PremiumPressable
          onPress={() => router.push((campaign?.route ?? '/client/explore') as never)}
          label="Ver destaque"
          style={styles.heroCard}
        >
          <CleanImage uri={campaign?.imageUrl ?? FOOD_PHOTOS.kitchenCooking} style={styles.heroImage} label={heroTitle} />
          <LinearGradient
            colors={['rgba(7,14,9,0.10)', 'rgba(7,14,9,0.55)', 'rgba(7,14,9,0.88)']}
            style={StyleSheet.absoluteFill}
          />
          <View style={styles.heroTop}>
            <View style={styles.heroBadge}>
              <Ionicons name="sparkles" size={12} color="#F5D6A9" />
              <Text style={styles.heroBadgeText}>DESTAQUE DUCHEF</Text>
            </View>
          </View>
          <View style={styles.heroCopy}>
            <Text style={styles.heroTitle} numberOfLines={2}>{heroTitle}</Text>
            <Text style={styles.heroSubtitle} numberOfLines={2}>{heroSubtitle}</Text>
            <View style={styles.heroCta}>
              <Text style={styles.heroCtaText}>{campaign?.ctaLabel ?? 'Encontrar um chef'}</Text>
              <Ionicons name="arrow-forward" size={14} color="#FFFDF8" />
            </View>
          </View>
        </PremiumPressable>

        <View style={{ gap: 13 }}>
          <PremiumSectionHeader
            title="Experiências para lembrar"
            subtitle="Jantares, aulas e celebrações com curadoria DuChef"
            actionLabel="Explorar"
            onAction={() => router.push('/client/explore')}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.experienceRail}
          >
            {experiences.slice(0, 6).map((experience) => (
              <PremiumExperienceCard
                key={experience.id}
                title={experience.title}
                subtitle={experience.locationLabel}
                image={experience.image}
                price={experience.pricePerGuest}
                onPress={() => router.push(`/experience/${experience.id}`)}
              />
            ))}
          </ScrollView>
        </View>

        <PremiumPressable
          onPress={() => router.push('/demo-center')}
          label="Abrir Central de Demonstração"
          style={[styles.demoLink, { borderColor: theme.border }]}
        >
          <Ionicons name="flask-outline" size={17} color={theme.textMuted} />
          <Text style={[styles.demoLinkText, { color: theme.textSecondary }]}>
            Explorar cenários demonstrativos
          </Text>
          <Ionicons name="chevron-forward" size={14} color={theme.textMuted} />
        </PremiumPressable>
      </PremiumScreen>

      <PremiumSheet visible={locationOpen} onClose={() => setLocationOpen(false)} title="Onde você está?">
        <Text style={[styles.sheetLead, { color: theme.textSecondary }]}>
          Selecione um endereço demonstrativo para personalizar sua experiência.
        </Text>
        <View style={{ gap: 8, marginTop: 12 }}>
          {DEMO_LOCATIONS.map((location) => {
            const selected =
              location.city === userProfile.city &&
              location.neighborhood === userProfile.neighborhood;
            return (
              <PremiumPressable
                key={`${location.city}-${location.neighborhood}`}
                onPress={() => {
                  updateUserProfile({
                    city: location.city,
                    neighborhood: location.neighborhood,
                    address: location.address,
                  });
                  setLocationOpen(false);
                  showToast('Localização atualizada', `${location.neighborhood}, ${location.city}`, 'info');
                }}
                label={`Selecionar ${location.neighborhood}`}
              >
                <View
                  style={[
                    styles.locationRow,
                    {
                      backgroundColor: selected ? theme.primarySoft : theme.surfaceElevated,
                      borderColor: selected ? theme.primary : theme.border,
                    },
                  ]}
                >
                  <Ionicons name="location-outline" size={19} color={selected ? theme.primary : theme.textMuted} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.locationTitle, { color: theme.text }]}>
                      {location.neighborhood}, {location.city}
                    </Text>
                    <Text style={[styles.locationSub, { color: theme.textMuted }]} numberOfLines={1}>
                      {location.address}
                    </Text>
                  </View>
                  {selected ? <Ionicons name="checkmark-circle" size={20} color={theme.primary} /> : null}
                </View>
              </PremiumPressable>
            );
          })}
        </View>
      </PremiumSheet>

      <PremiumSheet visible={notificationsOpen} onClose={() => setNotificationsOpen(false)} title="Notificações">
        {clientNotifications.length === 0 ? (
          <Text style={[styles.sheetLead, { color: theme.textMuted }]}>Nenhuma notificação.</Text>
        ) : (
          <View style={{ gap: 10, marginTop: 8 }}>
            {clientNotifications.map((notification) => (
              <PremiumPressable
                key={notification.id}
                onPress={() => {
                  setNotificationsOpen(false);
                  if (notification.route) router.push(notification.route as never);
                }}
                label={notification.title}
              >
                <View style={[styles.notificationRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                  <View style={[styles.notificationDot, { backgroundColor: notification.read ? theme.border : theme.primary }]} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text style={[styles.notificationTitle, { color: theme.text }]}>{notification.title}</Text>
                    <Text style={[styles.notificationBody, { color: theme.textSecondary }]}>{notification.body}</Text>
                    <Text style={[styles.notificationTime, { color: theme.textMuted }]}>{notification.time}</Text>
                  </View>
                </View>
              </PremiumPressable>
            ))}
          </View>
        )}
      </PremiumSheet>
    </>
  );
}

const styles = StyleSheet.create({
  greeting: { ...PremiumType.kicker, fontSize: 10 },
  attendance: { ...PremiumType.caption, fontSize: 10.5, marginTop: 0 },
  title: { ...PremiumType.h1, fontSize: 27, lineHeight: 32 },
  heroCard: {
    height: 158,
    borderRadius: PremiumRadius.xl,
    overflow: 'hidden',
    backgroundColor: '#D9D3C7',
    ...PremiumShadow.floating,
  },
  heroImage: { width: '100%', height: '100%' },
  heroTop: { position: 'absolute', top: 14, left: 14 },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: PremiumRadius.pill,
    backgroundColor: 'rgba(8,15,11,0.34)',
  },
  heroBadgeText: { ...PremiumType.kicker, color: '#F5D6A9', fontSize: 9 },
  heroCopy: { position: 'absolute', left: 18, right: 18, bottom: 16, gap: 4 },
  heroTitle: { ...PremiumType.h2, color: '#FFFDF8', fontSize: 21 },
  heroSubtitle: { ...PremiumType.caption, color: 'rgba(255,253,248,0.80)', maxWidth: 620, fontSize: 11.5 },
  heroCta: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 5 },
  heroCtaText: { ...PremiumType.subhead, color: '#FFFDF8', fontWeight: '700' },
  chefGrid: { gap: 14 },
  chefGridDesktop: { flexDirection: 'row', flexWrap: 'wrap' },
  chefGridTablet: { flexDirection: 'row', flexWrap: 'wrap' },
  chefRail: { gap: 14, paddingRight: 20 },
  experienceRail: { gap: 14, paddingRight: 20 },
  demoLink: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: PremiumRadius.pill,
    paddingHorizontal: 13,
    paddingVertical: 8,
  },
  demoLinkText: { ...PremiumType.caption },
  sheetLead: { ...PremiumType.body, marginBottom: 4 },
  locationRow: {
    borderRadius: PremiumRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  locationTitle: { ...PremiumType.bodyStrong },
  locationSub: { ...PremiumType.caption },
  notificationRow: {
    borderRadius: PremiumRadius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 12,
    flexDirection: 'row',
    gap: 10,
  },
  notificationDot: { width: 7, height: 7, borderRadius: 4, marginTop: 5 },
  notificationTitle: { ...PremiumType.bodyStrong, fontSize: 14 },
  notificationBody: { ...PremiumType.caption, lineHeight: 17 },
  notificationTime: { ...PremiumType.caption, fontSize: 10.5 },
});

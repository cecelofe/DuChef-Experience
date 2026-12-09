import { Ionicons } from '@expo/vector-icons';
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
import { BrandMark } from '@/src/components/ui/BrandMark';
import { CleanChefCard } from '@/src/components/ui/CleanChefCard';
import {
  Button,
  CleanImage,
  SectionTitle,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { SemanticIcon, semanticIconForCategory } from '@/src/components/ui/GastronomyIcon';
import { ResponsiveGrid, ScreenScroll, SectionCard } from '@/src/components/ui/Layout';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useResponsive } from '@/src/hooks/useResponsive';
import { BOOKING_STATUS_META } from '@/src/services/bookingRules';
import { useCart } from '@/src/store/CartContext';
import { useDemoData } from '@/src/store/DemoDataContext';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Chef } from '@/src/types/duchef';

export default function ClientHomeScreen() {
  const router = useRouter();
  const { isDesktop, isTablet, gridColumns, categoryColumns } = useResponsive();
  const {
    palette,
    userProfile,
    updateUserProfile,
    chefs,
    categories,
    experiences,
    coupons,
    bookings,
    notifications,
    markAllNotificationsRead,
    showToast,
  } = useDuChef();
  const { itemCount } = useCart();
  const { campaigns } = useDemoData();

  const [search, setSearch] = useState('');
  const [locationModal, setLocationModal] = useState(false);
  const [notificationsModal, setNotificationsModal] = useState(false);

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const primaryCategories = useMemo(
    () => categories.filter((c) => c.active && c.homePrimary),
    [categories]
  );

  const recommendedChefs = useMemo(() => {
    const cityKey = userProfile.city.toLowerCase();
    return [...approvedChefs]
      .filter((c) => c.recommended)
      .sort((a, b) => {
        const aInCity = a.city.toLowerCase() === cityKey ? 0 : 1;
        const bInCity = b.city.toLowerCase() === cityKey ? 0 : 1;
        return aInCity - bInCity || b.rating - a.rating;
      })
      .slice(0, isDesktop ? 6 : 6);
  }, [approvedChefs, userProfile.city, isDesktop]);

  const nearbyChefs = useMemo(() => {
    const cityKey = userProfile.city.toLowerCase();
    return [...approvedChefs]
      .sort((a, b) => {
        const aInCity = a.city.toLowerCase() === cityKey ? 0 : 1;
        const bInCity = b.city.toLowerCase() === cityKey ? 0 : 1;
        return aInCity - bInCity || a.distanceKm - b.distanceKm;
      })
      .slice(0, 6);
  }, [approvedChefs, userProfile.city]);

  const specialExperiences = useMemo(() => experiences.slice(0, isDesktop ? 8 : 8), [experiences, isDesktop]);

  const userBookings = useMemo(
    () => bookings.filter((b) => b.clientName.trim() === userProfile.name.trim()),
    [bookings, userProfile.name]
  );

  const activeBookings = useMemo(
    () =>
      userBookings.filter(
        (b) => b.status !== 'concluido' && b.status !== 'cancelado' && b.status !== 'entregue'
      ),
    [userBookings]
  );

  const rehireChefs = useMemo(() => {
    const completed = userBookings.filter((b) => b.status === 'concluido');
    const ids = Array.from(new Set(completed.map((b) => b.chefId)));
    return ids
      .map((id) => approvedChefs.find((c) => c.id === id))
      .filter((c): c is Chef => Boolean(c))
      .slice(0, 3);
  }, [userBookings, approvedChefs]);

  const clientNotifications = useMemo(
    () => notifications.filter((n) => n.audience === 'client' || n.audience === 'all').slice(0, 30),
    [notifications]
  );
  const unreadNotifications = clientNotifications.filter((n) => !n.read).length;

  const offers = useMemo(() => coupons.filter((c) => c.active).slice(0, 3), [coupons]);

  const activeCampaign = useMemo(() => {
    const today = new Date().toISOString().slice(0, 10);
    return campaigns
      .filter(
        (campaign) =>
          campaign.status === 'ativa' &&
          campaign.startDate <= today &&
          campaign.endDate >= today &&
          (campaign.segmentCity === 'Todas' ||
            campaign.segmentCity.toLowerCase() === userProfile.city.toLowerCase())
      )
      .sort((a, b) => a.priority - b.priority)[0];
  }, [campaigns, userProfile.city]);

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/client/explore',
      params: search.trim() ? { q: search.trim() } : {},
    });
  };

  const chefSection = (list: Chef[]) =>
    isTablet || isDesktop ? (
      <ResponsiveGrid columns={isDesktop ? Math.min(3, gridColumns) : 2} gap={14}>
        {list.map((chef) => (
          <CleanChefCard key={chef.id} chef={chef} onPress={() => router.push(`/chef/${chef.id}`)} />
        ))}
      </ResponsiveGrid>
    ) : (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
        {list.map((chef) => (
          <CleanChefCard
            key={chef.id}
            chef={chef}
            compact
            onPress={() => router.push(`/chef/${chef.id}`)}
          />
        ))}
      </ScrollView>
    );

  return (
    <View style={{ flex: 1, backgroundColor: palette.background }}>
      <ScreenScroll contentContainerStyle={{ gap: 22 }}>
        {/* Brand + location + quick actions */}
        <View style={styles.topRow}>
          <View style={styles.brandRow}>
            <BrandMark size="sm" />
            <Pressable
              onPress={() => setLocationModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Alterar localização"
              style={[styles.locationBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="location-outline" size={15} color={palette.primary} />
              <Text style={[styles.locationTxt, { color: palette.text }]} numberOfLines={1}>
                {userProfile.neighborhood}, {userProfile.city}
              </Text>
              <Ionicons name="chevron-down" size={14} color={palette.textMuted} />
            </Pressable>
          </View>

          <View style={styles.actionsRow}>
            <Pressable
              onPress={() => setNotificationsModal(true)}
              accessibilityRole="button"
              accessibilityLabel={`Notificações${unreadNotifications > 0 ? `, ${unreadNotifications} não lidas` : ''}`}
              style={[styles.iconBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="notifications-outline" size={19} color={palette.text} />
              {unreadNotifications > 0 ? (
                <View style={[styles.badge, { backgroundColor: palette.danger }]}>
                  <Text style={styles.badgeTxt}>{unreadNotifications > 9 ? '9+' : unreadNotifications}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => router.push('/cart')}
              accessibilityRole="button"
              accessibilityLabel={`Sacola com ${itemCount} itens`}
              style={[styles.iconBtn, { backgroundColor: palette.surfaceSecondary }]}
            >
              <Ionicons name="bag-handle-outline" size={19} color={palette.text} />
              {itemCount > 0 ? (
                <View style={[styles.badge, { backgroundColor: palette.primary }]}>
                  <Text style={styles.badgeTxt}>{itemCount > 9 ? '9+' : itemCount}</Text>
                </View>
              ) : null}
            </Pressable>
            <Pressable
              onPress={() => router.push('/demo-center')}
              accessibilityRole="button"
              accessibilityLabel="Abrir Central de Demonstração"
              style={[styles.demoBtn, { borderColor: palette.border }]}
            >
              <Ionicons name="flask-outline" size={14} color={palette.textSecondary} />
              <Text style={[styles.demoBtnTxt, { color: palette.textSecondary }]}>Demo</Text>
            </Pressable>
          </View>
        </View>

        {/* Hero question + search */}
        <View style={styles.heroBlock}>
          <Text style={[styles.mainQuestion, { color: palette.text }]}>
            O que você gostaria de contratar?
          </Text>
          <View style={styles.searchGroup}>
            <View
              style={[
                styles.searchBar,
                { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
              ]}
            >
              <Ionicons name="search-outline" size={19} color={palette.textMuted} />
              <TextInput
                value={search}
                onChangeText={setSearch}
                onSubmitEditing={handleSearchSubmit}
                returnKeyType="search"
                placeholder="Buscar chef, churrasqueiro, massa, sushi..."
                placeholderTextColor={palette.textMuted}
                style={[styles.searchInput, { color: palette.text }]}
              />
              {search ? (
                <Pressable onPress={() => setSearch('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={palette.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/find-chef',
                  params: search.trim() ? { q: search.trim() } : {},
                })
              }
              accessibilityRole="button"
              style={[
                styles.findChefBar,
                { backgroundColor: palette.primarySoft, borderColor: palette.primary },
              ]}
            >
              <SemanticIcon name="ia" size={18} color={palette.primary} />
              <Text style={[styles.findChefTxt, { color: palette.primary }]}>
                Não sabe quem escolher? Encontrar meu chef
              </Text>
              <Ionicons name="arrow-forward" size={16} color={palette.primary} />
            </Pressable>
          </View>
        </View>

        {/* Marketing campaign managed in Admin → Campanhas */}
        {activeCampaign ? (
          <Pressable
            onPress={() => router.push(activeCampaign.route as never)}
            accessibilityRole="button"
            style={[
              styles.campaignBanner,
              { backgroundColor: palette.primarySoft, borderColor: palette.primary },
            ]}
          >
            <View style={[styles.campaignIcon, { backgroundColor: palette.primary }]}>
              <Ionicons name="megaphone-outline" size={20} color={palette.primaryText} />
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
              <Text style={[styles.campaignKicker, { color: palette.primary }]}>DESTAQUE DEMONSTRATIVO</Text>
              <Text style={[styles.campaignTitle, { color: palette.text }]}>{activeCampaign.title}</Text>
              <Text style={[styles.campaignSubtitle, { color: palette.textSecondary }]} numberOfLines={2}>
                {activeCampaign.subtitle}
              </Text>
            </View>
            <View style={styles.campaignCta}>
              <Text style={[styles.campaignCtaTxt, { color: palette.primary }]}>{activeCampaign.ctaLabel}</Text>
              <Ionicons name="arrow-forward" size={15} color={palette.primary} />
            </View>
          </Pressable>
        ) : null}

        {/* Active orders */}
        {activeBookings.length > 0 ? (
          <View>
            <SectionTitle
              title="Pedidos ativos"
              subtitle="Acompanhe o profissional e o pagamento simulado"
              actionLabel="Ver todos"
              onAction={() => router.push('/client/bookings')}
            />
            <View style={{ gap: 10 }}>
              {activeBookings.slice(0, 2).map((booking) => {
                const chef = chefs.find((c) => c.id === booking.chefId);
                const meta = BOOKING_STATUS_META[booking.status];
                return (
                  <Pressable
                    key={booking.id}
                    onPress={() => router.push(`/booking/${booking.id}`)}
                    style={[
                      styles.activeOrderCard,
                      { backgroundColor: palette.surface, borderColor: palette.border },
                    ]}
                  >
                    <View style={[styles.activeIcon, { backgroundColor: palette.primarySoft }]}>
                      <SemanticIcon name="rastreamento" size={20} color={palette.primary} />
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Text style={[styles.activeTitle, { color: palette.text }]} numberOfLines={1}>
                        {booking.menuTitle} · {chef?.name ?? 'Profissional'}
                      </Text>
                      <Text style={[styles.activeSub, { color: palette.textSecondary }]} numberOfLines={1}>
                        {booking.code} · {booking.guests} pessoas · {formatDateBR(booking.date)}{' '}
                        {booking.time}
                      </Text>
                    </View>
                    <StatusPill label={meta.label} tone={meta.tone} />
                    <Ionicons name="chevron-forward" size={16} color={palette.textMuted} />
                  </Pressable>
                );
              })}
            </View>
          </View>
        ) : null}

        {/* Categories */}
        <View>
          <SectionTitle
            title="Categorias de serviços"
            subtitle="Encontre o formato ideal para o seu momento"
            actionLabel="Ver todas"
            onAction={() => router.push('/client/explore')}
          />
          {isTablet || isDesktop ? (
            <ResponsiveGrid columns={categoryColumns} gap={10}>
              {primaryCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    router.push({ pathname: '/client/explore', params: { category: cat.id } })
                  }
                  accessibilityRole="button"
                  style={[
                    styles.catTile,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                  ]}
                >
                  <View style={[styles.catIconBox, { backgroundColor: palette.surface }]}>
                    <SemanticIcon
                      name={semanticIconForCategory(cat.id)}
                      size={20}
                      color={palette.primary}
                    />
                  </View>
                  <Text style={[styles.catLabel, { color: palette.text }]} numberOfLines={2}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => router.push('/client/explore')}
                accessibilityRole="button"
                style={[
                  styles.catTile,
                  { backgroundColor: palette.surface, borderColor: palette.border, borderStyle: 'dashed' },
                ]}
              >
                <View style={[styles.catIconBox, { backgroundColor: palette.surfaceSecondary }]}>
                  <Ionicons name="apps-outline" size={20} color={palette.textSecondary} />
                </View>
                <Text style={[styles.catLabel, { color: palette.textSecondary }]}>Mais categorias</Text>
              </Pressable>
            </ResponsiveGrid>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {primaryCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    router.push({ pathname: '/client/explore', params: { category: cat.id } })
                  }
                  accessibilityRole="button"
                  style={[
                    styles.catTile,
                    styles.catTilePhone,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                  ]}
                >
                  <View style={[styles.catIconBox, { backgroundColor: palette.surface }]}>
                    <SemanticIcon
                      name={semanticIconForCategory(cat.id)}
                      size={20}
                      color={palette.primary}
                    />
                  </View>
                  <Text style={[styles.catLabel, { color: palette.text }]} numberOfLines={2}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
              <Pressable
                onPress={() => router.push('/client/explore')}
                accessibilityRole="button"
                style={[
                  styles.catTile,
                  styles.catTilePhone,
                  { backgroundColor: palette.surface, borderColor: palette.border, borderStyle: 'dashed' },
                ]}
              >
                <View style={[styles.catIconBox, { backgroundColor: palette.surfaceSecondary }]}>
                  <Ionicons name="apps-outline" size={20} color={palette.textSecondary} />
                </View>
                <Text style={[styles.catLabel, { color: palette.textSecondary }]}>Mais categorias</Text>
              </Pressable>
            </ScrollView>
          )}
        </View>

        {/* Offers */}
        {offers.length > 0 ? (
          <View>
            <SectionTitle
              title="Ofertas demonstrativas"
              subtitle="Cupons ativos para testar no checkout"
              actionLabel="Benefícios"
              onAction={() => router.push('/benefits')}
            />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {offers.map((coupon) => (
                <Pressable
                  key={coupon.code}
                  onPress={() => {
                    showToast(`Cupom ${coupon.code}`, `${coupon.description}. Use no checkout.`, 'info');
                  }}
                  style={[
                    styles.offerCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={[styles.offerIcon, { backgroundColor: palette.primarySoft }]}>
                    <SemanticIcon name="gift" size={20} color={palette.primary} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.offerCode, { color: palette.primary }]}>{coupon.code}</Text>
                    <Text style={[styles.offerDesc, { color: palette.textSecondary }]} numberOfLines={2}>
                      {coupon.description}
                    </Text>
                    <Text style={[styles.offerMin, { color: palette.textMuted }]}>
                      Pedido mínimo {formatBRL(coupon.minOrder)}
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {/* Recommended */}
        <View>
          <SectionTitle
            title="Chefs recomendados"
            subtitle="Selecionados pela avaliação e clareza de cardápio"
            actionLabel="Explorar"
            onAction={() => router.push('/client/explore')}
          />
          {chefSection(recommendedChefs)}
        </View>

        {/* Nearby */}
        <View>
          <SectionTitle
            title="Profissionais próximos"
            subtitle={`Atendendo ${userProfile.neighborhood} e arredores`}
            actionLabel="Ver mapa"
            onAction={() => router.push({ pathname: '/client/explore', params: { view: 'map' } })}
          />
          {chefSection(nearbyChefs)}
        </View>

        {/* Experiences */}
        <View>
          <SectionTitle
            title="Experiências especiais"
            subtitle="Roteiros completos com preço fechado por pessoa"
          />
          {isTablet || isDesktop ? (
            <ResponsiveGrid columns={isDesktop ? Math.min(3, gridColumns) : 2} gap={14}>
              {specialExperiences.map((exp) => (
                <Pressable
                  key={exp.id}
                  onPress={() => router.push(`/experience/${exp.id}`)}
                  style={[
                    styles.expCard,
                    { backgroundColor: palette.surface, borderColor: palette.border, width: '100%' },
                  ]}
                >
                  <CleanImage uri={exp.image} style={styles.expImg} label={exp.title} />
                  <View style={styles.expBody}>
                    <Text style={[styles.expTitle, { color: palette.text }]} numberOfLines={2}>
                      {exp.title}
                    </Text>
                    <Text style={[styles.expSub, { color: palette.textSecondary }]} numberOfLines={1}>
                      {exp.duration} · {exp.minGuests}–{exp.maxGuests} pessoas
                    </Text>
                    <Text style={[styles.expPrice, { color: palette.primary }]}>
                      {formatBRL(exp.pricePerGuest)}/pessoa
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ResponsiveGrid>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.horizontalList}>
              {specialExperiences.map((exp) => (
                <Pressable
                  key={exp.id}
                  onPress={() => router.push(`/experience/${exp.id}`)}
                  style={[
                    styles.expCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <CleanImage uri={exp.image} style={styles.expImg} label={exp.title} />
                  <View style={styles.expBody}>
                    <Text style={[styles.expTitle, { color: palette.text }]} numberOfLines={2}>
                      {exp.title}
                    </Text>
                    <Text style={[styles.expSub, { color: palette.textSecondary }]} numberOfLines={1}>
                      {exp.duration} · {exp.minGuests}–{exp.maxGuests} pessoas
                    </Text>
                    <Text style={[styles.expPrice, { color: palette.primary }]}>
                      {formatBRL(exp.pricePerGuest)}/pessoa
                    </Text>
                  </View>
                </Pressable>
              ))}
            </ScrollView>
          )}
        </View>

        {/* Rehire */}
        {rehireChefs.length > 0 ? (
          <View>
            <SectionTitle
              title="Contratar novamente"
              subtitle="Profissionais que já atenderam você"
              actionLabel="Meus pedidos"
              onAction={() => router.push('/client/bookings')}
            />
            {chefSection(rehireChefs)}
          </View>
        ) : null}

        {/* Entry points to complete journeys */}
        <SectionCard
          title="Serviços para cada ocasião"
          subtitle="Jornadas demonstrativas completas"
          icon="eventos"
        >
          <View style={styles.journeyGrid}>
            {[
              { label: 'DuChef Agora', desc: 'Contratação imediata', icon: 'cozinha' as const, route: '/agora' },
              { label: 'Eventos & Equipes', desc: 'Monte uma equipe', icon: 'garcom' as const, route: '/events' },
              { label: 'Família & Chef fixo', desc: 'Recorrência semanal', icon: 'familia' as const, route: '/family' },
              { label: 'Sacola & Delivery', desc: 'Pratos para entrega', icon: 'delivery' as const, route: '/cart' },
              { label: 'Benefícios', desc: 'Cupons e fidelidade', icon: 'fidelidade' as const, route: '/benefits' },
              { label: 'Central Demo', desc: 'Todos os cenários', icon: 'ia' as const, route: '/demo-center' },
            ].map((item) => (
              <Pressable
                key={item.route}
                onPress={() => router.push(item.route as never)}
                style={[styles.journeyCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}
              >
                <SemanticIcon name={item.icon} size={22} color={palette.primary} />
                <Text style={[styles.journeyTitle, { color: palette.text }]}>{item.label}</Text>
                <Text style={[styles.journeyDesc, { color: palette.textMuted }]}>{item.desc}</Text>
              </Pressable>
            ))}
          </View>
        </SectionCard>
      </ScreenScroll>

      {/* Location Modal */}
      <Modal
        visible={locationModal}
        transparent
        animationType="fade"
        onRequestClose={() => setLocationModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>
                Onde será o atendimento?
              </Text>
              <Pressable onPress={() => setLocationModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <View style={{ gap: 8 }}>
              {DEMO_LOCATIONS.map((loc) => {
                const active = loc.neighborhood === userProfile.neighborhood;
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
                        backgroundColor: active ? palette.primarySoft : palette.surfaceSecondary,
                        borderColor: active ? palette.primary : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name="location-outline"
                      size={18}
                      color={active ? palette.primary : palette.textSecondary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.locTitle, { color: palette.text }]}>
                        {loc.neighborhood}, {loc.city}
                      </Text>
                      <Text style={[styles.locSub, { color: palette.textMuted }]} numberOfLines={1}>
                        {loc.address}
                      </Text>
                    </View>
                    {active ? <Ionicons name="checkmark" size={18} color={palette.primary} /> : null}
                  </Pressable>
                );
              })}
            </View>
            <Button label="Fechar" variant="outline" onPress={() => setLocationModal(false)} />
          </View>
        </View>
      </Modal>

      {/* Notifications Modal */}
      <Modal
        visible={notificationsModal}
        transparent
        animationType="fade"
        onRequestClose={() => setNotificationsModal(false)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Notificações</Text>
              <Pressable onPress={() => setNotificationsModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <ScrollView style={{ maxHeight: 380 }} contentContainerStyle={{ gap: 8 }}>
              {clientNotifications.length === 0 ? (
                <Text style={[styles.locSub, { color: palette.textMuted }]}>
                  Nenhuma notificação na demonstração.
                </Text>
              ) : (
                clientNotifications.map((n) => (
                  <Pressable
                    key={n.id}
                    onPress={() => {
                      setNotificationsModal(false);
                      if (n.route) router.push(n.route as never);
                    }}
                    style={[
                      styles.notificationRow,
                      {
                        backgroundColor: n.read ? palette.surfaceSecondary : palette.primarySoft,
                        borderColor: palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={n.read ? 'notifications-outline' : 'notifications'}
                      size={17}
                      color={palette.primary}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.notificationTitle, { color: palette.text }]}>{n.title}</Text>
                      <Text style={[styles.locSub, { color: palette.textSecondary }]} numberOfLines={2}>
                        {n.body}
                      </Text>
                      <Text style={[styles.locSub, { color: palette.textMuted }]}>{n.time}</Text>
                    </View>
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Button
              label="Marcar todas como lidas"
              variant="outline"
              size="sm"
              onPress={() => {
                markAllNotificationsRead();
                showToast('Notificações lidas', 'Todas foram marcadas como lidas.', 'info');
              }}
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    flexWrap: 'wrap',
  },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 10, flexWrap: 'wrap' },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  locationTxt: { fontFamily: Fonts.semiBold, fontSize: 13, maxWidth: 190 },
  actionsRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeTxt: { color: '#FFFFFF', fontFamily: Fonts.bold, fontSize: 9.5 },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  demoBtnTxt: { fontFamily: Fonts.medium, fontSize: 12.5 },
  heroBlock: { gap: 12 },
  mainQuestion: {
    fontFamily: Fonts.bold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.5,
  },
  searchGroup: { gap: 10 },
  campaignBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  campaignIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  campaignKicker: { fontFamily: Fonts.bold, fontSize: 10.5, letterSpacing: 0.8 },
  campaignTitle: { fontFamily: Fonts.bold, fontSize: 16.5 },
  campaignSubtitle: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 17 },
  campaignCta: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  campaignCtaTxt: { fontFamily: Fonts.semiBold, fontSize: 12.5 },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    height: 50,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.regular,
    fontSize: 15,
  },
  findChefBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  findChefTxt: {
    flex: 1,
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
  },
  activeOrderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  activeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTitle: { fontFamily: Fonts.semiBold, fontSize: 14 },
  activeSub: { fontFamily: Fonts.regular, fontSize: 12.5, marginTop: 1 },
  horizontalList: {
    gap: 14,
    paddingRight: 16,
  },
  catTile: {
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 8,
    minHeight: 104,
  },
  catTilePhone: { width: 124 },
  catIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 12.5,
    lineHeight: 16,
  },
  offerCard: {
    width: 260,
    flexDirection: 'row',
    gap: 10,
    padding: 12,
    borderRadius: Radii.lg,
    borderWidth: 1,
  },
  offerIcon: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  offerCode: { fontFamily: Fonts.bold, fontSize: 14, letterSpacing: 0.4 },
  offerDesc: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 17, marginTop: 1 },
  offerMin: { fontFamily: Fonts.regular, fontSize: 11.5, marginTop: 2 },
  expCard: {
    width: 240,
    borderRadius: Radii.lg,
    borderWidth: 1,
    overflow: 'hidden',
  },
  expImg: { width: '100%', height: 144 },
  expBody: { padding: 13, gap: 4 },
  expTitle: { fontFamily: Fonts.bold, fontSize: 15.5, lineHeight: 20 },
  expSub: { fontFamily: Fonts.regular, fontSize: 13 },
  expPrice: { fontFamily: Fonts.bold, fontSize: 14.5, marginTop: 4 },
  journeyGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  journeyCard: {
    flexGrow: 1,
    flexBasis: 150,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 4,
  },
  journeyTitle: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  journeyDesc: { fontFamily: Fonts.regular, fontSize: 12 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  locOption: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radii.md, borderWidth: 1 },
  locTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  locSub: { fontFamily: Fonts.regular, fontSize: 13 },
  notificationRow: {
    flexDirection: 'row',
    gap: 9,
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  notificationTitle: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
});

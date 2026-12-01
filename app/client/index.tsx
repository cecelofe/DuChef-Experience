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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanChefCard } from '@/src/components/ui/CleanChefCard';
import {
  Button,
  CleanImage,
  SectionTitle,
} from '@/src/components/ui/CleanPrimitives';
import { DEMO_LOCATIONS } from '@/src/data/seed';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

export default function ClientHomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    userProfile,
    updateUserProfile,
    chefs,
    categories,
    experiences,
    showToast,
  } = useDuChef();

  const [search, setSearch] = useState('');
  const [locationModal, setLocationModal] = useState(false);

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
      .slice(0, 6);
  }, [approvedChefs, userProfile.city]);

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

  const specialExperiences = useMemo(() => experiences.slice(0, 8), [experiences]);

  const handleSearchSubmit = () => {
    router.push({
      pathname: '/client/explore',
      params: search.trim() ? { q: search.trim() } : {},
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 32 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* 1. Localização */}
          <View style={styles.topRow}>
            <Pressable
              onPress={() => setLocationModal(true)}
              accessibilityRole="button"
              accessibilityLabel="Alterar localização"
              style={[
                styles.locationBtn,
                { backgroundColor: palette.surfaceSecondary },
              ]}
            >
              <Ionicons name="location-outline" size={16} color={palette.primary} />
              <Text style={[styles.locationTxt, { color: palette.text }]} numberOfLines={1}>
                {userProfile.neighborhood}, {userProfile.city}
              </Text>
              <Ionicons name="chevron-down" size={15} color={palette.textMuted} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/')}
              accessibilityRole="button"
              accessibilityLabel="Trocar modo de demonstração"
              style={[styles.demoBtn, { borderColor: palette.border }]}
            >
              <Text style={[styles.demoBtnTxt, { color: palette.textSecondary }]}>Demo</Text>
            </Pressable>
          </View>

          {/* Pergunta central */}
          <Text style={[styles.mainQuestion, { color: palette.text }]}>
            O que você gostaria de contratar?
          </Text>

          {/* 2. Campo de busca + Encontrar meu chef */}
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
              <Ionicons name="sparkles-outline" size={18} color={palette.primary} />
              <Text style={[styles.findChefTxt, { color: palette.primary }]}>
                Não sabe quem escolher? Encontrar meu chef
              </Text>
              <Ionicons name="arrow-forward" size={16} color={palette.primary} />
            </Pressable>
          </View>

          {/* 3. Categorias de serviços (7 principais) */}
          <View>
            <SectionTitle
              title="Categorias de serviços"
              actionLabel="Ver todas"
              onAction={() => router.push('/client/explore')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {primaryCategories.map((cat) => (
                <Pressable
                  key={cat.id}
                  onPress={() =>
                    router.push({
                      pathname: '/client/explore',
                      params: { category: cat.id },
                    })
                  }
                  accessibilityRole="button"
                  style={[
                    styles.catTile,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                  ]}
                >
                  <View style={[styles.catIconBox, { backgroundColor: palette.surface }]}>
                    <Ionicons
                      name={cat.icon as keyof typeof Ionicons.glyphMap}
                      size={20}
                      color={palette.primary}
                    />
                  </View>
                  <Text style={[styles.catLabel, { color: palette.text }]} numberOfLines={2}>
                    {cat.name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* 4. Chefs recomendados */}
          <View>
            <SectionTitle
              title="Chefs recomendados"
              subtitle="Selecionados pela avaliação e clareza de cardápio"
              actionLabel="Explorar"
              onAction={() => router.push('/client/explore')}
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {recommendedChefs.map((chef) => (
                <CleanChefCard
                  key={chef.id}
                  chef={chef}
                  compact
                  onPress={() => router.push(`/chef/${chef.id}`)}
                />
              ))}
            </ScrollView>
          </View>

          {/* 5. Profissionais próximos */}
          <View>
            <SectionTitle
              title="Profissionais próximos"
              subtitle={`Atendendo ${userProfile.neighborhood} e arredores`}
              actionLabel="Ver mapa"
              onAction={() =>
                router.push({ pathname: '/client/explore', params: { view: 'map' } })
              }
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
              {nearbyChefs.map((chef) => (
                <CleanChefCard
                  key={chef.id}
                  chef={chef}
                  compact
                  onPress={() => router.push(`/chef/${chef.id}`)}
                />
              ))}
            </ScrollView>
          </View>

          {/* 6. Experiências especiais */}
          <View>
            <SectionTitle
              title="Experiências especiais"
              subtitle="Roteiros completos com preço fechado por pessoa"
            />
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalList}
            >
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
          </View>
        </View>
      </ScrollView>

      {/* Location Modal */}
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
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 960, gap: 24 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  locationBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    maxWidth: '75%',
  },
  locationTxt: { fontFamily: Fonts.semiBold, fontSize: 13.5 },
  demoBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  demoBtnTxt: { fontFamily: Fonts.medium, fontSize: 13 },
  mainQuestion: {
    fontFamily: Fonts.bold,
    fontSize: 27,
    lineHeight: 33,
    letterSpacing: -0.5,
  },
  searchGroup: { gap: 10 },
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
  horizontalList: {
    gap: 14,
    paddingRight: 16,
  },
  catTile: {
    width: 132,
    padding: 12,
    borderRadius: Radii.md,
    borderWidth: 1,
    gap: 10,
  },
  catIconBox: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  catLabel: {
    fontFamily: Fonts.semiBold,
    fontSize: 13.5,
    lineHeight: 17,
  },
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
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 18 },
  locOption: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: Radii.md, borderWidth: 1 },
  locTitle: { fontFamily: Fonts.semiBold, fontSize: 14.5 },
  locSub: { fontFamily: Fonts.regular, fontSize: 13 },
});

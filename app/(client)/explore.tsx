import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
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
  Chip,
  DuBadge,
  DuButton,
  EmptyState,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii, Shadows } from '@/src/theme/tokens';

export default function ClientExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string; view?: string; available?: string }>();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    categories,
    favoriteChefIds,
    compareChefIds,
    clearCompareChefs,
    toggleCompareChef,
  } = useDuChef();

  const [query, setQuery] = useState(params.q ?? '');
  const [selectedCategory, setSelectedCategory] = useState<string>(params.category ?? 'all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>(params.view === 'map' ? 'map' : 'list');
  const [maxDistance, setMaxDistance] = useState<number>(10);
  const [maxPrice, setMaxPrice] = useState<number>(300);
  const [minRating, setMinRating] = useState<number>(0);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(params.available === 'true');
  const [onlyFavorites, setOnlyFavorites] = useState<boolean>(false);
  const [filterModal, setFilterModal] = useState(false);
  const [compareModal, setCompareModal] = useState(false);
  const [selectedMapChefId, setSelectedMapChefId] = useState<string | null>(null);

  const paramsKey = `${params.q ?? ''}|${params.category ?? ''}|${params.view ?? ''}|${params.available ?? ''}`;
  const [lastParamsKey, setLastParamsKey] = useState(paramsKey);
  if (paramsKey !== lastParamsKey) {
    setLastParamsKey(paramsKey);
    if (params.q !== undefined) setQuery(params.q);
    if (params.category !== undefined) setSelectedCategory(params.category);
    if (params.view === 'map') setViewMode('map');
    if (params.available === 'true') setOnlyAvailable(true);
  }

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const filteredChefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return approvedChefs.filter((chef) => {
      if (selectedCategory !== 'all' && !chef.categories.includes(selectedCategory)) return false;
      if (chef.distanceKm > maxDistance) return false;
      if (chef.startingPrice > maxPrice) return false;
      if (chef.rating < minRating) return false;
      if (onlyAvailable && !chef.availableToday) return false;
      if (onlyFavorites && !favoriteChefIds.includes(chef.id)) return false;
      if (q) {
        const hay = `${chef.name} ${chef.title} ${chef.neighborhood} ${chef.city} ${chef.specialties.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    approvedChefs,
    selectedCategory,
    maxDistance,
    maxPrice,
    minRating,
    onlyAvailable,
    onlyFavorites,
    favoriteChefIds,
    query,
  ]);

  const comparedChefs = useMemo(
    () => chefs.filter((c) => compareChefIds.includes(c.id)),
    [chefs, compareChefIds]
  );

  const selectedMapChef =
    filteredChefs.find((c) => c.id === selectedMapChefId) ?? filteredChefs[0] ?? null;

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setMaxDistance(10);
    setMaxPrice(300);
    setMinRating(0);
    setOnlyAvailable(false);
    setOnlyFavorites(false);
  };

  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (maxDistance < 10 ? 1 : 0) +
    (maxPrice < 300 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyFavorites ? 1 : 0);

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: Math.max(insets.top + 10, 18),
            backgroundColor: palette.background,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.topInner}>
          <View style={styles.titleRow}>
            <View>
              <Text style={[styles.pageTitle, { color: palette.text }]}>Explorar Profissionais</Text>
              <Text style={[styles.pageSub, { color: palette.textMuted }]}>
                {filteredChefs.length} chefs encontrados
              </Text>
            </View>
            <View style={[styles.viewToggle, { backgroundColor: palette.surfaceMuted }]}>
              <Pressable
                onPress={() => setViewMode('list')}
                style={[styles.toggleBtn, viewMode === 'list' && { backgroundColor: palette.forest }]}
              >
                <Ionicons
                  name="list-outline"
                  size={16}
                  color={viewMode === 'list' ? '#FAF8F4' : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.toggleTxt,
                    { color: viewMode === 'list' ? '#FAF8F4' : palette.textSecondary },
                  ]}
                >
                  Lista
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setViewMode('map')}
                style={[styles.toggleBtn, viewMode === 'map' && { backgroundColor: palette.forest }]}
              >
                <Ionicons
                  name="map-outline"
                  size={16}
                  color={viewMode === 'map' ? '#FAF8F4' : palette.textSecondary}
                />
                <Text
                  style={[
                    styles.toggleTxt,
                    { color: viewMode === 'map' ? '#FAF8F4' : palette.textSecondary },
                  ]}
                >
                  Mapa
                </Text>
              </Pressable>
            </View>
          </View>

          {/* Search + Filter button */}
          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchInputWrap,
                { backgroundColor: palette.surface, borderColor: palette.border },
              ]}
            >
              <Ionicons name="search-outline" size={17} color={palette.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Nome, especialidade, bairro..."
                placeholderTextColor={palette.textMuted}
                style={[styles.searchInput, { color: palette.text }]}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={17} color={palette.textMuted} />
                </Pressable>
              ) : null}
            </View>
            <Pressable
              onPress={() => setFilterModal(true)}
              style={[
                styles.filterBtn,
                {
                  backgroundColor: activeFiltersCount > 0 ? palette.forest : palette.surface,
                  borderColor: activeFiltersCount > 0 ? palette.forest : palette.border,
                },
              ]}
            >
              <Ionicons
                name="options-outline"
                size={18}
                color={activeFiltersCount > 0 ? '#FAF8F4' : palette.text}
              />
              {activeFiltersCount > 0 ? (
                <Text style={styles.filterBadgeTxt}>{activeFiltersCount}</Text>
              ) : null}
            </Pressable>
          </View>

          {/* Quick filter chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <Chip
              label="Todos"
              selected={selectedCategory === 'all'}
              onPress={() => setSelectedCategory('all')}
            />
            <Chip
              label="Favoritos"
              icon="heart"
              selected={onlyFavorites}
              onPress={() => setOnlyFavorites((v) => !v)}
            />
            <Chip
              label="Disponível hoje"
              icon="flash"
              selected={onlyAvailable}
              onPress={() => setOnlyAvailable((v) => !v)}
            />
            {categories
              .filter((c) => c.active)
              .map((cat) => (
                <Chip
                  key={cat.id}
                  label={cat.shortName}
                  selected={selectedCategory === cat.id}
                  onPress={() =>
                    setSelectedCategory((prev) => (prev === cat.id ? 'all' : cat.id))
                  }
                />
              ))}
          </ScrollView>
        </View>
      </View>

      {/* Main Content: List or Interactive Demo Map */}
      {viewMode === 'list' ? (
        <ScrollView
          contentContainerStyle={styles.listScroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.listContainer}>
            {filteredChefs.length === 0 ? (
              <EmptyState
                icon="search-outline"
                title="Nenhum profissional com esses filtros"
                description="Tente ampliar a distância, faixa de preço ou limpar os filtros ativos."
                actionLabel="Limpar filtros"
                onAction={resetFilters}
              />
            ) : (
              filteredChefs.map((chef) => (
                <ChefCard
                  key={chef.id}
                  chef={chef}
                  showCompare
                  onPress={() => router.push(`/chef/${chef.id}`)}
                />
              ))
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.listScroll} showsVerticalScrollIndicator={false}>
          <View style={styles.listContainer}>
            {/* Stylized Interactive Demo Neighborhood Map */}
            <View
              style={[
                styles.mapCanvas,
                {
                  backgroundColor: palette.mode === 'dark' ? '#12241E' : '#E7EFEA',
                  borderColor: palette.border,
                },
                Shadows.card,
              ]}
            >
              {/* Decorative Map Streets & Park Grids */}
              <View style={[styles.mapRoadH, { top: '28%', backgroundColor: palette.mode === 'dark' ? '#1E362E' : '#FFFFFF' }]} />
              <View style={[styles.mapRoadH, { top: '62%', backgroundColor: palette.mode === 'dark' ? '#1E362E' : '#FFFFFF' }]} />
              <View style={[styles.mapRoadV, { left: '34%', backgroundColor: palette.mode === 'dark' ? '#1E362E' : '#FFFFFF' }]} />
              <View style={[styles.mapRoadV, { left: '68%', backgroundColor: palette.mode === 'dark' ? '#1E362E' : '#FFFFFF' }]} />
              <View style={styles.mapPark}>
                <Text style={styles.mapParkLabel}>Parque · Área Nobre</Text>
              </View>

              <View style={styles.mapHeaderPill}>
                <DuBadge label="Mapa Interativo · Modo Demonstração" tone="forest" icon="map" />
              </View>

              {/* Chef Price Pins */}
              {filteredChefs.slice(0, 14).map((chef) => {
                const isSelected = selectedMapChef?.id === chef.id;
                return (
                  <Pressable
                    key={chef.id}
                    onPress={() => setSelectedMapChefId(chef.id)}
                    style={[
                      styles.mapPin,
                      {
                        left: `${Math.min(82, Math.max(8, chef.mapX))}%`,
                        top: `${Math.min(80, Math.max(18, chef.mapY))}%`,
                        backgroundColor: isSelected ? palette.champagne : palette.forest,
                        borderColor: isSelected ? '#0F2E24' : '#C9A66B',
                        zIndex: isSelected ? 20 : 5,
                        transform: [{ scale: isSelected ? 1.12 : 1 }],
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.mapPinText,
                        { color: isSelected ? '#0F2E24' : '#FAF8F4' },
                      ]}
                    >
                      {formatBRL(chef.startingPrice)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* Selected Chef Preview Card on Map */}
            {selectedMapChef ? (
              <ChefCard
                chef={selectedMapChef}
                showCompare
                onPress={() => router.push(`/chef/${selectedMapChef.id}`)}
              />
            ) : (
              <EmptyState
                icon="map-outline"
                title="Sem chefs nesta área"
                description="Amplie o filtro de distância para visualizar outros profissionais no mapa."
                actionLabel="Limpar filtros"
                onAction={resetFilters}
              />
            )}
          </View>
        </ScrollView>
      )}

      {/* Floating Compare Bar */}
      {compareChefIds.length > 0 ? (
        <View
          style={[
            styles.compareFloatingBar,
            { backgroundColor: palette.forest, borderColor: palette.champagne },
            Shadows.elevated,
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={styles.compareBarTitle}>
              {compareChefIds.length} chef{compareChefIds.length > 1 ? 's' : ''} na comparação
            </Text>
            <Text style={styles.compareBarSub}>
              {comparedChefs.map((c) => c.name.replace('Chef ', '')).join(' · ')}
            </Text>
          </View>
          <Pressable onPress={clearCompareChefs} hitSlop={8} style={{ paddingHorizontal: 6 }}>
            <Text style={styles.compareClearTxt}>Limpar</Text>
          </Pressable>
          <DuButton
            label="Comparar"
            variant="gold"
            size="sm"
            onPress={() => setCompareModal(true)}
          />
        </View>
      ) : null}

      {/* Filters Modal */}
      <Modal visible={filterModal} transparent animationType="slide" onRequestClose={() => setFilterModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Filtros avançados</Text>
              <Pressable onPress={() => setFilterModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: palette.text }]}>Distância máxima</Text>
              <View style={styles.filterChips}>
                {[2, 4, 6, 10].map((d) => (
                  <Chip
                    key={d}
                    label={d === 10 ? 'Qualquer' : `Até ${d} km`}
                    selected={maxDistance === d}
                    onPress={() => setMaxDistance(d)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: palette.text }]}>Preço inicial por pessoa</Text>
              <View style={styles.filterChips}>
                {[100, 140, 180, 300].map((p) => (
                  <Chip
                    key={p}
                    label={p === 300 ? 'Todos' : `Até R$ ${p}`}
                    selected={maxPrice === p}
                    onPress={() => setMaxPrice(p)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.filterGroup}>
              <Text style={[styles.filterLabel, { color: palette.text }]}>Avaliação mínima</Text>
              <View style={styles.filterChips}>
                {[0, 4.9, 4.95].map((r) => (
                  <Chip
                    key={r}
                    label={r === 0 ? 'Todas' : `${r}+ ★`}
                    selected={minRating === r}
                    onPress={() => setMinRating(r)}
                  />
                ))}
              </View>
            </View>

            <View style={styles.modalFooter}>
              <DuButton label="Limpar" variant="outline" onPress={resetFilters} style={{ flex: 1 }} />
              <DuButton
                label={`Ver ${filteredChefs.length} chefs`}
                onPress={() => setFilterModal(false)}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Side-by-side Chef Comparison Modal */}
      <Modal visible={compareModal} transparent animationType="slide" onRequestClose={() => setCompareModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.compareSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Comparação de Chefs</Text>
              <Pressable onPress={() => setCompareModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
              {comparedChefs.map((chef) => (
                <View
                  key={chef.id}
                  style={[
                    styles.compareCol,
                    { backgroundColor: palette.background, borderColor: palette.border },
                  ]}
                >
                  <SmartImage uri={chef.avatar} style={styles.compareAvatar} />
                  <Text style={[styles.compareName, { color: palette.text }]} numberOfLines={2}>
                    {chef.name}
                  </Text>
                  <Text style={[styles.compareSub, { color: palette.textMuted }]} numberOfLines={1}>
                    {chef.neighborhood} · {chef.distanceKm} km
                  </Text>

                  <View style={[styles.compareRowItem, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Valor inicial</Text>
                    <Text style={[styles.compareVal, { color: palette.forest }]}>
                      {formatBRL(chef.startingPrice)}/pessoa
                    </Text>
                  </View>
                  <View style={[styles.compareRowItem, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Avaliação</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>
                      ★ {chef.rating.toFixed(2)} ({chef.reviewCount})
                    </Text>
                  </View>
                  <View style={[styles.compareRowItem, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Experiência</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>
                      {chef.yearsExperience} anos · {chef.completedEvents} eventos
                    </Text>
                  </View>
                  <View style={[styles.compareRowItem, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Resposta</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>{chef.responseTime}</Text>
                  </View>
                  <View style={[styles.compareRowItem, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Especialidade</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]} numberOfLines={2}>
                      {chef.specialties.slice(0, 2).join(', ')}
                    </Text>
                  </View>

                  <DuButton
                    label="Contratar"
                    size="sm"
                    fullWidth
                    onPress={() => {
                      setCompareModal(false);
                      router.push({ pathname: '/booking/new', params: { chefId: chef.id } });
                    }}
                  />
                  <Pressable onPress={() => toggleCompareChef(chef.id)}>
                    <Text style={[styles.removeLink, { color: palette.danger }]}>Remover</Text>
                  </Pressable>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    borderBottomWidth: 1,
    paddingHorizontal: 16,
    paddingBottom: 12,
    alignItems: 'center',
  },
  topInner: {
    width: '100%',
    maxWidth: 960,
    gap: 12,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  pageTitle: {
    fontFamily: Fonts.displayBold,
    fontSize: 23,
  },
  pageSub: {
    fontFamily: Fonts.sans,
    fontSize: 12.5,
  },
  viewToggle: {
    flexDirection: 'row',
    padding: 3,
    borderRadius: Radii.pill,
  },
  toggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  toggleTxt: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
  searchRow: {
    flexDirection: 'row',
    gap: 8,
  },
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    borderRadius: Radii.md,
    borderWidth: 1,
    height: 44,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.sans,
    fontSize: 14,
  },
  filterBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 3,
  },
  filterBadgeTxt: {
    color: '#C9A66B',
    fontFamily: Fonts.sansBold,
    fontSize: 12,
  },
  chipsRow: {
    gap: 8,
    paddingRight: 16,
  },
  listScroll: {
    padding: 16,
    paddingBottom: 100,
    alignItems: 'center',
  },
  listContainer: {
    width: '100%',
    maxWidth: 960,
    gap: 16,
  },
  mapCanvas: {
    height: 320,
    borderRadius: Radii.xl,
    borderWidth: 1,
    overflow: 'hidden',
    position: 'relative',
  },
  mapRoadH: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 12,
    opacity: 0.75,
  },
  mapRoadV: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 12,
    opacity: 0.75,
  },
  mapPark: {
    position: 'absolute',
    right: 18,
    bottom: 18,
    width: 120,
    height: 70,
    borderRadius: 16,
    backgroundColor: 'rgba(29, 111, 78, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapParkLabel: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 10,
    color: '#1D6F4E',
  },
  mapHeaderPill: {
    position: 'absolute',
    top: 12,
    left: 12,
    zIndex: 30,
  },
  mapPin: {
    position: 'absolute',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
  },
  mapPinText: {
    fontFamily: Fonts.sansBold,
    fontSize: 11.5,
  },
  compareFloatingBar: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    maxWidth: 680,
    alignSelf: 'center',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  compareBarTitle: {
    color: '#FAF8F4',
    fontFamily: Fonts.sansBold,
    fontSize: 13.5,
  },
  compareBarSub: {
    color: 'rgba(250,248,244,0.75)',
    fontFamily: Fonts.sans,
    fontSize: 11.5,
  },
  compareClearTxt: {
    color: '#C9A66B',
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
  },
  modalBackdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    alignItems: 'center',
  },
  modalSheet: {
    width: '100%',
    maxWidth: 580,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    padding: 20,
    gap: 18,
  },
  compareSheet: {
    width: '100%',
    maxWidth: 720,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    padding: 20,
    gap: 16,
    maxHeight: '85%',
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
  filterGroup: { gap: 8 },
  filterLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
  filterChips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalFooter: { flexDirection: 'row', gap: 10, marginTop: 4 },
  compareCol: {
    width: 210,
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 14,
    gap: 8,
    alignItems: 'center',
  },
  compareAvatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
  },
  compareName: {
    fontFamily: Fonts.displayBold,
    fontSize: 15,
    textAlign: 'center',
  },
  compareSub: {
    fontFamily: Fonts.sans,
    fontSize: 11.5,
  },
  compareRowItem: {
    width: '100%',
    borderTopWidth: 1,
    paddingTop: 7,
  },
  compareKey: {
    fontFamily: Fonts.sans,
    fontSize: 10.5,
    textTransform: 'uppercase',
  },
  compareVal: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12.5,
    marginTop: 2,
  },
  removeLink: {
    fontFamily: Fonts.sansSemiBold,
    fontSize: 12,
    marginTop: 2,
  },
});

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
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CleanChefCard } from '@/src/components/ui/CleanChefCard';
import {
  Button,
  Chip,
  CleanImage,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

export default function ClientExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string; view?: string }>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const isWide = width >= 740;

  const {
    palette,
    chefs,
    categories,
    favoriteChefIds,
    compareChefIds,
    toggleCompareChef,
    clearCompareChefs,
  } = useDuChef();

  const [query, setQuery] = useState(params.q ?? '');
  const [selectedCategory, setSelectedCategory] = useState(params.category ?? 'all');
  const [viewMode, setViewMode] = useState<'list' | 'map'>(params.view === 'map' ? 'map' : 'list');
  const [maxDistance, setMaxDistance] = useState(10);
  const [maxPrice, setMaxPrice] = useState(300);
  const [minRating, setMinRating] = useState(0);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [compareModal, setCompareModal] = useState(false);
  const [selectedMapChefId, setSelectedMapChefId] = useState<string | null>(null);

  const paramsKey = `${params.q ?? ''}|${params.category ?? ''}|${params.view ?? ''}`;
  const [lastParamsKey, setLastParamsKey] = useState(paramsKey);
  if (paramsKey !== lastParamsKey) {
    setLastParamsKey(paramsKey);
    if (params.q !== undefined) setQuery(params.q);
    if (params.category !== undefined) setSelectedCategory(params.category);
    if (params.view === 'map') setViewMode('map');
  }

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const filteredChefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return approvedChefs.filter((c) => {
      if (selectedCategory !== 'all' && !c.categories.includes(selectedCategory)) return false;
      if (c.distanceKm > maxDistance) return false;
      if (c.startingPrice > maxPrice) return false;
      if (c.rating < minRating) return false;
      if (onlyAvailable && !c.availableToday) return false;
      if (onlyFavorites && !favoriteChefIds.includes(c.id)) return false;
      if (q) {
        const hay = `${c.name} ${c.specialty} ${c.neighborhood} ${c.city} ${c.specialties.join(' ')}`.toLowerCase();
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

  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (maxDistance < 10 ? 1 : 0) +
    (maxPrice < 300 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyFavorites ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setMaxDistance(10);
    setMaxPrice(300);
    setMinRating(0);
    setOnlyAvailable(false);
    setOnlyFavorites(false);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Sticky Search & Filter Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 10, 18),
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.topRow}>
            <View>
              <Text style={[styles.pageTitle, { color: palette.text }]}>Explorar</Text>
              <Text style={[styles.pageSub, { color: palette.textMuted }]}>
                {filteredChefs.length} profissionais disponíveis
              </Text>
            </View>

            <View style={{ flexDirection: 'row', gap: 8 }}>
              <Pressable
                onPress={() => router.push('/find-chef')}
                style={[
                  styles.helperBtn,
                  { backgroundColor: palette.primarySoft, borderColor: palette.primary },
                ]}
              >
                <Ionicons name="sparkles-outline" size={15} color={palette.primary} />
                <Text style={[styles.helperBtnTxt, { color: palette.primary }]}>
                  Encontrar chef
                </Text>
              </Pressable>

              <View style={[styles.viewSeg, { backgroundColor: palette.surfaceSecondary }]}>
                <Pressable
                  onPress={() => setViewMode('list')}
                  style={[
                    styles.viewTab,
                    viewMode === 'list' && { backgroundColor: palette.surface },
                  ]}
                >
                  <Ionicons
                    name="list"
                    size={16}
                    color={viewMode === 'list' ? palette.primary : palette.textMuted}
                  />
                </Pressable>
                <Pressable
                  onPress={() => setViewMode('map')}
                  style={[
                    styles.viewTab,
                    viewMode === 'map' && { backgroundColor: palette.surface },
                  ]}
                >
                  <Ionicons
                    name="map"
                    size={16}
                    color={viewMode === 'map' ? palette.primary : palette.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.searchRow}>
            <View
              style={[
                styles.searchWrap,
                { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
              ]}
            >
              <Ionicons name="search-outline" size={18} color={palette.textMuted} />
              <TextInput
                value={query}
                onChangeText={setQuery}
                placeholder="Nome, especialidade ou bairro..."
                placeholderTextColor={palette.textMuted}
                style={[styles.searchInput, { color: palette.text }]}
              />
              {query ? (
                <Pressable onPress={() => setQuery('')} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={palette.textMuted} />
                </Pressable>
              ) : null}
            </View>

            <Pressable
              onPress={() => setFilterModal(true)}
              accessibilityLabel="Abrir filtros"
              style={[
                styles.filterBtn,
                {
                  backgroundColor: activeFiltersCount > 0 ? palette.primary : palette.surfaceSecondary,
                  borderColor: activeFiltersCount > 0 ? palette.primary : palette.border,
                },
              ]}
            >
              <Ionicons
                name="options-outline"
                size={19}
                color={activeFiltersCount > 0 ? palette.primaryText : palette.text}
              />
              {activeFiltersCount > 0 ? (
                <Text style={[styles.filterCount, { color: palette.primaryText }]}>
                  {activeFiltersCount}
                </Text>
              ) : null}
            </Pressable>
          </View>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsRow}>
            <Chip label="Todos" selected={selectedCategory === 'all'} onPress={() => setSelectedCategory('all')} />
            <Chip
              label="Favoritos"
              icon="heart-outline"
              selected={onlyFavorites}
              onPress={() => setOnlyFavorites((v) => !v)}
            />
            <Chip
              label="Disponível hoje"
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

      {viewMode === 'list' ? (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            {filteredChefs.length === 0 ? (
              <EmptyState
                icon="search-outline"
                title="Nenhum profissional encontrado"
                description="Ajuste os filtros de distância, preço ou especialidade para ver mais opções."
                actionLabel="Limpar filtros"
                onAction={resetFilters}
              />
            ) : (
              <View style={[styles.grid, isWide && styles.gridWide]}>
                {filteredChefs.map((chef) => (
                  <View key={chef.id} style={isWide ? styles.gridCell : undefined}>
                    <CleanChefCard
                      chef={chef}
                      showCompare
                      onPress={() => router.push(`/chef/${chef.id}`)}
                    />
                  </View>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            {/* Clean Apple-Maps-style Demonstrative Map */}
            <View
              style={[
                styles.mapBox,
                {
                  backgroundColor: palette.mode === 'dark' ? '#17201C' : '#EEF2F0',
                  borderColor: palette.border,
                },
              ]}
            >
              <View style={[styles.roadH, { top: '32%', backgroundColor: palette.surface }]} />
              <View style={[styles.roadH, { top: '66%', backgroundColor: palette.surface }]} />
              <View style={[styles.roadV, { left: '36%', backgroundColor: palette.surface }]} />
              <View style={[styles.roadV, { left: '70%', backgroundColor: palette.surface }]} />

              <View style={styles.mapTag}>
                <StatusPill label="Mapa demonstrativo · Toque nos valores" tone="neutral" />
              </View>

              {filteredChefs.slice(0, 16).map((chef) => {
                const active = selectedMapChef?.id === chef.id;
                return (
                  <Pressable
                    key={chef.id}
                    onPress={() => setSelectedMapChefId(chef.id)}
                    style={[
                      styles.mapPin,
                      {
                        left: `${Math.min(82, Math.max(8, chef.mapX))}%`,
                        top: `${Math.min(82, Math.max(18, chef.mapY))}%`,
                        backgroundColor: active ? palette.primary : palette.surface,
                        borderColor: active ? palette.primary : palette.borderStrong,
                        zIndex: active ? 20 : 5,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.mapPinTxt,
                        { color: active ? palette.primaryText : palette.text },
                      ]}
                    >
                      {formatBRL(chef.startingPrice)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {selectedMapChef ? (
              <CleanChefCard
                chef={selectedMapChef}
                showCompare
                onPress={() => router.push(`/chef/${selectedMapChef.id}`)}
              />
            ) : (
              <EmptyState
                icon="map-outline"
                title="Sem profissionais nesta seleção"
                description="Limpe os filtros para visualizar profissionais no mapa."
                actionLabel="Limpar filtros"
                onAction={resetFilters}
              />
            )}
          </View>
        </ScrollView>
      )}

      {/* Compare Floating Bar */}
      {compareChefIds.length > 0 ? (
        <View
          style={[
            styles.compareBar,
            { backgroundColor: palette.text, borderColor: palette.border },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.compareBarTitle, { color: palette.background }]}>
              {compareChefIds.length} chef{compareChefIds.length > 1 ? 's' : ''} selecionado{compareChefIds.length > 1 ? 's' : ''}
            </Text>
            <Text style={styles.compareBarSub} numberOfLines={1}>
              {comparedChefs.map((c) => c.name).join(' · ')}
            </Text>
          </View>
          <Pressable onPress={clearCompareChefs} hitSlop={8}>
            <Text style={styles.compareClear}>Limpar</Text>
          </Pressable>
          <Button label="Comparar" size="sm" onPress={() => setCompareModal(true)} />
        </View>
      ) : null}

      {/* Filters Modal */}
      <Modal visible={filterModal} transparent animationType="slide" onRequestClose={() => setFilterModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Filtros</Text>
              <Pressable onPress={() => setFilterModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>

            <View style={styles.filterBlock}>
              <Text style={[styles.filterLbl, { color: palette.text }]}>Distância máxima</Text>
              <View style={styles.wrapRow}>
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

            <View style={styles.filterBlock}>
              <Text style={[styles.filterLbl, { color: palette.text }]}>Preço por pessoa</Text>
              <View style={styles.wrapRow}>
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

            <View style={styles.filterBlock}>
              <Text style={[styles.filterLbl, { color: palette.text }]}>Avaliação mínima</Text>
              <View style={styles.wrapRow}>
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
              <Button label="Limpar" variant="outline" onPress={resetFilters} style={{ flex: 1 }} />
              <Button
                label={`Mostrar ${filteredChefs.length}`}
                onPress={() => setFilterModal(false)}
                style={{ flex: 2 }}
              />
            </View>
          </View>
        </View>
      </Modal>

      {/* Compare Modal */}
      <Modal visible={compareModal} transparent animationType="slide" onRequestClose={() => setCompareModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.compareSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Comparar profissionais</Text>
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
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border },
                  ]}
                >
                  <CleanImage uri={chef.avatar} style={styles.compareAvatar} />
                  <Text style={[styles.compareName, { color: palette.text }]} numberOfLines={2}>
                    {chef.name}
                  </Text>
                  <Text style={[styles.compareSpec, { color: palette.textSecondary }]} numberOfLines={2}>
                    {chef.specialty}
                  </Text>
                  <View style={[styles.compareLine, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Preço inicial</Text>
                    <Text style={[styles.compareVal, { color: palette.primary }]}>
                      {formatBRL(chef.startingPrice)}/p
                    </Text>
                  </View>
                  <View style={[styles.compareLine, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Avaliação</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>
                      ★ {chef.rating.toFixed(2)} ({chef.reviewCount})
                    </Text>
                  </View>
                  <View style={[styles.compareLine, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Distância</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>
                      {chef.distanceKm} km
                    </Text>
                  </View>
                  <Button
                    label="Contratar"
                    size="sm"
                    fullWidth
                    onPress={() => {
                      setCompareModal(false);
                      router.push({ pathname: '/booking/new', params: { chefId: chef.id } });
                    }}
                  />
                  <Pressable onPress={() => toggleCompareChef(chef.id)}>
                    <Text style={[styles.removeTxt, { color: palette.danger }]}>Remover</Text>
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
  header: { borderBottomWidth: 1, paddingHorizontal: 16, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 980, gap: 12 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 },
  pageTitle: { fontFamily: Fonts.bold, fontSize: 24 },
  pageSub: { fontFamily: Fonts.regular, fontSize: 13.5 },
  helperBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
  },
  helperBtnTxt: { fontFamily: Fonts.semiBold, fontSize: 13 },
  viewSeg: { flexDirection: 'row', padding: 3, borderRadius: Radii.md, gap: 2 },
  viewTab: { paddingHorizontal: 10, paddingVertical: 7, borderRadius: Radii.sm },
  searchRow: { flexDirection: 'row', gap: 8 },
  searchWrap: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 15 },
  filterBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  filterCount: { fontFamily: Fonts.bold, fontSize: 13 },
  chipsRow: { gap: 8, paddingRight: 16 },
  scroll: { padding: 16, paddingBottom: 100, alignItems: 'center' },
  container: { width: '100%', maxWidth: 980, gap: 16 },
  grid: { gap: 18 },
  gridWide: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 },
  gridCell: { width: '48.5%' },
  mapBox: { height: 340, borderRadius: Radii.lg, borderWidth: 1, overflow: 'hidden', position: 'relative' },
  roadH: { position: 'absolute', left: 0, right: 0, height: 10 },
  roadV: { position: 'absolute', top: 0, bottom: 0, width: 10 },
  mapTag: { position: 'absolute', top: 12, left: 12, zIndex: 30 },
  mapPin: {
    position: 'absolute',
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1.5,
  },
  mapPinTxt: { fontFamily: Fonts.bold, fontSize: 12.5 },
  compareBar: {
    position: 'absolute',
    bottom: 14,
    left: 16,
    right: 16,
    maxWidth: 640,
    alignSelf: 'center',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  compareBarTitle: { fontFamily: Fonts.bold, fontSize: 14 },
  compareBarSub: { color: '#9CA3AF', fontFamily: Fonts.regular, fontSize: 12.5 },
  compareClear: { color: '#86EFAC', fontFamily: Fonts.semiBold, fontSize: 13 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  modalSheet: { width: '100%', maxWidth: 560, borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 18 },
  compareSheet: { width: '100%', maxWidth: 700, borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 16 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 19 },
  filterBlock: { gap: 8 },
  filterLbl: { fontFamily: Fonts.semiBold, fontSize: 14 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  modalFooter: { flexDirection: 'row', gap: 10 },
  compareCol: { width: 200, borderRadius: Radii.lg, borderWidth: 1, padding: 14, gap: 8, alignItems: 'center' },
  compareAvatar: { width: 58, height: 58, borderRadius: 29 },
  compareName: { fontFamily: Fonts.bold, fontSize: 15, textAlign: 'center' },
  compareSpec: { fontFamily: Fonts.regular, fontSize: 12.5, textAlign: 'center' },
  compareLine: { width: '100%', borderTopWidth: 1, paddingTop: 6 },
  compareKey: { fontFamily: Fonts.regular, fontSize: 12 },
  compareVal: { fontFamily: Fonts.bold, fontSize: 13.5 },
  removeTxt: { fontFamily: Fonts.semiBold, fontSize: 13, marginTop: 2 },
});

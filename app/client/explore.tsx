import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
  Chip,
  CleanImage,
  EmptyState,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { ResponsiveGrid, SectionCard } from '@/src/components/ui/Layout';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Layout, Radii } from '@/src/theme/tokens';

const SEARCH_HISTORY_KEY = '@duchef_v35_search_history';
const DIETARY_FILTERS = ['Sem Glúten', 'Sem Lactose', 'Vegetariano', 'Vegano', 'Frutos do Mar'];
const POPULAR_SEARCHES = ['Churrasco', 'Massas', 'Sushi', 'Confeitaria', 'Jantar romântico', 'Marmitas'];

type SortMode = 'relevance' | 'rating' | 'price_asc' | 'price_desc' | 'distance';
type ViewMode = 'list' | 'map';

export default function ClientExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string; view?: string }>();
  const insets = useSafeAreaInsets();
  const { isDesktop, gridColumns, gutter } = useResponsive();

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
  const [viewMode, setViewMode] = useState<ViewMode>(params.view === 'map' ? 'map' : 'list');
  const [sortMode, setSortMode] = useState<SortMode>('relevance');
  const [maxDistance, setMaxDistance] = useState(12);
  const [maxPrice, setMaxPrice] = useState(400);
  const [minRating, setMinRating] = useState(0);
  const [minCapacity, setMinCapacity] = useState(1);
  const [selectedCity, setSelectedCity] = useState('all');
  const [dietaryFilters, setDietaryFilters] = useState<string[]>([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [filterModal, setFilterModal] = useState(false);
  const [compareModal, setCompareModal] = useState(false);
  const [selectedMapChefId, setSelectedMapChefId] = useState<string | null>(null);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(24);

  const paramsKey = `${params.q ?? ''}|${params.category ?? ''}|${params.view ?? ''}`;
  const [lastParamsKey, setLastParamsKey] = useState(paramsKey);
  if (paramsKey !== lastParamsKey) {
    setLastParamsKey(paramsKey);
    if (params.q !== undefined) setQuery(params.q);
    if (params.category !== undefined) setSelectedCategory(params.category);
    if (params.view === 'map') setViewMode('map');
  }

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(SEARCH_HISTORY_KEY)
      .then((raw) => {
        if (!active || !raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) {
          setRecentSearches(parsed.filter((s): s is string => typeof s === 'string').slice(0, 6));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const rememberSearch = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setRecentSearches((prev) => {
      const next = [clean, ...prev.filter((s) => s.toLowerCase() !== clean.toLowerCase())].slice(0, 6);
      AsyncStorage.setItem(SEARCH_HISTORY_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const cities = useMemo(
    () => Array.from(new Set(approvedChefs.map((c) => c.city))).sort(),
    [approvedChefs]
  );

  const filteredChefs = useMemo(() => {
    const q = query.trim().toLowerCase();
    const result = approvedChefs.filter((c) => {
      if (selectedCategory !== 'all' && !c.categories.includes(selectedCategory)) return false;
      if (c.distanceKm > maxDistance) return false;
      if (c.startingPrice > maxPrice) return false;
      if (c.rating < minRating) return false;
      if (c.maxGuests < minCapacity) return false;
      if (selectedCity !== 'all' && c.city !== selectedCity) return false;
      if (onlyAvailable && !c.availableToday) return false;
      if (onlyFavorites && !favoriteChefIds.includes(c.id)) return false;
      if (dietaryFilters.length > 0) {
        const chefTags = new Set([
          ...c.verifiedDietaryTags,
          ...c.menus.flatMap((m) => m.dietaryTags),
        ]);
        if (!dietaryFilters.every((tag) => chefTags.has(tag))) return false;
      }
      if (q) {
        const hay = `${c.name} ${c.specialty} ${c.neighborhood} ${c.city} ${c.specialties.join(' ')} ${c.menus
          .map((m) => `${m.title} ${m.courses.join(' ')}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...result];
    if (sortMode === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sortMode === 'price_asc') sorted.sort((a, b) => a.startingPrice - b.startingPrice);
    else if (sortMode === 'price_desc') sorted.sort((a, b) => b.startingPrice - a.startingPrice);
    else if (sortMode === 'distance') sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    else sorted.sort((a, b) => Number(b.recommended) - Number(a.recommended) || b.rating - a.rating);
    return sorted;
  }, [
    approvedChefs,
    selectedCategory,
    maxDistance,
    maxPrice,
    minRating,
    minCapacity,
    selectedCity,
    onlyAvailable,
    onlyFavorites,
    favoriteChefIds,
    dietaryFilters,
    query,
    sortMode,
  ]);

  const comparedChefs = useMemo(
    () => chefs.filter((c) => compareChefIds.includes(c.id)),
    [chefs, compareChefIds]
  );

  const selectedMapChef =
    filteredChefs.find((c) => c.id === selectedMapChefId) ?? filteredChefs[0] ?? null;

  const activeFiltersCount =
    (selectedCategory !== 'all' ? 1 : 0) +
    (maxDistance < 12 ? 1 : 0) +
    (maxPrice < 400 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (minCapacity > 1 ? 1 : 0) +
    (selectedCity !== 'all' ? 1 : 0) +
    (dietaryFilters.length > 0 ? 1 : 0) +
    (onlyAvailable ? 1 : 0) +
    (onlyFavorites ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setSelectedCategory('all');
    setMaxDistance(12);
    setMaxPrice(400);
    setMinRating(0);
    setMinCapacity(1);
    setSelectedCity('all');
    setDietaryFilters([]);
    setOnlyAvailable(false);
    setOnlyFavorites(false);
    setSortMode('relevance');
  };

  const toggleDietary = (tag: string) => {
    setDietaryFilters((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  const renderFilters = (inModal = false) => (
    <View style={{ gap: 16 }}>
      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Ordenar por</Text>
        <View style={styles.wrapRow}>
          {(
            [
              ['relevance', 'Relevância'],
              ['rating', 'Avaliação'],
              ['price_asc', 'Menor preço'],
              ['price_desc', 'Maior preço'],
              ['distance', 'Distância'],
            ] as [SortMode, string][]
          ).map(([value, label]) => (
            <Chip
              key={value}
              label={label}
              selected={sortMode === value}
              onPress={() => setSortMode(value)}
            />
          ))}
        </View>
      </View>

      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Cidade</Text>
        <View style={styles.wrapRow}>
          <Chip label="Todas" selected={selectedCity === 'all'} onPress={() => setSelectedCity('all')} />
          {cities.slice(0, 8).map((city) => (
            <Chip
              key={city}
              label={city}
              selected={selectedCity === city}
              onPress={() => setSelectedCity(city)}
            />
          ))}
        </View>
      </View>

      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Distância máxima</Text>
        <View style={styles.wrapRow}>
          {[2, 4, 6, 12].map((d) => (
            <Chip
              key={d}
              label={d === 12 ? 'Qualquer' : `Até ${d} km`}
              selected={maxDistance === d}
              onPress={() => setMaxDistance(d)}
            />
          ))}
        </View>
      </View>

      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Preço por pessoa</Text>
        <View style={styles.wrapRow}>
          {[100, 140, 180, 400].map((p) => (
            <Chip
              key={p}
              label={p === 400 ? 'Todos' : `Até R$ ${p}`}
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

      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Capacidade mínima</Text>
        <View style={styles.wrapRow}>
          {[1, 6, 10, 20].map((n) => (
            <Chip
              key={n}
              label={n === 1 ? 'Qualquer' : `${n}+ convidados`}
              selected={minCapacity === n}
              onPress={() => setMinCapacity(n)}
            />
          ))}
        </View>
      </View>

      <View style={styles.filterBlock}>
        <Text style={[styles.filterLbl, { color: palette.text }]}>Restrições alimentares</Text>
        <View style={styles.wrapRow}>
          {DIETARY_FILTERS.map((tag) => (
            <Chip
              key={tag}
              label={tag}
              selected={dietaryFilters.includes(tag)}
              onPress={() => toggleDietary(tag)}
            />
          ))}
        </View>
        <Text style={[styles.filterHint, { color: palette.textMuted }]}>
          Filtra apenas tags demonstrativas verificadas no perfil ou cardápio. Confirmação final é
          sempre obrigatória com o chef.
        </Text>
      </View>

      <View style={styles.wrapRow}>
        <Chip
          label="Disponível hoje"
          selected={onlyAvailable}
          onPress={() => setOnlyAvailable((v) => !v)}
        />
        <Chip
          label="Favoritos"
          icon="heart-outline"
          selected={onlyFavorites}
          onPress={() => setOnlyFavorites((v) => !v)}
        />
      </View>

      {inModal ? (
        <View style={styles.modalFooter}>
          <Button label="Limpar" variant="outline" onPress={resetFilters} style={{ flex: 1 }} />
          <Button
            label={`Mostrar ${filteredChefs.length}`}
            onPress={() => setFilterModal(false)}
            style={{ flex: 2 }}
          />
        </View>
      ) : null}
    </View>
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 10, 18),
            paddingHorizontal: gutter,
            backgroundColor: palette.surface,
            borderBottomColor: palette.border,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.topRow}>
            <View style={{ flex: 1, minWidth: 0 }}>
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
                  accessibilityLabel="Visualizar em lista"
                  style={[styles.viewTab, viewMode === 'list' && { backgroundColor: palette.surface }]}
                >
                  <Ionicons name="list" size={16} color={viewMode === 'list' ? palette.primary : palette.textMuted} />
                </Pressable>
                <Pressable
                  onPress={() => setViewMode('map')}
                  accessibilityLabel="Visualizar no mapa"
                  style={[styles.viewTab, viewMode === 'map' && { backgroundColor: palette.surface }]}
                >
                  <Ionicons name="map" size={16} color={viewMode === 'map' ? palette.primary : palette.textMuted} />
                </Pressable>
              </View>
            </View>
          </View>

          <View style={styles.searchRow}>
            <View style={{ flex: 1, gap: 6 }}>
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
                  onFocus={() => setSuggestionsOpen(true)}
                  onSubmitEditing={() => {
                    rememberSearch(query);
                    setSuggestionsOpen(false);
                  }}
                  returnKeyType="search"
                  placeholder="Nome, especialidade, prato ou bairro..."
                  placeholderTextColor={palette.textMuted}
                  style={[styles.searchInput, { color: palette.text }]}
                />
                {query ? (
                  <Pressable onPress={() => setQuery('')} hitSlop={8}>
                    <Ionicons name="close-circle" size={18} color={palette.textMuted} />
                  </Pressable>
                ) : null}
              </View>

              {suggestionsOpen ? (
                <View
                  style={[
                    styles.suggestions,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  {recentSearches.length > 0 ? (
                    <View style={{ gap: 6 }}>
                      <Text style={[styles.suggestLabel, { color: palette.textMuted }]}>Buscas recentes</Text>
                      <View style={styles.wrapRow}>
                        {recentSearches.map((term) => (
                          <Chip
                            key={term}
                            label={term}
                            icon="time-outline"
                            onPress={() => {
                              setQuery(term);
                              setSuggestionsOpen(false);
                            }}
                          />
                        ))}
                      </View>
                    </View>
                  ) : null}
                  <View style={{ gap: 6 }}>
                    <Text style={[styles.suggestLabel, { color: palette.textMuted }]}>Sugestões</Text>
                    <View style={styles.wrapRow}>
                      {POPULAR_SEARCHES.map((term) => (
                        <Chip
                          key={term}
                          label={term}
                          onPress={() => {
                            setQuery(term);
                            rememberSearch(term);
                            setSuggestionsOpen(false);
                          }}
                        />
                      ))}
                    </View>
                  </View>
                  <Pressable onPress={() => setSuggestionsOpen(false)} hitSlop={6}>
                    <Text style={[styles.suggestClose, { color: palette.primary }]}>Fechar sugestões</Text>
                  </Pressable>
                </View>
              ) : null}
            </View>

            {!isDesktop ? (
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
            ) : null}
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
                  onPress={() => setSelectedCategory((prev) => (prev === cat.id ? 'all' : cat.id))}
                />
              ))}
          </ScrollView>
        </View>
      </View>

      <View style={{ flex: 1, flexDirection: isDesktop ? 'row' : 'column' }}>
        {isDesktop ? (
          <ScrollView
            style={{
              width: 286,
              flexGrow: 0,
              borderRightWidth: 1,
              borderRightColor: palette.border,
            }}
            contentContainerStyle={{ padding: 16, gap: 12 }}
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.railHeader}>
              <Text style={[styles.railTitle, { color: palette.text }]}>Filtros</Text>
              <Pressable onPress={resetFilters} hitSlop={6}>
                <Text style={[styles.railReset, { color: palette.primary }]}>Limpar</Text>
              </Pressable>
            </View>
            {renderFilters()}
          </ScrollView>
        ) : null}

        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
          <View style={styles.container}>
            {viewMode === 'list' ? (
              filteredChefs.length === 0 ? (
                <EmptyState
                  icon="search-outline"
                  title="Nenhum profissional encontrado"
                  description="Ajuste os filtros de distância, preço ou especialidade para ver mais opções."
                  actionLabel="Limpar filtros"
                  onAction={resetFilters}
                />
              ) : (
                <>
                  <ResponsiveGrid columns={gridColumns} gap={16}>
                    {filteredChefs.slice(0, visibleCount).map((chef) => (
                      <CleanChefCard
                        key={chef.id}
                        chef={chef}
                        showCompare
                        onPress={() => router.push(`/chef/${chef.id}`)}
                      />
                    ))}
                  </ResponsiveGrid>
                  {filteredChefs.length > visibleCount ? (
                    <View style={{ alignItems: 'center', paddingVertical: 8 }}>
                      <Button
                        label={`Carregar mais (${filteredChefs.length - visibleCount})`}
                        variant="outline"
                        onPress={() => setVisibleCount((count) => count + 24)}
                      />
                    </View>
                  ) : null}
                </>
              )
            ) : (
              <>
                <View
                  style={[
                    styles.mapBox,
                    {
                      backgroundColor: palette.mode === 'dark' ? '#17201C' : '#EEF2F0',
                      borderColor: palette.border,
                    },
                    isDesktop && { height: 520 },
                  ]}
                >
                  <View style={[styles.roadH, { top: '32%', backgroundColor: palette.surface }]} />
                  <View style={[styles.roadH, { top: '66%', backgroundColor: palette.surface }]} />
                  <View style={[styles.roadV, { left: '36%', backgroundColor: palette.surface }]} />
                  <View style={[styles.roadV, { left: '70%', backgroundColor: palette.surface }]} />

                  <View style={styles.mapTag}>
                    <StatusPill label="Mapa ilustrativo · Toque nos valores" tone="neutral" />
                  </View>

                  {filteredChefs.slice(0, 24).map((chef) => {
                    const active = selectedMapChef?.id === chef.id;
                    return (
                      <Pressable
                        key={chef.id}
                        onPress={() => setSelectedMapChefId(chef.id)}
                        style={[
                          styles.mapPin,
                          {
                            left: `${Math.min(84, Math.max(6, chef.mapX))}%`,
                            top: `${Math.min(84, Math.max(16, chef.mapY))}%`,
                            backgroundColor: active ? palette.primary : palette.surface,
                            borderColor: active ? palette.primary : palette.borderStrong,
                            zIndex: active ? 20 : 5,
                          },
                        ]}
                      >
                        <Text style={[styles.mapPinTxt, { color: active ? palette.primaryText : palette.text }]}>
                          {formatBRL(chef.startingPrice)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {selectedMapChef ? (
                  <ResponsiveGrid columns={isDesktop ? 2 : 1} gap={16}>
                    <CleanChefCard
                      chef={selectedMapChef}
                      showCompare
                      onPress={() => router.push(`/chef/${selectedMapChef.id}`)}
                    />
                    <SectionCard title="Resumo da região" icon="localizacao">
                      <Text style={[styles.filterHint, { color: palette.textSecondary }]}>
                        {filteredChefs.length} profissionais atendem os filtros atuais. O mapa é
                        ilustrativo e não representa GPS em tempo real.
                      </Text>
                      <View style={styles.wrapRow}>
                        <StatusPill label={`${selectedMapChef.distanceKm} km`} tone="info" />
                        <StatusPill label={`Até ${selectedMapChef.maxGuests} convidados`} tone="neutral" />
                        <StatusPill label={`${selectedMapChef.reviewCount} avaliações`} tone="success" />
                      </View>
                      <Button
                        label="Ver perfil completo"
                        size="sm"
                        onPress={() => router.push(`/chef/${selectedMapChef.id}`)}
                      />
                    </SectionCard>
                  </ResponsiveGrid>
                ) : (
                  <EmptyState
                    icon="map-outline"
                    title="Sem profissionais nesta seleção"
                    description="Limpe os filtros para visualizar profissionais no mapa."
                    actionLabel="Limpar filtros"
                    onAction={resetFilters}
                  />
                )}
              </>
            )}
          </View>
        </ScrollView>
      </View>

      {compareChefIds.length > 0 ? (
        <View
          style={[
            styles.compareBar,
            { backgroundColor: palette.text, borderColor: palette.border },
          ]}
        >
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[styles.compareBarTitle, { color: palette.background }]}>
              {compareChefIds.length} chef{compareChefIds.length > 1 ? 's' : ''} selecionado
              {compareChefIds.length > 1 ? 's' : ''}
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

      <Modal visible={filterModal} transparent animationType="slide" onRequestClose={() => setFilterModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: palette.text }]}>Filtros</Text>
              <Pressable onPress={() => setFilterModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <ScrollView showsVerticalScrollIndicator={false}>{renderFilters(true)}</ScrollView>
          </View>
        </View>
      </Modal>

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
                    <Text style={[styles.compareVal, { color: palette.text }]}>{chef.distanceKm} km</Text>
                  </View>
                  <View style={[styles.compareLine, { borderTopColor: palette.border }]}>
                    <Text style={[styles.compareKey, { color: palette.textMuted }]}>Capacidade</Text>
                    <Text style={[styles.compareVal, { color: palette.text }]}>
                      até {chef.maxGuests}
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
  header: { borderBottomWidth: 1, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: Layout.maxContent, gap: 12 },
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
  searchRow: { flexDirection: 'row', gap: 8, alignItems: 'flex-start' },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 13,
    height: 46,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  searchInput: { flex: 1, fontFamily: Fonts.regular, fontSize: 15 },
  suggestions: {
    borderWidth: 1,
    borderRadius: Radii.md,
    padding: 12,
    gap: 10,
  },
  suggestLabel: { fontFamily: Fonts.semiBold, fontSize: 11.5, textTransform: 'uppercase', letterSpacing: 0.6 },
  suggestClose: { fontFamily: Fonts.semiBold, fontSize: 12.5 },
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
  railHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  railTitle: { fontFamily: Fonts.bold, fontSize: 17 },
  railReset: { fontFamily: Fonts.semiBold, fontSize: 13 },
  scroll: { padding: 16, paddingBottom: 110, alignItems: 'center' },
  container: { width: '100%', maxWidth: Layout.maxContent, gap: 16 },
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
  modalSheet: {
    width: '100%',
    maxWidth: 560,
    maxHeight: '86%',
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    padding: 20,
    gap: 18,
  },
  compareSheet: {
    width: '100%',
    maxWidth: 700,
    borderTopLeftRadius: Radii.xl,
    borderTopRightRadius: Radii.xl,
    borderWidth: 1,
    padding: 20,
    gap: 16,
  },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  modalTitle: { fontFamily: Fonts.bold, fontSize: 19 },
  filterBlock: { gap: 8 },
  filterLbl: { fontFamily: Fonts.semiBold, fontSize: 14 },
  filterHint: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 18 },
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

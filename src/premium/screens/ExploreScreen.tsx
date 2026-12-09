import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useDuChef } from '@/src/store/DuChefContext';
import {
  PremiumButton,
  PremiumChefCard,
  PremiumPressable,
  PremiumScreen,
  PremiumSearch,
  PremiumSheet,
  usePremiumLayout,
  usePremiumTheme,
} from '../components';
import { PremiumRadius, PremiumShadow, PremiumType } from '../tokens';

const DIETARY = ['Sem Glúten', 'Sem Lactose', 'Vegetariano', 'Vegano', 'Frutos do Mar'];
const HISTORY_KEY = '@duchef_v35_search_history';
type SortMode = 'relevance' | 'rating' | 'price_asc' | 'price_desc' | 'distance';
type ViewMode = 'list' | 'map';

export function PremiumExploreScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ q?: string; category?: string; view?: string }>();
  const theme = usePremiumTheme();
  const { isDesktop, isTablet } = usePremiumLayout();
  const {
    chefs,
    categories,
    favoriteChefIds,
    compareChefIds,
    toggleCompareChef,
    clearCompareChefs,
  } = useDuChef();

  const [query, setQuery] = useState(params.q ?? '');
  const [category, setCategory] = useState(params.category ?? 'all');
  const [sort, setSort] = useState<SortMode>('relevance');
  const [viewMode, setViewMode] = useState<ViewMode>(params.view === 'map' ? 'map' : 'list');
  const [maxPrice, setMaxPrice] = useState(400);
  const [maxDistance, setMaxDistance] = useState(12);
  const [minRating, setMinRating] = useState(0);
  const [dietary, setDietary] = useState<string[]>([]);
  const [availableOnly, setAvailableOnly] = useState(false);
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [selectedPin, setSelectedPin] = useState<string | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(HISTORY_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as unknown;
        if (Array.isArray(parsed)) setHistory(parsed.filter((item): item is string => typeof item === 'string').slice(0, 5));
      })
      .catch(() => {});
  }, []);

  const remember = (term: string) => {
    const clean = term.trim();
    if (clean.length < 2) return;
    setHistory((prev) => {
      const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())].slice(0, 5);
      AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  const approved = useMemo(() => chefs.filter((chef) => chef.approvalStatus === 'approved'), [chefs]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    const filtered = approved.filter((chef) => {
      if (category !== 'all' && !chef.categories.includes(category)) return false;
      if (chef.startingPrice > maxPrice) return false;
      if (chef.distanceKm > maxDistance) return false;
      if (chef.rating < minRating) return false;
      if (availableOnly && !chef.availableToday) return false;
      if (favoritesOnly && !favoriteChefIds.includes(chef.id)) return false;
      if (dietary.length > 0) {
        const tags = new Set([...chef.verifiedDietaryTags, ...chef.menus.flatMap((menu) => menu.dietaryTags)]);
        if (!dietary.every((tag) => tags.has(tag))) return false;
      }
      if (term) {
        const hay = `${chef.name} ${chef.specialty} ${chef.city} ${chef.neighborhood} ${chef.specialties.join(' ')} ${chef.menus
          .map((menu) => `${menu.title} ${menu.courses.join(' ')}`)
          .join(' ')}`.toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
    const sorted = [...filtered];
    if (sort === 'rating') sorted.sort((a, b) => b.rating - a.rating);
    else if (sort === 'price_asc') sorted.sort((a, b) => a.startingPrice - b.startingPrice);
    else if (sort === 'price_desc') sorted.sort((a, b) => b.startingPrice - a.startingPrice);
    else if (sort === 'distance') sorted.sort((a, b) => a.distanceKm - b.distanceKm);
    else sorted.sort((a, b) => Number(b.recommended) - Number(a.recommended) || b.rating - a.rating);
    return sorted;
  }, [approved, category, maxPrice, maxDistance, minRating, availableOnly, favoritesOnly, favoriteChefIds, dietary, query, sort]);

  const activeFilterCount =
    Number(maxPrice < 400) + Number(maxDistance < 12) + Number(minRating > 0) + Number(dietary.length > 0) + Number(availableOnly) + Number(favoritesOnly);
  const columns = isDesktop ? 3 : isTablet ? 2 : 1;
  const selectedCategoryName = categories.find((item) => item.id === category)?.name;

  return (
    <>
      <PremiumScreen contentContainerStyle={{ gap: 18 }}>
        <View style={styles.headingRow}>
          <View style={{ flex: 1, gap: 4 }}>
            <Text style={[styles.kicker, { color: theme.gold }]}>DESCOBRIR</Text>
            <Text style={[styles.title, { color: theme.text }]}>Explorar</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {results.length} profissionais disponíveis para você
            </Text>
          </View>
          <PremiumPressable
            onPress={() => router.push('/client')}
            label="Voltar para início"
            style={[styles.backButton, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}
          >
            <Ionicons name="close" size={19} color={theme.text} />
          </PremiumPressable>
        </View>

        <PremiumSearch
          value={query}
          onChangeText={setQuery}
          onSubmit={() => remember(query)}
          placeholder="Buscar por chef, cozinha ou prato"
          right={
            <PremiumPressable onPress={() => setFiltersOpen(true)} label="Abrir filtros">
              <View style={[styles.filterButton, { backgroundColor: theme.primary }]}>
                <Ionicons name="options-outline" size={17} color={theme.primaryText} />
                {activeFilterCount > 0 ? (
                  <View style={[styles.filterCount, { backgroundColor: theme.gold }]}>
                    <Text style={styles.filterCountText}>{activeFilterCount}</Text>
                  </View>
                ) : null}
              </View>
            </PremiumPressable>
          }
        />

        {history.length > 0 && !query ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
            <Text style={[styles.historyLabel, { color: theme.textMuted }]}>Recentes</Text>
            {history.map((term) => (
              <PremiumPressable key={term} onPress={() => setQuery(term)} label={`Buscar ${term}`}>
                <View style={[styles.softChip, { backgroundColor: theme.surfaceMuted }]}>
                  <Ionicons name="time-outline" size={13} color={theme.textMuted} />
                  <Text style={[styles.softChipText, { color: theme.textSecondary }]}>{term}</Text>
                </View>
              </PremiumPressable>
            ))}
          </ScrollView>
        ) : null}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRail}>
          <PremiumPressable onPress={() => setCategory('all')} label="Todas as categorias">
            <View style={[styles.chip, { backgroundColor: category === 'all' ? theme.primary : theme.surfaceElevated, borderColor: category === 'all' ? theme.primary : theme.border }]}>
              <Text style={[styles.chipText, { color: category === 'all' ? theme.primaryText : theme.text }]}>Tudo</Text>
            </View>
          </PremiumPressable>
          {categories.filter((item) => item.active).slice(0, 12).map((item) => (
            <PremiumPressable key={item.id} onPress={() => setCategory(item.id)} label={`Categoria ${item.name}`}>
              <View style={[styles.chip, { backgroundColor: category === item.id ? theme.primary : theme.surfaceElevated, borderColor: category === item.id ? theme.primary : theme.border }]}>
                <Text style={[styles.chipText, { color: category === item.id ? theme.primaryText : theme.text }]}>{item.shortName}</Text>
              </View>
            </PremiumPressable>
          ))}
        </ScrollView>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.quickFilterRail}>
          <QuickChip label="Até R$ 100" active={maxPrice <= 100} onPress={() => setMaxPrice(maxPrice <= 100 ? 400 : 100)} />
          <QuickChip label="Sem Glúten" active={dietary.includes('Sem Glúten')} onPress={() => setDietary((prev) => prev.includes('Sem Glúten') ? prev.filter((item) => item !== 'Sem Glúten') : [...prev, 'Sem Glúten'])} />
          <QuickChip label="Menor preço" active={sort === 'price_asc'} onPress={() => setSort(sort === 'price_asc' ? 'relevance' : 'price_asc')} />
          <QuickChip label="Hoje" active={availableOnly} onPress={() => setAvailableOnly((value) => !value)} />
          <QuickChip label="Favoritos" active={favoritesOnly} onPress={() => setFavoritesOnly((value) => !value)} />
        </ScrollView>

        <View style={styles.resultsHeader}>
          <Text style={[styles.resultLabel, { color: theme.textSecondary }]}>
            {selectedCategoryName ? `${selectedCategoryName} · ` : ''}
            {viewMode === 'map' ? 'Mapa ilustrativo' : `${results.length} resultados`}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            {compareChefIds.length > 0 ? (
              <PremiumPressable onPress={() => setCompareOpen(true)} label="Comparar profissionais">
                <View style={[styles.compareButton, { backgroundColor: theme.primarySoft }]}>
                  <Ionicons name="git-compare-outline" size={15} color={theme.primary} />
                  <Text style={[styles.compareText, { color: theme.primary }]}>Comparar {compareChefIds.length}</Text>
                </View>
              </PremiumPressable>
            ) : null}
            <PremiumPressable
              onPress={() => setViewMode(viewMode === 'list' ? 'map' : 'list')}
              label={viewMode === 'list' ? 'Visualizar no mapa' : 'Visualizar em lista'}
            >
              <View style={[styles.viewToggle, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                <Ionicons name={viewMode === 'list' ? 'map-outline' : 'list-outline'} size={18} color={theme.text} />
              </View>
            </PremiumPressable>
          </View>
        </View>

        {viewMode === 'map' ? (
          <View style={[styles.map, { backgroundColor: theme.surfaceMuted, borderColor: theme.border }]}>
            <View style={styles.mapGrid} />
            {results.slice(0, 18).map((chef, index) => {
              const left = `${12 + ((index * 23) % 74)}%` as const;
              const top = `${14 + ((index * 31) % 62)}%` as const;
              return (
                <PremiumPressable
                  key={chef.id}
                  onPress={() => setSelectedPin(chef.id)}
                  label={`${chef.name} no mapa demonstrativo`}
                  style={[styles.mapPinWrap, { left, top }] as never}
                >
                  <View style={[styles.mapPin, { backgroundColor: selectedPin === chef.id ? theme.primary : theme.surfaceElevated }]}>
                    <Text style={[styles.mapPinText, { color: selectedPin === chef.id ? theme.primaryText : theme.primary }]}>
                      {formatPrice(chef.startingPrice)}
                    </Text>
                  </View>
                </PremiumPressable>
              );
            })}
            <View style={[styles.mapCaption, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
              <Ionicons name="map-outline" size={15} color={theme.primary} />
              <Text style={[styles.mapCaptionText, { color: theme.textSecondary }]}>Mapa ilustrativo · Toque nos valores</Text>
            </View>
            {selectedPin ? (
              <View style={[styles.mapCard, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                {(() => {
                  const chef = results.find((item) => item.id === selectedPin);
                  if (!chef) return null;
                  return (
                    <>
                      <Text style={[styles.mapChefName, { color: theme.text }]}>{chef.name}</Text>
                      <Text style={[styles.mapChefMeta, { color: theme.textSecondary }]}>{chef.specialty} · {chef.distanceKm.toFixed(1)} km</Text>
                      <PremiumButton label="Ver perfil" onPress={() => router.push(`/chef/${chef.id}`)} style={{ marginTop: 8, minHeight: 42 }} />
                    </>
                  );
                })()}
              </View>
            ) : null}
          </View>
        ) : results.length === 0 ? (
          <View style={[styles.empty, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
            <View style={[styles.emptyIcon, { backgroundColor: theme.primarySoft }]}>
              <Ionicons name="search-outline" size={26} color={theme.primary} />
            </View>
            <Text style={[styles.emptyTitle, { color: theme.text }]}>Nenhum profissional encontrado</Text>
            <Text style={[styles.emptyBody, { color: theme.textSecondary }]}>Ajuste os filtros ou tente outro termo.</Text>
            <PremiumButton label="Limpar filtros" variant="secondary" onPress={() => {
              setMaxPrice(400); setMaxDistance(12); setMinRating(0); setDietary([]); setAvailableOnly(false); setFavoritesOnly(false); setCategory('all'); setQuery('');
            }} />
          </View>
        ) : (
          <View style={[styles.resultsGrid, columns > 1 && { flexDirection: 'row', flexWrap: 'wrap' }]}>
            {results.map((chef) => (
              <View key={chef.id} style={{ width: columns === 1 ? '100%' : `${100 / columns}%`, paddingRight: columns > 1 ? 12 : 0, marginBottom: 12 }}>
                {columns === 1 ? (
                  <PremiumChefCard chef={chef} variant="list" onPress={() => router.push(`/chef/${chef.id}`)} />
                ) : (
                  <PremiumChefCard chef={chef} variant="grid" onPress={() => router.push(`/chef/${chef.id}`)} />
                )}
                <PremiumPressable onPress={() => toggleCompareChef(chef.id)} label={`Comparar ${chef.name}`} style={{ marginTop: 6 }}>
                  <Text style={[styles.compareLink, { color: compareChefIds.includes(chef.id) ? theme.primary : theme.textMuted }]}>
                    {compareChefIds.includes(chef.id) ? 'Selecionado para comparar' : 'Comparar'}
                  </Text>
                </PremiumPressable>
              </View>
            ))}
          </View>
        )}
      </PremiumScreen>

      <PremiumSheet visible={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtros">
        <FilterBlock title="Preço máximo" value={`R$ ${maxPrice}`}>
          {[100, 150, 250, 400].map((value) => (
            <FilterChip key={value} label={`Até R$ ${value}`} active={maxPrice === value} onPress={() => setMaxPrice(value)} />
          ))}
        </FilterBlock>
        <FilterBlock title="Distância" value={`${maxDistance} km`}>
          {[5, 10, 12, 20].map((value) => (
            <FilterChip key={value} label={`${value} km`} active={maxDistance === value} onPress={() => setMaxDistance(value)} />
          ))}
        </FilterBlock>
        <FilterBlock title="Avaliação">
          {[0, 4.5, 4.8, 4.9].map((value) => (
            <FilterChip key={value} label={value === 0 ? 'Todas' : `${value}+`} active={minRating === value} onPress={() => setMinRating(value)} />
          ))}
        </FilterBlock>
        <FilterBlock title="Restrições">
          {DIETARY.map((item) => (
            <FilterChip key={item} label={item} active={dietary.includes(item)} onPress={() => setDietary((prev) => prev.includes(item) ? prev.filter((tag) => tag !== item) : [...prev, item])} />
          ))}
        </FilterBlock>
        <FilterBlock title="Disponibilidade">
          <FilterChip label="Hoje" active={availableOnly} onPress={() => setAvailableOnly((value) => !value)} />
          <FilterChip label="Favoritos" active={favoritesOnly} onPress={() => setFavoritesOnly((value) => !value)} />
        </FilterBlock>
        <FilterBlock title="Ordenar">
          {([['relevance', 'Relevância'], ['rating', 'Melhor avaliação'], ['price_asc', 'Menor preço'], ['distance', 'Mais perto']] as const).map(([value, label]) => (
            <FilterChip key={value} label={label} active={sort === value} onPress={() => setSort(value)} />
          ))}
        </FilterBlock>
        <PremiumButton label="Aplicar filtros" onPress={() => setFiltersOpen(false)} style={{ marginTop: 12 }} />
      </PremiumSheet>

      <PremiumSheet visible={compareOpen} onClose={() => setCompareOpen(false)} title="Comparar profissionais">
        <View style={{ gap: 10 }}>
          {compareChefIds.map((id) => {
            const chef = approved.find((item) => item.id === id);
            if (!chef) return null;
            return (
              <View key={id} style={[styles.compareRow, { backgroundColor: theme.surfaceElevated, borderColor: theme.border }]}>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.compareName, { color: theme.text }]}>{chef.name}</Text>
                  <Text style={[styles.compareMeta, { color: theme.textSecondary }]}>{chef.specialty}</Text>
                </View>
                <Text style={[styles.compareValue, { color: theme.text }]}>★ {chef.rating.toFixed(2)}</Text>
                <Text style={[styles.compareValue, { color: theme.primary }]}>{formatPrice(chef.startingPrice)}</Text>
              </View>
            );
          })}
        </View>
        <PremiumButton label="Limpar comparação" variant="secondary" onPress={() => { clearCompareChefs(); setCompareOpen(false); }} style={{ marginTop: 12 }} />
      </PremiumSheet>
    </>
  );
}

function QuickChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = usePremiumTheme();
  return (
    <PremiumPressable onPress={onPress} label={label}>
      <View style={[styles.quickChip, { backgroundColor: active ? theme.primary : theme.surfaceElevated, borderColor: active ? theme.primary : theme.border }]}>
        <Text style={[styles.quickChipText, { color: active ? theme.primaryText : theme.textSecondary }]}>{label}</Text>
      </View>
    </PremiumPressable>
  );
}

function FilterBlock({ title, value, children }: { title: string; value?: string; children: React.ReactNode }) {
  const theme = usePremiumTheme();
  return (
    <View style={{ gap: 8, marginBottom: 18 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Text style={[styles.filterTitle, { color: theme.text }]}>{title}</Text>
        {value ? <Text style={[styles.filterValue, { color: theme.textMuted }]}>{value}</Text> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 7 }}>{children}</View>
    </View>
  );
}

function FilterChip({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) {
  const theme = usePremiumTheme();
  return (
    <PremiumPressable onPress={onPress} label={label}>
      <View style={[styles.filterChip, { backgroundColor: active ? theme.primary : theme.surfaceElevated, borderColor: active ? theme.primary : theme.border }]}>
        <Text style={[styles.filterChipText, { color: active ? theme.primaryText : theme.textSecondary }]}>{label}</Text>
      </View>
    </PremiumPressable>
  );
}

function formatPrice(value: number) {
  return `R$ ${Math.round(value)}`;
}

const styles = StyleSheet.create({
  headingRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  kicker: { ...PremiumType.kicker, fontSize: 9.5 },
  title: { ...PremiumType.h1, fontSize: 31 },
  subtitle: { ...PremiumType.subhead },
  backButton: { width: 44, height: 44, borderRadius: 22, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  filterButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  filterCount: { position: 'absolute', top: -3, right: -3, minWidth: 16, height: 16, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  filterCountText: { ...PremiumType.caption, color: '#111713', fontSize: 9, fontWeight: '700' },
  chipRail: { gap: 8, alignItems: 'center', paddingRight: 20 },
  quickFilterRail: { gap: 7, paddingRight: 20 },
  historyLabel: { ...PremiumType.caption, marginRight: 2 },
  softChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, paddingVertical: 7, borderRadius: PremiumRadius.pill },
  softChipText: { ...PremiumType.caption },
  chip: { paddingHorizontal: 13, paddingVertical: 8, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth },
  chipText: { ...PremiumType.caption, fontWeight: '600' },
  quickChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth },
  quickChipText: { ...PremiumType.caption, fontWeight: '600' },
  resultsHeader: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  resultLabel: { ...PremiumType.caption, flex: 1 },
  compareButton: { flexDirection: 'row', alignItems: 'center', gap: 4, borderRadius: PremiumRadius.pill, paddingHorizontal: 10, paddingVertical: 7 },
  compareText: { ...PremiumType.caption, fontWeight: '700' },
  viewToggle: { width: 38, height: 38, borderRadius: 19, borderWidth: StyleSheet.hairlineWidth, alignItems: 'center', justifyContent: 'center' },
  resultsGrid: { width: '100%' },
  empty: { borderRadius: PremiumRadius.lg, borderWidth: StyleSheet.hairlineWidth, padding: 28, alignItems: 'center', gap: 8, ...PremiumShadow.card },
  emptyIcon: { width: 56, height: 56, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  emptyTitle: { ...PremiumType.h3 },
  emptyBody: { ...PremiumType.caption, textAlign: 'center' },
  map: { height: 430, borderRadius: PremiumRadius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden', position: 'relative' },
  mapGrid: { position: 'absolute', top: 24, bottom: 24, left: 24, right: 24, opacity: 0.22, borderWidth: 1, borderColor: '#7A8B80', margin: 24, borderRadius: 18 },
  mapPinWrap: { position: 'absolute' },
  mapPin: { paddingHorizontal: 9, paddingVertical: 6, borderRadius: PremiumRadius.pill, ...PremiumShadow.card },
  mapPinText: { ...PremiumType.caption, fontWeight: '700', fontSize: 11 },
  mapCaption: { position: 'absolute', left: 12, bottom: 12, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: 10, paddingVertical: 7 },
  mapCaptionText: { ...PremiumType.caption, fontSize: 10.5 },
  mapCard: { position: 'absolute', left: 12, right: 12, bottom: 52, borderRadius: PremiumRadius.md, borderWidth: StyleSheet.hairlineWidth, padding: 14 },
  mapChefName: { ...PremiumType.h3 },
  mapChefMeta: { ...PremiumType.caption, marginTop: 2 },
  compareRow: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: StyleSheet.hairlineWidth, borderRadius: PremiumRadius.md, padding: 12 },
  compareName: { ...PremiumType.bodyStrong },
  compareMeta: { ...PremiumType.caption },
  compareValue: { ...PremiumType.caption, fontWeight: '700' },
  compareLink: { ...PremiumType.caption, fontSize: 10.5, textDecorationLine: 'underline' },
  filterTitle: { ...PremiumType.bodyStrong },
  filterValue: { ...PremiumType.caption },
  filterChip: { paddingHorizontal: 11, paddingVertical: 7, borderRadius: PremiumRadius.pill, borderWidth: StyleSheet.hairlineWidth },
  filterChipText: { ...PremiumType.caption },
});

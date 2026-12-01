import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Chip, CleanImage, Divider, EmptyState, ErrorBanner, StatusPill } from '@/src/components/ui/CleanPrimitives';
import {
  compareCommercialProposals,
  detectMissingBookingRequirements,
  generateWeeklyMealPlanSuggestion,
  matchChefsForRequest,
  MatchedChefItem,
} from '@/src/services/aiEngine';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const EXAMPLES = [
  'Quero um churrasqueiro para 15 pessoas no domingo.',
  'Jantar italiano para 6 pessoas no sábado com R$ 800.',
  'Jantar romântico a dois em casa na sexta.',
  'Refeições da semana sem lactose para 4 pessoas.',
];

export default function FindChefScreen() {
  const params = useLocalSearchParams<{ q?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, chefs, experiences, bookings, proposals, userProfile, platformSettings } = useDuChef();

  const [mode, setMode] = useState<'natural' | 'guided'>('natural');
  const [showCompare, setShowCompare] = useState(false);
  const [showWeeklyPlanner, setShowWeeklyPlanner] = useState(false);
  const [queryText, setQueryText] = useState(
    params.q || 'Quero um churrasqueiro para 15 pessoas no domingo.'
  );

  // Guided mode controls
  const [guidedCategory, setGuidedCategory] = useState('churrasqueiro');
  const [guidedGuests, setGuidedGuests] = useState(15);
  const [guidedBudget, setGuidedBudget] = useState(2800);
  const [guidedDatePref, setGuidedDatePref] = useState('Domingo');
  const [guidedTimeSlot, setGuidedTimeSlot] = useState('20:00');
  const [guidedRestrictions, setGuidedRestrictions] = useState<string[]>([]);

  const result = useMemo(() => {
    if (mode === 'natural') {
      return matchChefsForRequest(
        {
          query: queryText,
          city: userProfile.city,
          bookings,
          commissionPercent: platformSettings.commissionPercent,
          clientServiceFeePercent: platformSettings.clientServiceFeePercent,
        },
        chefs,
        experiences
      );
    }
    return matchChefsForRequest(
      {
        city: userProfile.city,
        specialtyCategory: guidedCategory,
        guests: guidedGuests,
        budget: guidedBudget,
        datePreference: guidedDatePref,
        timeSlot: guidedTimeSlot,
        restrictions: guidedRestrictions,
        bookings,
        commissionPercent: platformSettings.commissionPercent,
        clientServiceFeePercent: platformSettings.clientServiceFeePercent,
      },
      chefs,
      experiences
    );
  }, [
    mode,
    queryText,
    userProfile.city,
    chefs,
    experiences,
    bookings,
    platformSettings.commissionPercent,
    platformSettings.clientServiceFeePercent,
    guidedCategory,
    guidedGuests,
    guidedBudget,
    guidedDatePref,
    guidedTimeSlot,
    guidedRestrictions,
  ]);

  const toggleRestriction = (r: string) => {
    setGuidedRestrictions((prev) =>
      prev.includes(r) ? prev.filter((x) => x !== r) : [...prev, r]
    );
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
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
          <Pressable
            onPress={() => (router.canGoBack() ? router.back() : router.replace('/client'))}
            accessibilityLabel="Voltar"
            style={styles.backBtn}
          >
            <Ionicons name="arrow-back" size={21} color={palette.text} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: palette.text }]}>Encontrar meu chef</Text>
            <Text style={[styles.sub, { color: palette.textSecondary }]}>
              Recomendação demonstrativa por perfil e orçamento
            </Text>
          </View>
          <StatusPill label="Demo" tone="neutral" />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          {/* Mode Switch */}
          <View style={[styles.segRow, { backgroundColor: palette.surfaceSecondary }]}>
            <Pressable
              onPress={() => setMode('natural')}
              style={[
                styles.segBtn,
                mode === 'natural' && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.segTxt,
                  { color: mode === 'natural' ? palette.primary : palette.textSecondary },
                ]}
              >
                Descrever o que preciso
              </Text>
            </Pressable>
            <Pressable
              onPress={() => setMode('guided')}
              style={[
                styles.segBtn,
                mode === 'guided' && { backgroundColor: palette.surface },
              ]}
            >
              <Text
                style={[
                  styles.segTxt,
                  { color: mode === 'guided' ? palette.primary : palette.textSecondary },
                ]}
              >
                Responder perguntas
              </Text>
            </Pressable>
          </View>

          {mode === 'natural' ? (
            <View style={{ gap: 12 }}>
              <TextInput
                value={queryText}
                onChangeText={setQueryText}
                multiline
                placeholder="Ex: Quero um churrasqueiro para 15 pessoas no domingo."
                placeholderTextColor={palette.textMuted}
                style={[
                  styles.textBox,
                  {
                    backgroundColor: palette.surfaceSecondary,
                    borderColor: palette.border,
                    color: palette.text,
                  },
                ]}
              />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                {EXAMPLES.map((ex) => (
                  <Chip
                    key={ex}
                    label={ex}
                    selected={queryText === ex}
                    onPress={() => setQueryText(ex)}
                  />
                ))}
              </ScrollView>
            </View>
          ) : (
            <View style={[styles.guidedBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
              <Text style={[styles.qLabel, { color: palette.text }]}>1. Qual serviço procura?</Text>
              <View style={styles.wrapRow}>
                {[
                  { id: 'churrasqueiro', label: 'Churrasqueiro' },
                  { id: 'chef-em-casa', label: 'Chef em casa' },
                  { id: 'jantar-romantico', label: 'Jantar romântico' },
                  { id: 'festas-e-eventos', label: 'Festas e eventos' },
                  { id: 'refeicoes-da-semana', label: 'Refeições da semana' },
                ].map((opt) => (
                  <Chip
                    key={opt.id}
                    label={opt.label}
                    selected={guidedCategory === opt.id}
                    onPress={() => setGuidedCategory(opt.id)}
                  />
                ))}
              </View>

              <Text style={[styles.qLabel, { color: palette.text }]}>2. Quantas pessoas?</Text>
              <View style={styles.wrapRow}>
                {[2, 6, 10, 15, 25].map((n) => (
                  <Chip
                    key={n}
                    label={`${n} pessoas`}
                    selected={guidedGuests === n}
                    onPress={() => setGuidedGuests(n)}
                  />
                ))}
              </View>

              <Text style={[styles.qLabel, { color: palette.text }]}>3. Orçamento máximo</Text>
              <View style={styles.wrapRow}>
                {[800, 1500, 2200, 2800, 4000].map((b) => (
                  <Chip
                    key={b}
                    label={formatBRL(b)}
                    selected={guidedBudget === b}
                    onPress={() => setGuidedBudget(b)}
                  />
                ))}
              </View>

              <Text style={[styles.qLabel, { color: palette.text }]}>4. Quando prefere?</Text>
              <View style={styles.wrapRow}>
                {['Amanhã', 'Sexta-feira', 'Sábado', 'Domingo'].map((d) => (
                  <Chip
                    key={d}
                    label={d}
                    selected={guidedDatePref === d}
                    onPress={() => setGuidedDatePref(d)}
                  />
                ))}
                {['13:00', '20:00', '20:30'].map((t) => (
                  <Chip
                    key={t}
                    label={t}
                    selected={guidedTimeSlot === t}
                    onPress={() => setGuidedTimeSlot(t)}
                  />
                ))}
              </View>

              <Text style={[styles.qLabel, { color: palette.text }]}>5. Alguma restrição alimentar?</Text>
              <View style={styles.wrapRow}>
                {['Sem Glúten', 'Sem Lactose', 'Vegetariano', 'Vegano'].map((r) => (
                  <Chip
                    key={r}
                    label={r}
                    selected={guidedRestrictions.includes(r)}
                    onPress={() => toggleRestriction(r)}
                  />
                ))}
              </View>
            </View>
          )}

          {/* Parsed Criteria Strip */}
          <View style={[styles.summaryBar, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}>
            <Ionicons name="checkmark-circle-outline" size={18} color={palette.primary} />
            <Text style={[styles.summaryTxt, { color: palette.primary }]}>
              {result.parsedSummary}
            </Text>
          </View>

          <Divider />

          {result.emptyReason ? (
            <ErrorBanner
              title={result.hasNoCompatibleChefs ? 'Nenhum profissional compatível' : 'Sem correspondência exata'}
              message={result.emptyReason}
              tone={result.hasNoCompatibleChefs ? 'error' : 'warning'}
            />
          ) : null}

          {result.hasNoCompatibleChefs ? (
            <EmptyState
              icon="search-outline"
              title="Nenhum chef disponível para estes critérios"
              description="Tente ajustar cidade, número de convidados ou orçamento para ver opções próximas."
            />
          ) : null}

          {result.exactMatches.length > 0 ? (
            <View style={{ gap: 12 }}>
              <Text style={[styles.sectionHead, { color: palette.text }]}>
                Correspondências exatas ({result.exactMatches.length})
              </Text>
              {result.exactMatches.map((item: MatchedChefItem) => (
                <View
                  key={item.chef.id}
                  style={[
                    styles.matchCard,
                    { backgroundColor: palette.surface, borderColor: palette.primary },
                  ]}
                >
                  <View style={styles.matchTop}>
                    <CleanImage uri={item.chef.avatar} style={styles.avatar} label={item.chef.name} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
                          {item.chef.name}
                        </Text>
                        <StatusPill label="Compatível" tone="success" />
                      </View>
                      <Text style={[styles.chefSpec, { color: palette.textSecondary }]} numberOfLines={1}>
                        {item.chef.specialty}
                      </Text>
                      <Text style={[styles.chefMeta, { color: palette.textMuted }]}>
                        ★ {item.chef.rating.toFixed(2)} · {item.reason}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.menuPreview, { backgroundColor: palette.surfaceSecondary }]}>
                    <Text style={[styles.menuName, { color: palette.text }]}>
                      {item.chef.menus[0].title}
                    </Text>
                    <Text style={[styles.menuPrice, { color: palette.primary }]}>
                      Total checkout ({result.guests} pessoas): {formatBRL(item.estimatedGroupTotal)}
                    </Text>
                  </View>

                  <View style={styles.btnRow}>
                    <Button
                      label="Ver perfil"
                      variant="outline"
                      size="sm"
                      onPress={() => router.push(`/chef/${item.chef.id}`)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label="Contratar agora"
                      size="sm"
                      onPress={() =>
                        router.push({
                          pathname: '/booking/new',
                          params: {
                            chefId: item.chef.id,
                            guests: String(result.guests),
                            date: result.dateIso,
                            time: result.timeSlot,
                          },
                        })
                      }
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          {result.alternativeSuggestions.length > 0 ? (
            <View style={{ gap: 12 }}>
              <Text style={[styles.sectionHead, { color: palette.text }]}>
                Sugestões alternativas ({result.alternativeSuggestions.length})
              </Text>
              {result.alternativeSuggestions.map((item: MatchedChefItem) => (
                <View
                  key={item.chef.id}
                  style={[
                    styles.matchCard,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <View style={styles.matchTop}>
                    <CleanImage uri={item.chef.avatar} style={styles.avatar} label={item.chef.name} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.chefName, { color: palette.text }]} numberOfLines={1}>
                          {item.chef.name}
                        </Text>
                        <StatusPill
                          label={item.withinBudget ? 'Alternativa' : 'Acima do orçamento'}
                          tone={item.withinBudget ? 'info' : 'warning'}
                        />
                      </View>
                      <Text style={[styles.chefSpec, { color: palette.textSecondary }]} numberOfLines={1}>
                        {item.chef.specialty}
                      </Text>
                      <Text style={[styles.chefMeta, { color: palette.textMuted }]}>
                        ★ {item.chef.rating.toFixed(2)} · {item.reason}
                      </Text>
                    </View>
                  </View>

                  {item.mismatchReasons.length > 0 ? (
                    <View style={styles.wrapRow}>
                      {item.mismatchReasons.map((reason) => (
                        <StatusPill key={reason} label={reason} tone="warning" />
                      ))}
                    </View>
                  ) : null}

                  <View style={[styles.menuPreview, { backgroundColor: palette.surfaceSecondary }]}>
                    <Text style={[styles.menuName, { color: palette.text }]}>
                      {item.chef.menus[0].title}
                    </Text>
                    <Text style={[styles.menuPrice, { color: item.withinBudget ? palette.primary : palette.danger }]}>
                      Total checkout ({result.guests} pessoas): {formatBRL(item.estimatedGroupTotal)}
                    </Text>
                  </View>

                  <View style={styles.btnRow}>
                    <Button
                      label="Ver perfil"
                      variant="outline"
                      size="sm"
                      onPress={() => router.push(`/chef/${item.chef.id}`)}
                      style={{ flex: 1 }}
                    />
                    <Button
                      label={
                        item.dietaryStatus === 'needs_confirmation'
                          ? 'Consultar chef'
                          : 'Contratar / Solicitar'
                      }
                      size="sm"
                      onPress={() =>
                        router.push({
                          pathname: '/booking/new',
                          params: {
                            chefId: item.chef.id,
                            guests: String(result.guests),
                            date: result.dateIso,
                            time: result.timeSlot,
                          },
                        })
                      }
                      style={{ flex: 1 }}
                    />
                  </View>
                </View>
              ))}
            </View>
          ) : null}

          <Divider />

          {/* V3 AI Gastronomic Helpers (Transparent, Non-fabricating) */}
          {(() => {
            const missingReqs = detectMissingBookingRequirements(
              mode === 'guided'
                ? {
                    city: userProfile.city,
                    guests: guidedGuests,
                    budget: guidedBudget,
                    datePreference: guidedDatePref,
                    timeSlot: guidedTimeSlot,
                    restrictions: guidedRestrictions,
                  }
                : { city: userProfile.city, query: queryText }
            );
            const comparison = compareCommercialProposals(proposals);
            const sampleChef = result.exactMatches[0]?.chef ?? result.alternativeSuggestions[0]?.chef ?? chefs[0];
            const weeklyPlan = sampleChef
              ? generateWeeklyMealPlanSuggestion(sampleChef, mode === 'guided' ? guidedGuests : result.guests, guidedRestrictions)
              : null;

            return (
              <View style={{ gap: 12 }}>
                {missingReqs.length > 0 && mode === 'natural' ? (
                  <View style={[styles.matchCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                    <Text style={[styles.chefName, { color: palette.text }]}>Informações faltantes detectadas pela IA</Text>
                    <Text style={[styles.chefMeta, { color: palette.textSecondary }]}>
                      Para evitar suposições, informe no pedido: {missingReqs.join(' · ')}.
                    </Text>
                  </View>
                ) : null}

                <View style={styles.btnRow}>
                  <Button
                    label={showCompare ? 'Ocultar comparador' : `Comparar propostas (${comparison.items.length})`}
                    variant="outline"
                    size="sm"
                    onPress={() => setShowCompare((v) => !v)}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label={showWeeklyPlanner ? 'Ocultar plano semanal' : 'Planejador semanal (Demo)'}
                    variant="outline"
                    size="sm"
                    onPress={() => setShowWeeklyPlanner((v) => !v)}
                    style={{ flex: 1 }}
                  />
                </View>

                {showCompare && comparison.items.length > 0 ? (
                  <View style={[styles.matchCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                    <Text style={[styles.chefName, { color: palette.text }]}>Comparador transparente de propostas</Text>
                    {comparison.items.map((p) => (
                      <View key={p.code} style={styles.rowBetween}>
                        <Text style={[styles.chefMeta, { color: palette.text, flex: 1 }]}>
                          {p.code} · {p.menuTitle} ({p.guests}p) · {p.allergiesLabel}
                        </Text>
                        <Text style={[styles.menuPrice, { color: comparison.lowestTotalCode === p.code ? palette.success : palette.primary }]}>
                          {formatBRL(p.totalPrice)}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : null}

                {showWeeklyPlanner && weeklyPlan ? (
                  <View style={[styles.matchCard, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                    <Text style={[styles.chefName, { color: palette.text }]}>{weeklyPlan.title}</Text>
                    {weeklyPlan.days.map((d) => (
                      <Text key={d} style={[styles.chefMeta, { color: palette.textSecondary }]}>• {d}</Text>
                    ))}
                    <Text style={[styles.chefMeta, { color: palette.warning }]}>{weeklyPlan.dietaryNote}</Text>
                  </View>
                ) : null}
              </View>
            );
          })()}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: 16, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 6 },
  title: { fontFamily: Fonts.bold, fontSize: 20 },
  sub: { fontFamily: Fonts.regular, fontSize: 13 },
  scroll: { padding: 18, paddingBottom: 40, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 18 },
  segRow: { flexDirection: 'row', padding: 4, borderRadius: Radii.md, gap: 4 },
  segBtn: { flex: 1, paddingVertical: 10, borderRadius: Radii.sm, alignItems: 'center' },
  segTxt: { fontFamily: Fonts.semiBold, fontSize: 14 },
  textBox: { borderWidth: 1, borderRadius: Radii.md, padding: 14, fontFamily: Fonts.regular, fontSize: 15, minHeight: 72 },
  guidedBox: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 10 },
  qLabel: { fontFamily: Fonts.bold, fontSize: 14.5, marginTop: 4 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  summaryBar: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 12, borderRadius: Radii.md, borderWidth: 1 },
  summaryTxt: { fontFamily: Fonts.semiBold, fontSize: 13.5, flex: 1 },
  sectionHead: { fontFamily: Fonts.bold, fontSize: 19 },
  matchCard: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 12 },
  matchTop: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 56, height: 56, borderRadius: 28 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  chefName: { fontFamily: Fonts.bold, fontSize: 16.5, flex: 1 },
  chefSpec: { fontFamily: Fonts.regular, fontSize: 14 },
  chefMeta: { fontFamily: Fonts.regular, fontSize: 13 },
  menuPreview: { borderRadius: Radii.md, padding: 12, gap: 3 },
  menuName: { fontFamily: Fonts.semiBold, fontSize: 14 },
  menuPrice: { fontFamily: Fonts.bold, fontSize: 14.5 },
  btnRow: { flexDirection: 'row', gap: 10 },
});

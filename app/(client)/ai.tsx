import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DuBadge, DuButton, DuCard, SmartImage } from '@/src/components/ui/Primitives';
import { ClientAIReply, generateClientAIResponse } from '@/src/services/aiEngine';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const QUICK_PROMPTS = [
  'Quero contratar um chef para um jantar italiano de seis pessoas no sábado, com orçamento de R$ 800.',
  'Organize um churrasco parrilla para 12 pessoas sem glúten e compare 3 profissionais.',
  'Sugira um jantar romântico francês a dois com orçamento de R$ 550.',
  'Quero um omakase japonês para 4 pessoas com restrição à lactose.',
];

type ThreadEntry =
  | { id: string; role: 'user'; text: string; timestamp: string }
  | ClientAIReply;

export default function DuChefClientAIScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { palette, chefs, experiences } = useDuChef();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const [thread, setThread] = useState<ThreadEntry[]>(() => {
    const initialPrompt = QUICK_PROMPTS[0];
    return [
      { id: 'u-init', role: 'user', text: initialPrompt, timestamp: 'Agora' },
      generateClientAIResponse(initialPrompt, chefs, experiences),
    ];
  });

  const handleSend = (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || thinking) return;

    const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    setThread((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text, timestamp: now }]);
    setInput('');
    setThinking(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    setTimeout(() => {
      const reply = generateClientAIResponse(text, chefs, experiences);
      setThread((prev) => [...prev, reply]);
      setThinking(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }, 650);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Header */}
      <View
        style={[
          styles.header,
          {
            paddingTop: Math.max(insets.top + 10, 18),
            backgroundColor: palette.forest,
            borderBottomColor: palette.champagne,
          },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.headerRow}>
            <View style={styles.aiEmblem}>
              <Ionicons name="sparkles" size={20} color="#0F2E24" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.headerTitle}>DuChef AI</Text>
                <DuBadge label="Modo Demonstração" tone="gold" />
              </View>
              <Text style={styles.headerSub}>
                Concierge gastronômico simulado · Sugestão de chefs, cardápios e orçamentos
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Conversation Thread */}
      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Quick Prompt Suggestions */}
          <View style={styles.quickBox}>
            <Text style={[styles.quickLabel, { color: palette.textMuted }]}>
              Experimente perguntar:
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {QUICK_PROMPTS.map((q) => (
                <Pressable
                  key={q}
                  onPress={() => handleSend(q)}
                  style={[
                    styles.promptChip,
                    { backgroundColor: palette.surface, borderColor: palette.border },
                  ]}
                >
                  <Ionicons name="sparkles-outline" size={14} color={palette.champagneDark} />
                  <Text style={[styles.promptChipTxt, { color: palette.text }]} numberOfLines={2}>
                    {q}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {thread.map((entry) => {
            if (entry.role === 'user') {
              return (
                <View key={entry.id} style={styles.userRow}>
                  <View style={[styles.userBubble, { backgroundColor: palette.forest }]}>
                    <Text style={styles.userBubbleTxt}>{entry.text}</Text>
                    <Text style={styles.userTime}>{entry.timestamp}</Text>
                  </View>
                </View>
              );
            }

            return (
              <View key={entry.id} style={styles.aiWrap}>
                {/* Summary & Interpretation */}
                <DuCard style={{ gap: 12 }}>
                  <View style={styles.aiCardHeader}>
                    <DuBadge label="Interpretação da Solicitação · Demo" tone="gold" icon="sparkles" />
                    <Text style={[styles.timeTxt, { color: palette.textMuted }]}>{entry.timestamp}</Text>
                  </View>
                  <Text style={[styles.summaryTxt, { color: palette.text }]}>{entry.summary}</Text>

                  <View style={styles.interpGrid}>
                    <View style={[styles.interpPill, { backgroundColor: palette.surfaceMuted }]}>
                      <Text style={[styles.interpKey, { color: palette.textMuted }]}>Culinária</Text>
                      <Text style={[styles.interpVal, { color: palette.text }]}>
                        {entry.interpretation.cuisineLabel}
                      </Text>
                    </View>
                    <View style={[styles.interpPill, { backgroundColor: palette.surfaceMuted }]}>
                      <Text style={[styles.interpKey, { color: palette.textMuted }]}>Convidados</Text>
                      <Text style={[styles.interpVal, { color: palette.text }]}>
                        {entry.interpretation.guests} pessoas
                      </Text>
                    </View>
                    <View style={[styles.interpPill, { backgroundColor: palette.surfaceMuted }]}>
                      <Text style={[styles.interpKey, { color: palette.textMuted }]}>Orçamento</Text>
                      <Text style={[styles.interpVal, { color: palette.text }]}>
                        {formatBRL(entry.interpretation.budget)}
                      </Text>
                    </View>
                    <View style={[styles.interpPill, { backgroundColor: palette.surfaceMuted }]}>
                      <Text style={[styles.interpKey, { color: palette.textMuted }]}>Ocasião</Text>
                      <Text style={[styles.interpVal, { color: palette.text }]}>
                        {entry.interpretation.occasion}
                      </Text>
                    </View>
                  </View>
                </DuCard>

                {/* Suggested Chefs */}
                <DuCard style={{ gap: 12 }}>
                  <Text style={[styles.cardHeading, { color: palette.text }]}>
                    Profissionais recomendados
                  </Text>
                  {entry.suggestedChefs.map((chef) => (
                    <View
                      key={chef.id}
                      style={[
                        styles.chefMiniRow,
                        { backgroundColor: palette.background, borderColor: palette.border },
                      ]}
                    >
                      <SmartImage uri={chef.avatar} style={styles.chefMiniAvatar} />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.chefMiniName, { color: palette.text }]}>{chef.name}</Text>
                        <Text style={[styles.chefMiniSub, { color: palette.textSecondary }]} numberOfLines={1}>
                          ★ {chef.rating.toFixed(2)} · {chef.neighborhood} · {formatBRL(chef.startingPrice)}/pessoa
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', gap: 6 }}>
                        <DuButton
                          label="Perfil"
                          variant="outline"
                          size="sm"
                          onPress={() => router.push(`/chef/${chef.id}`)}
                        />
                        <DuButton
                          label="Contratar"
                          size="sm"
                          onPress={() =>
                            router.push({
                              pathname: '/booking/new',
                              params: {
                                chefId: chef.id,
                                guests: String(entry.interpretation.guests),
                              },
                            })
                          }
                        />
                      </View>
                    </View>
                  ))}
                </DuCard>

                {/* Generated Menu & Budget */}
                <DuCard style={{ gap: 12 }}>
                  <Text style={[styles.cardHeading, { color: palette.text }]}>
                    {entry.suggestedMenu.title}
                  </Text>
                  {entry.suggestedMenu.courses.map((c) => (
                    <View key={c.course} style={styles.courseRow}>
                      <DuBadge label={c.course} tone="forest" />
                      <Text style={[styles.courseDish, { color: palette.textSecondary }]}>{c.dish}</Text>
                    </View>
                  ))}

                  <View style={[styles.budgetBox, { backgroundColor: palette.surfaceMuted }]}>
                    <Text style={[styles.budgetTitle, { color: palette.text }]}>
                      Estimativa de orçamento
                    </Text>
                    <View style={styles.budgetLine}>
                      <Text style={[styles.budgetKey, { color: palette.textSecondary }]}>Honorário do Chef</Text>
                      <Text style={[styles.budgetVal, { color: palette.text }]}>
                        {formatBRL(entry.budgetEstimate.chefHonorarium)}
                      </Text>
                    </View>
                    <View style={styles.budgetLine}>
                      <Text style={[styles.budgetKey, { color: palette.textSecondary }]}>Ingredientes estimados</Text>
                      <Text style={[styles.budgetVal, { color: palette.text }]}>
                        {formatBRL(entry.budgetEstimate.ingredientsEstimate)}
                      </Text>
                    </View>
                    <View style={styles.budgetLine}>
                      <Text style={[styles.budgetKey, { color: palette.textSecondary }]}>Taxa de serviço DuChef</Text>
                      <Text style={[styles.budgetVal, { color: palette.text }]}>
                        {formatBRL(entry.budgetEstimate.platformFee)}
                      </Text>
                    </View>
                    <View style={[styles.budgetTotalRow, { borderTopColor: palette.border }]}>
                      <Text style={[styles.budgetTotalLbl, { color: palette.text }]}>Total estimado</Text>
                      <Text style={[styles.budgetTotalVal, { color: palette.forest }]}>
                        {formatBRL(entry.budgetEstimate.total)}
                      </Text>
                    </View>
                    <Text style={[styles.tipTxt, { color: palette.champagneDark }]}>
                      {entry.budgetEstimate.tip}
                    </Text>
                  </View>
                </DuCard>

                {/* Ingredients, Dietary & Event Checklist */}
                <DuCard style={{ gap: 12 }}>
                  <Text style={[styles.cardHeading, { color: palette.text }]}>
                    Ingredientes, restrições & roteiro do evento
                  </Text>
                  <Text style={[styles.subHeading, { color: palette.champagneDark }]}>
                    Lista sugerida de ingredientes
                  </Text>
                  {entry.ingredientsList.map((ing) => (
                    <Text key={ing} style={[styles.bulletTxt, { color: palette.textSecondary }]}>
                      • {ing}
                    </Text>
                  ))}

                  <Text style={[styles.subHeading, { color: palette.champagneDark, marginTop: 6 }]}>
                    Adaptação para restrições alimentares
                  </Text>
                  {entry.dietaryAdaptations.map((d) => (
                    <Text key={d} style={[styles.bulletTxt, { color: palette.textSecondary }]}>
                      ✓ {d}
                    </Text>
                  ))}

                  <Text style={[styles.subHeading, { color: palette.champagneDark, marginTop: 6 }]}>
                    Organização do evento
                  </Text>
                  {entry.eventChecklist.map((step) => (
                    <Text key={step} style={[styles.bulletTxt, { color: palette.textSecondary }]}>
                      → {step}
                    </Text>
                  ))}
                </DuCard>

                {/* Comparison & Experiences */}
                {entry.comparisonRows ? (
                  <DuCard style={{ gap: 10 }}>
                    <Text style={[styles.cardHeading, { color: palette.text }]}>
                      Comparação rápida para {entry.interpretation.guests} convidados
                    </Text>
                    {entry.comparisonRows.map((row) => (
                      <View
                        key={row.chefName}
                        style={[styles.compLine, { borderBottomColor: palette.border }]}
                      >
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.compName, { color: palette.text }]}>{row.chefName}</Text>
                          <Text style={[styles.compSub, { color: palette.textMuted }]}>{row.highlight}</Text>
                        </View>
                        <Text style={[styles.compRating, { color: palette.champagneDark }]}>
                          ★ {row.rating.toFixed(2)}
                        </Text>
                        <Text style={[styles.compPrice, { color: palette.text }]}>
                          {formatBRL(row.priceForGroup)}
                        </Text>
                      </View>
                    ))}
                  </DuCard>
                ) : null}

                {entry.recommendedExperiences.length > 0 ? (
                  <DuCard style={{ gap: 10 }}>
                    <Text style={[styles.cardHeading, { color: palette.text }]}>
                      Experiências prontas relacionadas
                    </Text>
                    {entry.recommendedExperiences.map((exp) => (
                      <Pressable
                        key={exp.id}
                        onPress={() => router.push(`/experience/${exp.id}`)}
                        style={[
                          styles.expRow,
                          { backgroundColor: palette.background, borderColor: palette.border },
                        ]}
                      >
                        <SmartImage uri={exp.image} style={styles.expThumb} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.chefMiniName, { color: palette.text }]} numberOfLines={1}>
                            {exp.title}
                          </Text>
                          <Text style={[styles.chefMiniSub, { color: palette.textMuted }]}>
                            {formatBRL(exp.pricePerGuest)}/pessoa · {exp.duration}
                          </Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={palette.champagneDark} />
                      </Pressable>
                    ))}
                  </DuCard>
                ) : null}
              </View>
            );
          })}

          {thinking ? (
            <View style={[styles.thinkingBox, { backgroundColor: palette.surface, borderColor: palette.border }]}>
              <ActivityIndicator size="small" color={palette.champagne} />
              <Text style={[styles.thinkingTxt, { color: palette.textSecondary }]}>
                DuChef AI analisando chefs, cardápios e orçamento...
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Composer */}
      <View
        style={[
          styles.composer,
          { backgroundColor: palette.surface, borderTopColor: palette.border },
        ]}
      >
        <View style={styles.composerInner}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => handleSend()}
            placeholder="Ex: Jantar japonês para 8 pessoas no sábado com R$ 1.200..."
            placeholderTextColor={palette.textMuted}
            style={[
              styles.composerInput,
              { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
            ]}
          />
          <Pressable
            onPress={() => handleSend()}
            accessibilityLabel="Enviar solicitação para DuChef AI"
            style={[styles.sendBtn, { backgroundColor: palette.forest }]}
          >
            <Ionicons name="send" size={17} color="#C9A66B" />
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    paddingHorizontal: 16,
    paddingBottom: 14,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  headerInner: { width: '100%', maxWidth: 880 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  aiEmblem: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: '#C9A66B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 21 },
  headerSub: { color: 'rgba(250,248,244,0.78)', fontFamily: Fonts.sans, fontSize: 12, marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 42, alignItems: 'center' },
  container: { width: '100%', maxWidth: 880, gap: 16 },
  quickBox: { gap: 8 },
  quickLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  promptChip: {
    width: 240,
    flexDirection: 'row',
    gap: 8,
    padding: 11,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'flex-start',
  },
  promptChipTxt: { flex: 1, fontFamily: Fonts.sans, fontSize: 12, lineHeight: 17 },
  userRow: { alignItems: 'flex-end' },
  userBubble: {
    maxWidth: '86%',
    borderRadius: Radii.lg,
    borderBottomRightRadius: 4,
    padding: 14,
    gap: 4,
  },
  userBubbleTxt: { color: '#FAF8F4', fontFamily: Fonts.sans, fontSize: 14, lineHeight: 20 },
  userTime: { color: 'rgba(250,248,244,0.65)', fontFamily: Fonts.sans, fontSize: 10.5, alignSelf: 'flex-end' },
  aiWrap: { gap: 12 },
  aiCardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  timeTxt: { fontFamily: Fonts.sans, fontSize: 11 },
  summaryTxt: { fontFamily: Fonts.sans, fontSize: 14, lineHeight: 21 },
  interpGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  interpPill: { paddingHorizontal: 11, paddingVertical: 8, borderRadius: Radii.md, minWidth: 120, flexGrow: 1 },
  interpKey: { fontFamily: Fonts.sans, fontSize: 10.5, textTransform: 'uppercase' },
  interpVal: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginTop: 2 },
  cardHeading: { fontFamily: Fonts.displayBold, fontSize: 18 },
  chefMiniRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
    flexWrap: 'wrap',
  },
  chefMiniAvatar: { width: 44, height: 44, borderRadius: 22 },
  chefMiniName: { fontFamily: Fonts.sansBold, fontSize: 14 },
  chefMiniSub: { fontFamily: Fonts.sans, fontSize: 12, marginTop: 2 },
  courseRow: { gap: 4 },
  courseDish: { fontFamily: Fonts.sans, fontSize: 13.5, lineHeight: 19 },
  budgetBox: { borderRadius: Radii.md, padding: 13, gap: 6, marginTop: 4 },
  budgetTitle: { fontFamily: Fonts.sansBold, fontSize: 13.5, marginBottom: 2 },
  budgetLine: { flexDirection: 'row', justifyContent: 'space-between' },
  budgetKey: { fontFamily: Fonts.sans, fontSize: 13 },
  budgetVal: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  budgetTotalRow: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, paddingTop: 8, marginTop: 4 },
  budgetTotalLbl: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  budgetTotalVal: { fontFamily: Fonts.displayBold, fontSize: 18 },
  tipTxt: { fontFamily: Fonts.sansMedium, fontSize: 12, marginTop: 4, lineHeight: 17 },
  subHeading: { fontFamily: Fonts.sansBold, fontSize: 12.5, textTransform: 'uppercase', letterSpacing: 0.5 },
  bulletTxt: { fontFamily: Fonts.sans, fontSize: 13, lineHeight: 19 },
  compLine: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingBottom: 8, borderBottomWidth: 1 },
  compName: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  compSub: { fontFamily: Fonts.sans, fontSize: 11.5 },
  compRating: { fontFamily: Fonts.sansBold, fontSize: 12.5 },
  compPrice: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  expRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: Radii.md, borderWidth: 1 },
  expThumb: { width: 54, height: 54, borderRadius: Radii.sm },
  thinkingBox: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radii.md, borderWidth: 1 },
  thinkingTxt: { fontFamily: Fonts.sansMedium, fontSize: 13 },
  composer: { borderTopWidth: 1, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' },
  composerInner: { width: '100%', maxWidth: 880, flexDirection: 'row', gap: 8, alignItems: 'center' },
  composerInput: { flex: 1, borderWidth: 1, borderRadius: Radii.pill, paddingHorizontal: 16, paddingVertical: 11, fontFamily: Fonts.sans, fontSize: 14 },
  sendBtn: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

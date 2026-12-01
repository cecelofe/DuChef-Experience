import { Ionicons } from '@expo/vector-icons';
import React, { ComponentRef, useMemo, useRef, useState } from 'react';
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
import { DuBadge, DuButton, DuCard } from '@/src/components/ui/Primitives';
import { generateProAIResponse, ProAIReply } from '@/src/services/aiEngine';
import { calculateChefMargin } from '@/src/services/pricing';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';

const PRO_TOOLS = [
  { label: 'Criar cardápio', prompt: 'Crie um cardápio autoral italiano de 4 tempos para 8 pessoas.' },
  { label: 'Custos & margem', prompt: 'Calcule o custo de ingredientes e margem de lucro para 10 pessoas a R$ 180.' },
  { label: 'Organizar evento', prompt: 'Monte o cronograma completo e mise en place para organizar um evento de 12 pessoas.' },
  { label: 'Proposta comercial', prompt: 'Elabore uma proposta comercial elegante para jantar privado de 8 pessoas.' },
  { label: 'Lista de compras', prompt: 'Crie uma lista de compras otimizada por setor para 6 convidados.' },
  { label: 'Responder cliente', prompt: 'Sugira uma resposta cordial e profissional para um cliente perguntando sobre restrições.' },
  { label: 'Planejar refeições', prompt: 'Planeje um cardápio semanal de 14 marmitas saudáveis personalizadas.' },
];

type ProThreadEntry =
  | { id: string; role: 'user'; text: string; timestamp: string }
  | ProAIReply;

export default function ProAIScreen() {
  const insets = useSafeAreaInsets();
  const { palette, chefs, proSettings, showToast } = useDuChef();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];

  // Interactive Margin Calculator
  const [calcGuests, setCalcGuests] = useState('8');
  const [calcPrice, setCalcPrice] = useState('165');
  const [calcIng, setCalcIng] = useState('45');
  const [calcOps, setCalcOps] = useState('120');

  const liveMargin = useMemo(
    () =>
      calculateChefMargin({
        guests: Math.max(1, parseInt(calcGuests, 10) || 1),
        pricePerGuest: Math.max(10, parseInt(calcPrice, 10) || 100),
        ingredientCostPerGuest: Math.max(0, parseInt(calcIng, 10) || 0),
        commissionPercent: 9,
        transportAndAuxCost: Math.max(0, parseInt(calcOps, 10) || 0),
      }),
    [calcGuests, calcPrice, calcIng, calcOps]
  );

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [thread, setThread] = useState<ProThreadEntry[]>(() => [
    generateProAIResponse(PRO_TOOLS[1].prompt, chef.name),
  ]);

  const sendPrompt = (textOverride?: string) => {
    const clean = (textOverride ?? input).trim();
    if (!clean || loading) return;
    const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    setThread((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: clean, timestamp: now }]);
    setInput('');
    setLoading(true);
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 80);

    setTimeout(() => {
      const reply = generateProAIResponse(clean, chef.name);
      setThread((prev) => [...prev, reply]);
      setLoading(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 120);
    }, 550);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          { paddingTop: Math.max(insets.top + 10, 18), backgroundColor: '#0F2E24', borderBottomColor: '#C9A66B' },
        ]}
      >
        <View style={styles.headerInner}>
          <View style={styles.row}>
            <View style={styles.emblem}>
              <Ionicons name="sparkles" size={20} color="#0F2E24" />
            </View>
            <View style={{ flex: 1 }}>
              <View style={styles.row}>
                <Text style={styles.headerTitle}>DuChef Pro AI</Text>
                <DuBadge label="Modo Demonstração" tone="gold" />
              </View>
              <Text style={styles.headerSub}>
                Assistente do Chef · Cardápios, custos, margens, propostas e planejamento
              </Text>
            </View>
          </View>
        </View>
      </View>

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* Live Interactive Cost & Margin Calculator */}
          <DuCard style={{ gap: 12 }}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>
                Calculadora Rápida de Margem & CMV
              </Text>
              <DuBadge label={`Margem ${liveMargin.marginPercent}%`} tone="success" />
            </View>
            <View style={styles.calcGrid}>
              <View style={styles.calcField}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Convidados</Text>
                <TextInput
                  value={calcGuests}
                  onChangeText={setCalcGuests}
                  keyboardType="numeric"
                  style={[styles.calcInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>
              <View style={styles.calcField}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Preço/pessoa</Text>
                <TextInput
                  value={calcPrice}
                  onChangeText={setCalcPrice}
                  keyboardType="numeric"
                  style={[styles.calcInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>
              <View style={styles.calcField}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Insumo/pessoa</Text>
                <TextInput
                  value={calcIng}
                  onChangeText={setCalcIng}
                  keyboardType="numeric"
                  style={[styles.calcInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>
              <View style={styles.calcField}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Desloc./Aux</Text>
                <TextInput
                  value={calcOps}
                  onChangeText={setCalcOps}
                  keyboardType="numeric"
                  style={[styles.calcInput, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
              </View>
            </View>

            <View style={[styles.calcSummary, { backgroundColor: palette.surfaceMuted }]}>
              <View style={styles.calcSumCol}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Receita bruta</Text>
                <Text style={[styles.calcVal, { color: palette.text }]}>
                  {formatBRL(liveMargin.grossRevenue)}
                </Text>
              </View>
              <View style={styles.calcSumCol}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Insumos + Taxa</Text>
                <Text style={[styles.calcVal, { color: palette.textSecondary }]}>
                  {formatBRL(liveMargin.ingredientsTotal + liveMargin.platformFee)}
                </Text>
              </View>
              <View style={styles.calcSumCol}>
                <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Lucro líquido</Text>
                <Text style={[styles.calcVal, { color: palette.success }]}>
                  {formatBRL(liveMargin.netProfit)}
                </Text>
              </View>
            </View>
          </DuCard>

          {/* 7 Chef AI Action Shortcuts */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {PRO_TOOLS.map((tool) => (
              <Pressable
                key={tool.label}
                onPress={() => sendPrompt(tool.prompt)}
                style={[
                  styles.toolChip,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Ionicons name="sparkles-outline" size={14} color={palette.champagneDark} />
                <Text style={[styles.toolChipTxt, { color: palette.text }]}>{tool.label}</Text>
              </Pressable>
            ))}
          </ScrollView>

          {/* Thread */}
          {thread.map((entry) => {
            if (entry.role === 'user') {
              return (
                <View key={entry.id} style={styles.userRow}>
                  <View style={[styles.userBubble, { backgroundColor: palette.forest }]}>
                    <Text style={styles.userBubbleTxt}>{entry.text}</Text>
                  </View>
                </View>
              );
            }
            return (
              <DuCard key={entry.id} style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <DuBadge label="Chef AI · Demonstração" tone="gold" icon="sparkles" />
                  <Text style={[styles.calcLbl, { color: palette.textMuted }]}>{entry.timestamp}</Text>
                </View>
                <Text style={[styles.secTitle, { color: palette.text }]}>{entry.title}</Text>
                <Text style={[styles.bodyTxt, { color: palette.textSecondary }]}>{entry.summary}</Text>

                {entry.marginData ? (
                  <View style={[styles.calcSummary, { backgroundColor: palette.surfaceMuted }]}>
                    <View style={styles.calcSumCol}>
                      <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Bruto</Text>
                      <Text style={[styles.calcVal, { color: palette.text }]}>
                        {formatBRL(entry.marginData.grossRevenue)}
                      </Text>
                    </View>
                    <View style={styles.calcSumCol}>
                      <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Líquido</Text>
                      <Text style={[styles.calcVal, { color: palette.success }]}>
                        {formatBRL(entry.marginData.netProfit)}
                      </Text>
                    </View>
                    <View style={styles.calcSumCol}>
                      <Text style={[styles.calcLbl, { color: palette.textMuted }]}>Margem</Text>
                      <Text style={[styles.calcVal, { color: palette.forest }]}>
                        {entry.marginData.marginPercent}%
                      </Text>
                    </View>
                  </View>
                ) : null}

                {entry.sections.map((sec) => (
                  <View key={sec.heading} style={{ gap: 4 }}>
                    <Text style={[styles.subHeading, { color: palette.champagneDark }]}>
                      {sec.heading}
                    </Text>
                    {sec.bullets.map((b) => (
                      <Text key={b} style={[styles.bodyTxt, { color: palette.textSecondary }]}>
                        • {b}
                      </Text>
                    ))}
                  </View>
                ))}

                {entry.copyableText ? (
                  <View style={[styles.copyBox, { backgroundColor: palette.background, borderColor: palette.champagne }]}>
                    <Text style={[styles.bodyTxt, { color: palette.text }]}>{entry.copyableText}</Text>
                    <DuButton
                      label="Copiar texto pronto (Demo)"
                      variant="gold"
                      size="sm"
                      icon="copy-outline"
                      onPress={() => showToast('Texto copiado!', 'Pronto para colar no chat com o cliente.')}
                    />
                  </View>
                ) : null}
              </DuCard>
            );
          })}

          {loading ? (
            <View style={styles.loadingRow}>
              <ActivityIndicator size="small" color={palette.champagne} />
              <Text style={[styles.bodyTxt, { color: palette.textMuted }]}>Chef AI preparando resposta...</Text>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View style={[styles.composer, { backgroundColor: palette.surface, borderTopColor: palette.border }]}>
        <View style={styles.composerInner}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onSubmitEditing={() => sendPrompt()}
            placeholder="Peça cardápios, margens, propostas, compras ou cronograma..."
            placeholderTextColor={palette.textMuted}
            style={[styles.input, { backgroundColor: palette.background, borderColor: palette.border, color: palette.text }]}
          />
          <Pressable
            onPress={() => sendPrompt()}
            style={[styles.sendBtn, { backgroundColor: '#0F2E24' }]}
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
  header: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 880 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  emblem: { width: 42, height: 42, borderRadius: 14, backgroundColor: '#C9A66B', alignItems: 'center', justifyContent: 'center' },
  headerTitle: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 21 },
  headerSub: { color: 'rgba(250,248,244,0.78)', fontFamily: Fonts.sans, fontSize: 12, marginTop: 2 },
  scrollContent: { padding: 16, paddingBottom: 42, alignItems: 'center' },
  container: { width: '100%', maxWidth: 880, gap: 14 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  calcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calcField: { flexGrow: 1, minWidth: 90, gap: 4 },
  calcLbl: { fontFamily: Fonts.sansMedium, fontSize: 11 },
  calcInput: { borderWidth: 1, borderRadius: Radii.sm, paddingHorizontal: 10, paddingVertical: 8, fontFamily: Fonts.sansBold, fontSize: 14 },
  calcSummary: { flexDirection: 'row', justifyContent: 'space-between', padding: 12, borderRadius: Radii.md },
  calcSumCol: { alignItems: 'center', flex: 1 },
  calcVal: { fontFamily: Fonts.displayBold, fontSize: 16, marginTop: 2 },
  toolChip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 9, borderRadius: Radii.pill, borderWidth: 1 },
  toolChipTxt: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  userRow: { alignItems: 'flex-end' },
  userBubble: { maxWidth: '85%', borderRadius: Radii.lg, padding: 12 },
  userBubbleTxt: { color: '#FAF8F4', fontFamily: Fonts.sans, fontSize: 13.5 },
  bodyTxt: { fontFamily: Fonts.sans, fontSize: 13.5, lineHeight: 20 },
  subHeading: { fontFamily: Fonts.sansBold, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.5 },
  copyBox: { borderWidth: 1, borderRadius: Radii.md, padding: 12, gap: 10 },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 8 },
  composer: { borderTopWidth: 1, paddingHorizontal: 14, paddingVertical: 10, alignItems: 'center' },
  composerInner: { width: '100%', maxWidth: 880, flexDirection: 'row', gap: 8, alignItems: 'center' },
  input: { flex: 1, borderWidth: 1, borderRadius: Radii.pill, paddingHorizontal: 15, paddingVertical: 10, fontFamily: Fonts.sans, fontSize: 14 },
  sendBtn: { width: 42, height: 42, borderRadius: 21, alignItems: 'center', justifyContent: 'center' },
});

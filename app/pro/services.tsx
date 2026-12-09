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
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { ALLERGY_OPTIONS } from '@/src/data/seed';
import { generateProAIResponse, ProAIReply } from '@/src/services/aiEngine';
import { calculateChefMargin, isFiniteNonNegative, isValidIntegerGuests } from '@/src/services/pricing';
import { scaleMenuShoppingList } from '@/src/services/safetyAndDelivery';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { Dish } from '@/src/types/duchef';
import { getRelativeIsoDate } from '@/src/utils/dates';

type ToolSheet =
  | null
  | 'cardapios'
  | 'servicos'
  | 'propostas'
  | 'compras'
  | 'custos'
  | 'assistente';

export default function ProServicesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    dishes,
    bookings,
    proposals,
    proSettings,
    wasteLogs,
    updateProChefProfile,
    addMenuToChef,
    deleteMenuFromChef,
    addDishToPortfolio,
    createProProposal,
    updateProposalStatus,
    toggleShoppingItem,
    addShoppingItem,
    removeShoppingItem,
    logWasteCost,
    requestExtraExpense,
    showToast,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const chefDishes = dishes.filter((d) => d.chefId === chef.id);
  const myProposals = proposals.filter((p) => p.chefId === chef.id);
  const myActivePaidBooking = bookings.find(
    (b) => b.chefId === chef.id && b.paymentStatus === 'simulado_pago' && b.status !== 'concluido' && b.status !== 'cancelado'
  );

  const [activeSheet, setActiveSheet] = useState<ToolSheet>(null);

  // Forms
  const [newMenuTitle, setNewMenuTitle] = useState('');
  const [newMenuPrice, setNewMenuPrice] = useState('155');
  const [newDishName, setNewDishName] = useState('');
  const [newDishDesc, setNewDishDesc] = useState('');
  const [newDishCourse, setNewDishCourse] = useState<Dish['course']>('Principal');
  const [propClient, setPropClient] = useState('');
  const [propGuests, setPropGuests] = useState('8');
  const [propTotal, setPropTotal] = useState('1280');
  const [propNote, setPropNote] = useState('');
  const [propAllergies, setPropAllergies] = useState<string[]>([]);
  const [newService, setNewService] = useState('');
  const [startingPrice, setStartingPrice] = useState(String(chef.startingPrice));
  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState('');
  const [wasteItem, setWasteItem] = useState('');
  const [wasteQty, setWasteQty] = useState('500 g');
  const [wasteLoss, setWasteLoss] = useState('45');
  const [extraDesc, setExtraDesc] = useState('');
  const [extraAmount, setExtraAmount] = useState('');

  // Margin calculator
  const [guests, setGuests] = useState('8');
  const [pricePerGuest, setPricePerGuest] = useState('165');
  const [costPerGuest, setCostPerGuest] = useState('46');
  const [opsCost, setOpsCost] = useState('100');

  const margin = useMemo(
    () =>
      calculateChefMargin({
        guests: Math.max(1, parseInt(guests, 10) || 1),
        pricePerGuest: Math.max(20, parseInt(pricePerGuest, 10) || 100),
        ingredientCostPerGuest: Math.max(0, parseInt(costPerGuest, 10) || 0),
        commissionPercent: 9,
        transportAndAuxCost: Math.max(0, parseInt(opsCost, 10) || 0),
      }),
    [guests, pricePerGuest, costPerGuest, opsCost]
  );

  // Chef AI Assistant
  const [aiInput, setAiInput] = useState('Calcule margem de lucro para 10 pessoas');
  const [aiReply, setAiReply] = useState<ProAIReply>(() =>
    generateProAIResponse('Calcule margem de lucro para 10 pessoas', chef.name)
  );

  const CONTEXT_MENU_ITEMS: { id: Exclude<ToolSheet, null>; title: string; sub: string; icon: keyof typeof Ionicons.glyphMap }[] = [
    { id: 'cardapios', title: 'Cardápios & Portfólio', sub: `${chef.menus.length} cardápios · ${chefDishes.length} pratos`, icon: 'book-outline' },
    { id: 'servicos', title: 'Serviços & Preços', sub: `Inicial ${formatBRL(chef.startingPrice)}/pessoa`, icon: 'pricetag-outline' },
    { id: 'propostas', title: 'Solicitações & Propostas', sub: `${myProposals.length} orçamentos`, icon: 'document-text-outline' },
    { id: 'compras', title: 'Lista de compras', sub: `${proSettings.shoppingList.length} ingredientes`, icon: 'basket-outline' },
    { id: 'custos', title: 'Custos & Margem de lucro', sub: 'Simulador de rentabilidade por evento', icon: 'calculator-outline' },
    { id: 'assistente', title: 'Assistente gastronômico', sub: 'Sugestão de cardápios, textos e listas (Demo)', icon: 'sparkles-outline' },
  ];

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 36 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <View>
            <Text style={[styles.title, { color: palette.text }]}>Serviços & Ferramentas</Text>
            <Text style={[styles.sub, { color: palette.textSecondary }]}>
              Tudo o que você precisa para gerenciar seus atendimentos em menus organizados.
            </Text>
          </View>

          <View style={{ gap: 10 }}>
            {CONTEXT_MENU_ITEMS.map((item) => (
              <Pressable
                key={item.id}
                onPress={() => setActiveSheet(item.id)}
                style={[
                  styles.menuRow,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <View style={[styles.menuIcon, { backgroundColor: palette.primarySoft }]}>
                  <Ionicons name={item.icon} size={20} color={palette.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.menuTitle, { color: palette.text }]}>{item.title}</Text>
                  <Text style={[styles.sub, { color: palette.textSecondary }]}>{item.sub}</Text>
                </View>
                <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
              </Pressable>
            ))}
            <Pressable
              onPress={() => router.push('/pro-inventory')}
              style={[styles.menuRow, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              <View style={[styles.menuIcon, { backgroundColor: palette.primarySoft }]}>
                <Ionicons name="file-tray-stacked-outline" size={20} color={palette.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[styles.menuTitle, { color: palette.text }]}>Estoque & Fichas técnicas</Text>
                <Text style={[styles.sub, { color: palette.textSecondary }]}>
                  Lotes, validade, receitas, custos e lista de compras
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={palette.textMuted} />
            </Pressable>
          </View>
        </View>
      </ScrollView>

      {/* Contextual Management Modal */}
      <Modal
        visible={activeSheet !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setActiveSheet(null)}
      >
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.sheetTitle, { color: palette.text }]}>
                {CONTEXT_MENU_ITEMS.find((i) => i.id === activeSheet)?.title}
              </Text>
              <Pressable onPress={() => setActiveSheet(null)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 14, paddingBottom: 20 }}>
              {activeSheet === 'cardapios' ? (
                <>
                  <TextInput
                    value={newMenuTitle}
                    onChangeText={setNewMenuTitle}
                    placeholder="Nome do novo cardápio"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                  <TextInput
                    value={newMenuPrice}
                    onChangeText={setNewMenuPrice}
                    keyboardType="numeric"
                    placeholder="Preço por pessoa (R$)"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                  <Button
                    label="Adicionar cardápio"
                    onPress={() => {
                      if (!newMenuTitle.trim()) return;
                      addMenuToChef(chef.id, {
                        title: newMenuTitle.trim(),
                        subtitle: 'Cardápio personalizado criado pelo chef',
                        pricePerGuest: Math.max(60, parseInt(newMenuPrice, 10) || 150),
                        minGuests: 4,
                        durationHours: 4,
                        dietaryTags: ['Adaptável'],
                        courses: ['Entrada do chef', 'Prato principal artesanal', 'Sobremesa autoral'],
                      });
                      setNewMenuTitle('');
                    }}
                  />
                  <Divider />
                  {chef.menus.map((m) => (
                    <View key={m.id} style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary }]}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.menuTitle, { color: palette.text, flex: 1 }]}>{m.title}</Text>
                        <Text style={[styles.priceTxt, { color: palette.primary }]}>
                          {formatBRL(m.pricePerGuest)}/p
                        </Text>
                        {chef.menus.length > 1 ? (
                          <Pressable
                            onPress={() => deleteMenuFromChef(chef.id, m.id)}
                            hitSlop={8}
                            accessibilityLabel={`Remover cardápio ${m.title}`}
                          >
                            <Ionicons name="trash-outline" size={18} color={palette.danger} />
                          </Pressable>
                        ) : null}
                      </View>
                      <Text style={[styles.sub, { color: palette.textSecondary }]}>{m.subtitle}</Text>
                    </View>
                  ))}
                  <Divider />
                  <Text style={[styles.menuTitle, { color: palette.text }]}>Adicionar prato ao portfólio</Text>
                  <TextInput
                    value={newDishName}
                    onChangeText={setNewDishName}
                    placeholder="Nome do prato (ex: Risoto de Funghi)"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                  <TextInput
                    value={newDishDesc}
                    onChangeText={setNewDishDesc}
                    placeholder="Descrição curta dos ingredientes"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                  />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {(['Entrada', 'Principal', 'Sobremesa', 'Assado'] as const).map((courseOpt) => (
                      <Chip
                        key={courseOpt}
                        label={courseOpt}
                        selected={newDishCourse === courseOpt}
                        onPress={() => setNewDishCourse(courseOpt)}
                      />
                    ))}
                  </ScrollView>
                  <Button
                    label="Adicionar prato ao portfólio"
                    variant="outline"
                    onPress={() => {
                      if (!newDishName.trim()) return;
                      addDishToPortfolio({
                        chefId: chef.id,
                        categoryId: chef.categories[0] ?? 'chef-em-casa',
                        name: newDishName.trim(),
                        description: newDishDesc.trim() || 'Preparo autoral do chef com ingredientes frescos.',
                        image: chefDishes[0]?.image ?? chef.coverImage,
                        course: newDishCourse,
                        priceEstimate: chef.startingPrice,
                        prepTimeMin: 45,
                        dietaryTags: ['Autêntico'],
                      });
                      setNewDishName('');
                      setNewDishDesc('');
                    }}
                  />
                  <Text style={[styles.menuTitle, { color: palette.text }]}>Portfólio ({chefDishes.length})</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                    {chefDishes.map((d) => (
                      <View key={d.id} style={{ width: 150, gap: 4 }}>
                        <CleanImage uri={d.image} style={{ width: 150, height: 100, borderRadius: Radii.md }} />
                        <Text style={[styles.sub, { color: palette.text }]} numberOfLines={2}>{d.name}</Text>
                      </View>
                    ))}
                  </ScrollView>
                </>
              ) : null}

              {activeSheet === 'servicos' ? (
                <>
                  <Text style={[styles.menuTitle, { color: palette.text }]}>Preço inicial por pessoa (R$)</Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={startingPrice}
                      onChangeText={setStartingPrice}
                      keyboardType="numeric"
                      style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <Button
                      label="Salvar"
                      onPress={() =>
                        updateProChefProfile(chef.id, {
                          startingPrice: Math.max(50, parseInt(startingPrice, 10) || chef.startingPrice),
                        })
                      }
                    />
                  </View>
                  <Divider />
                  <Text style={[styles.menuTitle, { color: palette.text }]}>Serviços ativos</Text>
                  {chef.services.map((s) => (
                    <StatusPill key={s} label={s} tone="primary" />
                  ))}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={newService}
                      onChangeText={setNewService}
                      placeholder="Novo serviço (ex: Workshop de Massas)"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <Button
                      label="Incluir"
                      onPress={() => {
                        if (!newService.trim()) return;
                        updateProChefProfile(chef.id, {
                          services: [...chef.services, newService.trim()],
                        });
                        setNewService('');
                      }}
                    />
                  </View>
                </>
              ) : null}

              {activeSheet === 'propostas' ? (
                <>
                  <View style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary, gap: 8 }]}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>Nova proposta comercial</Text>
                    <TextInput
                      value={propClient}
                      onChangeText={setPropClient}
                      placeholder="Nome do cliente (ex: Mariana Silva)"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                    />
                    <View style={{ flexDirection: 'row', gap: 8 }}>
                      <TextInput
                        value={propGuests}
                        onChangeText={setPropGuests}
                        keyboardType="numeric"
                        placeholder="Convidados"
                        placeholderTextColor={palette.textMuted}
                        style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                      />
                      <TextInput
                        value={propTotal}
                        onChangeText={setPropTotal}
                        keyboardType="numeric"
                        placeholder="Valor total (R$)"
                        placeholderTextColor={palette.textMuted}
                        style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                      />
                    </View>
                    <TextInput
                      value={propNote}
                      onChangeText={setPropNote}
                      placeholder="Observação do chef para o chat"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                    />
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>Restrições atendidas na proposta</Text>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      {ALLERGY_OPTIONS.slice(0, 5).map((tag) => (
                        <Chip
                          key={tag}
                          label={tag}
                          selected={propAllergies.includes(tag)}
                          onPress={() =>
                            setPropAllergies((prev) =>
                              prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]
                            )
                          }
                        />
                      ))}
                    </View>
                    <Button
                      label="Criar e enviar no chat"
                      onPress={() => {
                        const parsedGuests = Number(propGuests);
                        const parsedTotal = Number(propTotal);
                        if (!isValidIntegerGuests(parsedGuests)) {
                          showToast('Convidados inválidos', 'Informe um número inteiro positivo de convidados.', 'warning');
                          return;
                        }
                        if (!isFiniteNonNegative(parsedTotal) || parsedTotal < 100) {
                          showToast('Valor inválido', 'Informe um valor monetário finito (mín. R$ 100).', 'warning');
                          return;
                        }
                        const defaultMenu = chef.menus[0];
                        createProProposal({
                          chefId: chef.id,
                          clientName: propClient.trim() || 'Camila Duarte',
                          serviceType: chef.services[0] ?? 'Jantar personalizado',
                          menuId: defaultMenu?.id,
                          menuTitle: defaultMenu?.title,
                          durationHours: defaultMenu?.durationHours,
                          date: chef.availableDates[0] ?? getRelativeIsoDate(5),
                          time: '20:00',
                          guests: parsedGuests,
                          allergies: propAllergies,
                          estimatedTotal: parsedTotal,
                          chefNote: propNote.trim() || 'Cardápio personalizado com ingredientes selecionados.',
                        });
                        setPropClient('');
                        setPropNote('');
                        setPropAllergies([]);
                      }}
                    />
                  </View>
                  {myProposals.map((p) => (
                    <View key={p.id} style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary }]}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.menuTitle, { color: palette.text }]}>{p.code} · {p.clientName}</Text>
                        <StatusPill label={p.status} tone="primary" />
                      </View>
                      <Text style={[styles.sub, { color: palette.textSecondary }]}>
                        {p.menuTitle ?? p.serviceType} · {formatDateBR(p.date)} · {p.guests} pessoas · {formatBRL(p.estimatedTotal)}
                      </Text>
                      {p.allergies.length > 0 ? (
                        <Text style={[styles.sub, { color: palette.warning }]}>
                          Restrições: {p.allergies.join(', ')}
                        </Text>
                      ) : null}
                      {p.status === 'solicitado' ? (
                        <Button
                          label="Enviar orçamento"
                          size="sm"
                          onPress={() => updateProposalStatus(p.id, 'enviada')}
                        />
                      ) : null}
                    </View>
                  ))}
                </>
              ) : null}

              {activeSheet === 'compras' ? (
                <>
                  {chef.menus[0] ? (
                    <Button
                      label={`Escalar lista (${chef.menus[0].title} · ${Math.max(2, parseInt(guests, 10) || 8)} pessoas)`}
                      variant="outline"
                      size="sm"
                      onPress={() => {
                        const scaled = scaleMenuShoppingList(chef.menus[0], Math.max(2, parseInt(guests, 10) || 8));
                        scaled.forEach((item) =>
                          addShoppingItem({
                            name: item.name,
                            quantity: item.quantity,
                            category: item.category,
                            estimatedCost: item.estimatedCost,
                          })
                        );
                        showToast('Lista escalada', `${scaled.length} grupos de insumos adicionados.`, 'success');
                      }}
                    />
                  ) : null}
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={shopName}
                      onChangeText={setShopName}
                      placeholder="Ingrediente"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <TextInput
                      value={shopQty}
                      onChangeText={setShopQty}
                      placeholder="Qtd"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { width: 84, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <Button
                      label="+"
                      onPress={() => {
                        if (!shopName.trim()) return;
                        addShoppingItem({
                          name: shopName.trim(),
                          quantity: shopQty.trim() || '1 un',
                          category: 'Mercearia',
                          estimatedCost: 35,
                        });
                        setShopName('');
                        setShopQty('');
                      }}
                    />
                  </View>
                  {proSettings.shoppingList.map((item) => (
                    <Pressable
                      key={item.id}
                      onPress={() => toggleShoppingItem(item.id)}
                      style={[styles.itemBox, styles.rowBetween, { backgroundColor: palette.surfaceSecondary }]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text
                          style={[
                            styles.menuTitle,
                            {
                              color: item.checked ? palette.textMuted : palette.text,
                              textDecorationLine: item.checked ? 'line-through' : 'none',
                            },
                          ]}
                        >
                          {item.name} · {item.quantity}
                        </Text>
                        <Text style={[styles.sub, { color: palette.textMuted }]}>
                          {formatBRL(item.estimatedCost)}
                        </Text>
                      </View>
                      <Pressable onPress={() => removeShoppingItem(item.id)} hitSlop={8}>
                        <Ionicons name="trash-outline" size={18} color={palette.danger} />
                      </Pressable>
                    </Pressable>
                  ))}

                  <Divider />
                  <Text style={[styles.menuTitle, { color: palette.text }]}>
                    Registro de desperdício & custo ({wasteLogs.length})
                  </Text>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={wasteItem}
                      onChangeText={setWasteItem}
                      placeholder="Insumo perdido"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <TextInput
                      value={wasteLoss}
                      onChangeText={setWasteLoss}
                      keyboardType="numeric"
                      placeholder="R$"
                      placeholderTextColor={palette.textMuted}
                      style={[styles.input, { width: 70, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <Button
                      label="Registrar"
                      size="sm"
                      onPress={() => {
                        if (!wasteItem.trim()) return;
                        logWasteCost({
                          item: wasteItem.trim(),
                          wastedQty: wasteQty,
                          estimatedLoss: Math.max(1, parseFloat(wasteLoss) || 20),
                          reason: 'Sobra ou ajuste de porcionamento',
                        });
                        setWasteItem('');
                        setWasteQty('500 g');
                      }}
                    />
                  </View>
                  {wasteLogs.slice(0, 4).map((wl) => (
                    <View key={wl.id} style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary }]}>
                      <View style={styles.rowBetween}>
                        <Text style={[styles.menuTitle, { color: palette.text }]}>
                          {wl.item} · {wl.wastedQty}
                        </Text>
                        <Text style={[styles.sub, { color: palette.danger }]}>-{formatBRL(wl.estimatedLoss)}</Text>
                      </View>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>{wl.reason}</Text>
                    </View>
                  ))}
                </>
              ) : null}

              {activeSheet === 'custos' ? (
                <>
                  <View style={styles.calcGrid}>
                    <View style={styles.calcCol}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Convidados</Text>
                      <TextInput value={guests} onChangeText={setGuests} keyboardType="numeric" style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} />
                    </View>
                    <View style={styles.calcCol}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Preço/p</Text>
                      <TextInput value={pricePerGuest} onChangeText={setPricePerGuest} keyboardType="numeric" style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} />
                    </View>
                    <View style={styles.calcCol}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Insumo/p</Text>
                      <TextInput value={costPerGuest} onChangeText={setCostPerGuest} keyboardType="numeric" style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} />
                    </View>
                    <View style={styles.calcCol}>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>Desloc./Aux</Text>
                      <TextInput value={opsCost} onChangeText={setOpsCost} keyboardType="numeric" style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]} />
                    </View>
                  </View>
                  <View style={[styles.itemBox, { backgroundColor: palette.primarySoft }]}>
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>
                      Receita bruta: {formatBRL(margin.grossRevenue)} · Insumos: {formatBRL(margin.ingredientsTotal)}
                    </Text>
                    <Text style={[styles.sheetTitle, { color: palette.primary }]}>
                      Lucro líquido: {formatBRL(margin.netProfit)} ({margin.marginPercent}%)
                    </Text>
                  </View>
                  {myActivePaidBooking ? (
                    <View style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary, gap: 8 }]}>
                      <Text style={[styles.menuTitle, { color: palette.text }]}>
                        Solicitar despesa extra ({myActivePaidBooking.code})
                      </Text>
                      <Text style={[styles.sub, { color: palette.textMuted }]}>
                        Só entra no repasse após aprovação explícita do cliente.
                      </Text>
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        <TextInput
                          value={extraDesc}
                          onChangeText={setExtraDesc}
                          placeholder="Descrição (ex: Gelo ou corte extra)"
                          placeholderTextColor={palette.textMuted}
                          style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                        />
                        <TextInput
                          value={extraAmount}
                          onChangeText={setExtraAmount}
                          keyboardType="numeric"
                          placeholder="R$"
                          placeholderTextColor={palette.textMuted}
                          style={[styles.input, { width: 70, color: palette.text, borderColor: palette.border, backgroundColor: palette.surface }]}
                        />
                      </View>
                      <Button
                        label="Enviar pedido ao cliente"
                        size="sm"
                        onPress={() => {
                          const amt = parseFloat(extraAmount.replace(',', '.'));
                          if (extraDesc.trim() && Number.isFinite(amt) && amt > 0) {
                            requestExtraExpense(myActivePaidBooking.id, extraDesc.trim(), amt, 'Comprovante anexo (Demo)');
                            setExtraDesc('');
                            setExtraAmount('');
                          }
                        }}
                      />
                    </View>
                  ) : null}
                </>
              ) : null}

              {activeSheet === 'assistente' ? (
                <>
                  <StatusPill label="Assistente em modo demonstração" tone="neutral" />
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                    {[
                      'Sugira um cardápio para 8 pessoas',
                      'Calcule margem de lucro para 10 pessoas',
                      'Elabore uma proposta comercial',
                      'Monte uma lista de compras para 6 pessoas',
                    ].map((p) => (
                      <Chip
                        key={p}
                        label={p}
                        selected={aiInput === p}
                        onPress={() => {
                          setAiInput(p);
                          setAiReply(generateProAIResponse(p, chef.name));
                        }}
                      />
                    ))}
                  </ScrollView>
                  <View style={{ flexDirection: 'row', gap: 8 }}>
                    <TextInput
                      value={aiInput}
                      onChangeText={setAiInput}
                      style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.surfaceSecondary }]}
                    />
                    <Button
                      label="Gerar"
                      onPress={() => setAiReply(generateProAIResponse(aiInput, chef.name))}
                    />
                  </View>
                  <View style={[styles.itemBox, { backgroundColor: palette.surfaceSecondary }]}>
                    <Text style={[styles.menuTitle, { color: palette.text }]}>{aiReply.title}</Text>
                    <Text style={[styles.sub, { color: palette.textSecondary }]}>{aiReply.summary}</Text>
                    {aiReply.sections.map((sec) => (
                      <View key={sec.heading} style={{ gap: 4, marginTop: 4 }}>
                        <Text style={[styles.menuTitle, { color: palette.primary }]}>{sec.heading}</Text>
                        {sec.bullets.map((b) => (
                          <Text key={b} style={[styles.sub, { color: palette.text }]}>• {b}</Text>
                        ))}
                      </View>
                    ))}
                    {aiReply.copyableText ? (
                      <Button
                        label="Copiar texto pronto"
                        size="sm"
                        variant="outline"
                        onPress={() => showToast('Copiado!', 'Texto pronto para o chat.')}
                      />
                    ) : null}
                  </View>
                </>
              ) : null}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 18, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820, gap: 18 },
  title: { fontFamily: Fonts.bold, fontSize: 25 },
  sub: { fontFamily: Fonts.regular, fontSize: 13.5, lineHeight: 19 },
  menuRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 15, borderRadius: Radii.lg, borderWidth: 1 },
  menuIcon: { width: 42, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  menuTitle: { fontFamily: Fonts.bold, fontSize: 15.5 },
  modalBackdrop: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  modalSheet: { width: '100%', maxWidth: 640, maxHeight: '85%', borderTopLeftRadius: Radii.xl, borderTopRightRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
  sheetTitle: { fontFamily: Fonts.bold, fontSize: 19 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.regular, fontSize: 14.5 },
  itemBox: { borderRadius: Radii.md, padding: 12, gap: 6 },
  priceTxt: { fontFamily: Fonts.bold, fontSize: 15 },
  calcGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  calcCol: { flexGrow: 1, minWidth: 90, gap: 4 },
});

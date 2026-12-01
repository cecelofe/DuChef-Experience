import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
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
  Chip,
  DuBadge,
  DuButton,
  DuCard,
  SectionHeader,
  SmartImage,
} from '@/src/components/ui/Primitives';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, Radii } from '@/src/theme/tokens';
import { ShoppingItem } from '@/src/types/duchef';

export default function ProStudioScreen() {
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    dishes,
    proSettings,
    proPlans,
    updateProChefProfile,
    addMenuToChef,
    toggleShoppingItem,
    addShoppingItem,
    removeShoppingItem,
    requestSimulatedWithdrawal,
    switchProPlan,
  } = useDuChef();

  const chef = chefs.find((c) => c.id === proSettings.activeChefId) ?? chefs[0];
  const chefDishes = dishes.filter((d) => d.chefId === chef.id);

  const [section, setSection] = useState<'perfil' | 'cardapios' | 'compras' | 'carteira'>('perfil');

  // Profile form state
  const [title, setTitle] = useState(chef.title);
  const [bio, setBio] = useState(chef.bio);
  const [startingPrice, setStartingPrice] = useState(String(chef.startingPrice));
  const [newSpecialty, setNewSpecialty] = useState('');
  const [newService, setNewService] = useState('');

  // New Menu form state
  const [menuTitle, setMenuTitle] = useState('');
  const [menuSubtitle, setMenuSubtitle] = useState('');
  const [menuPrice, setMenuPrice] = useState('165');
  const [menuCourse1, setMenuCourse1] = useState('');
  const [menuCourse2, setMenuCourse2] = useState('');
  const [menuCourse3, setMenuCourse3] = useState('');

  // Shopping item form state
  const [shopName, setShopName] = useState('');
  const [shopQty, setShopQty] = useState('');
  const [shopCost, setShopCost] = useState('45');
  const [shopCat, setShopCat] = useState<ShoppingItem['category']>('Hortifruti');

  // Withdrawal modal state
  const [withdrawModal, setWithdrawModal] = useState(false);
  const [withdrawAmt, setWithdrawAmt] = useState('1500');
  const [withdrawBank, setWithdrawBank] = useState('Conta Itaú •••• 4821 (Pix Demo)');

  const shoppingTotal = proSettings.shoppingList.reduce((acc, i) => acc + i.estimatedCost, 0);

  const saveProfile = () => {
    updateProChefProfile(chef.id, {
      title: title.trim() || chef.title,
      bio: bio.trim() || chef.bio,
      startingPrice: Math.max(50, parseInt(startingPrice, 10) || chef.startingPrice),
    });
  };

  const addSpec = () => {
    if (!newSpecialty.trim()) return;
    updateProChefProfile(chef.id, {
      specialties: [...chef.specialties, newSpecialty.trim()],
    });
    setNewSpecialty('');
  };

  const addSrv = () => {
    if (!newService.trim()) return;
    updateProChefProfile(chef.id, {
      services: [...chef.services, newService.trim()],
    });
    setNewService('');
  };

  const createMenu = () => {
    if (!menuTitle.trim()) return;
    addMenuToChef(chef.id, {
      title: menuTitle.trim(),
      subtitle: menuSubtitle.trim() || 'Menu autoral personalizado',
      pricePerGuest: Math.max(60, parseInt(menuPrice, 10) || 150),
      minGuests: 4,
      durationHours: 4,
      dietaryTags: ['Personalizável'],
      courses: [
        menuCourse1.trim() || 'Entrada sazonal do chef',
        menuCourse2.trim() || 'Prato principal artesanal',
        menuCourse3.trim() || 'Sobremesa autoral',
      ],
    });
    setMenuTitle('');
    setMenuSubtitle('');
    setMenuCourse1('');
    setMenuCourse2('');
    setMenuCourse3('');
  };

  const handleAddShopItem = () => {
    if (!shopName.trim()) return;
    addShoppingItem({
      name: shopName.trim(),
      quantity: shopQty.trim() || '1 un',
      category: shopCat,
      estimatedCost: Math.max(1, parseInt(shopCost, 10) || 25),
      bookingCode: 'DC-2026-841',
    });
    setShopName('');
    setShopQty('');
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      <ScrollView
        contentContainerStyle={[
          styles.scroll,
          { paddingTop: Math.max(insets.top + 12, 20), paddingBottom: 40 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          <Text style={[styles.pageTitle, { color: palette.text }]}>Gestão Profissional</Text>

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            <Chip
              label="Perfil & Serviços"
              icon="person-outline"
              selected={section === 'perfil'}
              onPress={() => setSection('perfil')}
            />
            <Chip
              label="Cardápios & Portfólio"
              icon="restaurant-outline"
              selected={section === 'cardapios'}
              onPress={() => setSection('cardapios')}
            />
            <Chip
              label="Lista de Compras"
              icon="basket-outline"
              selected={section === 'compras'}
              onPress={() => setSection('compras')}
            />
            <Chip
              label="Carteira & Planos"
              icon="wallet-outline"
              selected={section === 'carteira'}
              onPress={() => setSection('carteira')}
            />
          </ScrollView>

          {/* PROFILE, SPECIALTIES, SERVICES & PRICING */}
          {section === 'perfil' ? (
            <View style={{ gap: 16 }}>
              <DuCard style={{ gap: 12 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  Perfil & Definição de Preços
                </Text>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>Título profissional</Text>
                  <TextInput
                    value={title}
                    onChangeText={setTitle}
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>Apresentação (Bio)</Text>
                  <TextInput
                    value={bio}
                    onChangeText={setBio}
                    multiline
                    style={[styles.input, { minHeight: 80, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                </View>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: palette.textSecondary }]}>Valor inicial por pessoa (R$)</Text>
                  <TextInput
                    value={startingPrice}
                    onChangeText={setStartingPrice}
                    keyboardType="numeric"
                    style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                </View>
                <DuButton label="Salvar perfil profissional" icon="checkmark" onPress={saveProfile} />
              </DuCard>

              <DuCard style={{ gap: 12 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Especialidades</Text>
                <View style={styles.wrapRow}>
                  {chef.specialties.map((sp) => (
                    <DuBadge key={sp} label={sp} tone="gold" />
                  ))}
                </View>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={newSpecialty}
                    onChangeText={setNewSpecialty}
                    placeholder="Nova especialidade..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                  <DuButton label="Adicionar" size="sm" onPress={addSpec} />
                </View>
              </DuCard>

              <DuCard style={{ gap: 12 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Serviços oferecidos</Text>
                {chef.services.map((srv) => (
                  <View key={srv} style={styles.serviceRow}>
                    <Ionicons name="checkmark-circle" size={16} color={palette.success} />
                    <Text style={[styles.bodyTxt, { color: palette.text }]}>{srv}</Text>
                  </View>
                ))}
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={newService}
                    onChangeText={setNewService}
                    placeholder="Novo formato de serviço..."
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                  <DuButton label="Adicionar" size="sm" onPress={addSrv} />
                </View>
              </DuCard>
            </View>
          ) : null}

          {/* MENUS & PORTFOLIO */}
          {section === 'cardapios' ? (
            <View style={{ gap: 16 }}>
              <DuCard style={{ gap: 10 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Criar novo cardápio</Text>
                <TextInput
                  value={menuTitle}
                  onChangeText={setMenuTitle}
                  placeholder="Nome do cardápio (ex: Degustação Outono)"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <TextInput
                  value={menuSubtitle}
                  onChangeText={setMenuSubtitle}
                  placeholder="Descrição breve"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <TextInput
                  value={menuPrice}
                  onChangeText={setMenuPrice}
                  keyboardType="numeric"
                  placeholder="Preço por convidado (R$)"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <TextInput
                  value={menuCourse1}
                  onChangeText={setMenuCourse1}
                  placeholder="Entrada"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <TextInput
                  value={menuCourse2}
                  onChangeText={setMenuCourse2}
                  placeholder="Prato principal"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <TextInput
                  value={menuCourse3}
                  onChangeText={setMenuCourse3}
                  placeholder="Sobremesa"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <DuButton label="Publicar cardápio" variant="gold" icon="add-circle" onPress={createMenu} />
              </DuCard>

              <SectionHeader title={`Cardápios ativos (${chef.menus.length})`} />
              {chef.menus.map((m) => (
                <DuCard key={m.id} style={{ gap: 6 }}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.secTitle, { color: palette.text }]}>{m.title}</Text>
                    <DuBadge label={`${formatBRL(m.pricePerGuest)}/p`} tone="forest" />
                  </View>
                  <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>{m.subtitle}</Text>
                  {m.courses.map((c, idx) => (
                    <Text key={c} style={[styles.smallTxt, { color: palette.textSecondary }]}>
                      {idx + 1}. {c}
                    </Text>
                  ))}
                </DuCard>
              ))}

              <SectionHeader title={`Portfólio de pratos (${chefDishes.length})`} />
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12 }}>
                {chefDishes.map((dish) => (
                  <View
                    key={dish.id}
                    style={[styles.dishCard, { backgroundColor: palette.card, borderColor: palette.border }]}
                  >
                    <SmartImage uri={dish.image} style={styles.dishImg} />
                    <View style={{ padding: 10, gap: 4 }}>
                      <DuBadge label={dish.course} tone="muted" />
                      <Text style={[styles.dishName, { color: palette.text }]} numberOfLines={2}>
                        {dish.name}
                      </Text>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {/* SHOPPING LIST */}
          {section === 'compras' ? (
            <View style={{ gap: 16 }}>
              <DuCard style={{ gap: 10 }}>
                <View style={styles.rowBetween}>
                  <View>
                    <Text style={[styles.secTitle, { color: palette.text }]}>
                      Lista de compras · Evento DC-2026-841
                    </Text>
                    <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                      Custo estimado de insumos: {formatBRL(shoppingTotal)}
                    </Text>
                  </View>
                  <DuBadge
                    label={`${proSettings.shoppingList.filter((i) => i.checked).length}/${proSettings.shoppingList.length}`}
                    tone="gold"
                  />
                </View>

                {proSettings.shoppingList.map((item) => (
                  <Pressable
                    key={item.id}
                    onPress={() => toggleShoppingItem(item.id)}
                    style={[
                      styles.shopRow,
                      {
                        backgroundColor: palette.background,
                        borderColor: item.checked ? palette.success : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={item.checked ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={item.checked ? palette.success : palette.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text
                        style={[
                          styles.bodyTxt,
                          {
                            color: item.checked ? palette.textMuted : palette.text,
                            textDecorationLine: item.checked ? 'line-through' : 'none',
                          },
                        ]}
                      >
                        {item.name} · {item.quantity}
                      </Text>
                      <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                        {item.category} · {formatBRL(item.estimatedCost)}
                      </Text>
                    </View>
                    <Pressable onPress={() => removeShoppingItem(item.id)} hitSlop={8}>
                      <Ionicons name="trash-outline" size={17} color={palette.danger} />
                    </Pressable>
                  </Pressable>
                ))}
              </DuCard>

              <DuCard style={{ gap: 10 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Adicionar insumo</Text>
                <TextInput
                  value={shopName}
                  onChangeText={setShopName}
                  placeholder="Ingrediente (ex: Azeite trufado)"
                  placeholderTextColor={palette.textMuted}
                  style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                />
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={shopQty}
                    onChangeText={setShopQty}
                    placeholder="Qtd (ex: 250 ml)"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { flex: 1, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                  <TextInput
                    value={shopCost}
                    onChangeText={setShopCost}
                    keyboardType="numeric"
                    placeholder="Custo R$"
                    placeholderTextColor={palette.textMuted}
                    style={[styles.input, { width: 100, color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
                  />
                </View>
                <View style={styles.wrapRow}>
                  {(['Hortifruti', 'Proteínas', 'Laticínios', 'Mercearia', 'Bebidas'] as const).map((cat) => (
                    <Chip key={cat} label={cat} selected={shopCat === cat} onPress={() => setShopCat(cat)} />
                  ))}
                </View>
                <DuButton label="Incluir na lista" onPress={handleAddShopItem} />
              </DuCard>
            </View>
          ) : null}

          {/* DIGITAL WALLET & DUCHEF PRO PLANS */}
          {section === 'carteira' ? (
            <View style={{ gap: 16 }}>
              <View style={[styles.walletCard, { backgroundColor: '#0F2E24', borderColor: '#C9A66B' }]}>
                <DuBadge label="Carteira Digital Demonstrativa" tone="gold" icon="wallet" />
                <Text style={styles.walletAmt}>{formatBRL(proSettings.walletBalance)}</Text>
                <Text style={styles.walletSub}>
                  Disponível para saque simulado · {formatBRL(proSettings.pendingBalance)} a liberar
                </Text>
                <DuButton
                  label="Solicitar saque simulado"
                  variant="gold"
                  icon="cash-outline"
                  onPress={() => setWithdrawModal(true)}
                  fullWidth
                />
              </View>

              <DuCard style={{ gap: 10 }}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Extrato demonstrativo</Text>
                {proSettings.transactions.map((tx) => (
                  <View
                    key={tx.id}
                    style={[styles.txRow, { borderBottomColor: palette.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.bodyTxt, { color: palette.text }]}>{tx.title}</Text>
                      <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                        {tx.date} · {tx.status}
                      </Text>
                    </View>
                    <Text
                      style={[
                        styles.txAmount,
                        { color: tx.amount >= 0 ? palette.success : palette.danger },
                      ]}
                    >
                      {tx.amount >= 0 ? '+' : ''}
                      {formatBRL(tx.amount)}
                    </Text>
                  </View>
                ))}
              </DuCard>

              <SectionHeader
                title="Planos de Assinatura DuChef Pro"
                subtitle="Alterne livremente na demonstração para comparar benefícios"
              />
              {proPlans.map((plan) => {
                const current = proSettings.activePlanId === plan.id;
                return (
                  <DuCard
                    key={plan.id}
                    style={{
                      gap: 10,
                      borderColor: current ? palette.champagne : palette.border,
                      borderWidth: current ? 2 : 1,
                    }}
                  >
                    <View style={styles.rowBetween}>
                      <View>
                        <Text style={[styles.secTitle, { color: palette.text }]}>{plan.name}</Text>
                        <Text style={[styles.smallTxt, { color: palette.textSecondary }]}>
                          {plan.tagline}
                        </Text>
                      </View>
                      {current ? (
                        <DuBadge label="Plano atual" tone="forest" />
                      ) : plan.badge ? (
                        <DuBadge label={plan.badge} tone="gold" />
                      ) : null}
                    </View>
                    <Text style={[styles.planPrice, { color: palette.forest }]}>
                      {plan.monthlyPrice === 0 ? 'Gratuito' : `${formatBRL(plan.monthlyPrice)}/mês`}
                      <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
                        {' '}· Comissão {plan.commissionRate}%
                      </Text>
                    </Text>
                    {plan.features.map((f) => (
                      <View key={f} style={styles.serviceRow}>
                        <Ionicons name="checkmark-circle" size={16} color={palette.champagneDark} />
                        <Text style={[styles.smallTxt, { color: palette.textSecondary, flex: 1 }]}>
                          {f}
                        </Text>
                      </View>
                    ))}
                    {!current ? (
                      <DuButton
                        label={`Migrar para ${plan.name} (Demo)`}
                        variant="outline"
                        onPress={() => switchProPlan(plan.id)}
                      />
                    ) : null}
                  </DuCard>
                );
              })}
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Simulated Withdrawal Modal */}
      <Modal visible={withdrawModal} transparent animationType="fade" onRequestClose={() => setWithdrawModal(false)}>
        <View style={[styles.modalBackdrop, { backgroundColor: palette.overlay }]}>
          <View style={[styles.modalSheet, { backgroundColor: palette.surface, borderColor: palette.border }]}>
            <View style={styles.rowBetween}>
              <Text style={[styles.secTitle, { color: palette.text }]}>Solicitar saque simulado</Text>
              <Pressable onPress={() => setWithdrawModal(false)} hitSlop={8}>
                <Ionicons name="close" size={22} color={palette.textSecondary} />
              </Pressable>
            </View>
            <Text style={[styles.smallTxt, { color: palette.textMuted }]}>
              Saldo disponível: {formatBRL(proSettings.walletBalance)}. Nenhuma transferência bancária real será feita.
            </Text>
            <TextInput
              value={withdrawAmt}
              onChangeText={setWithdrawAmt}
              keyboardType="numeric"
              placeholder="Valor do saque (R$)"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
            />
            <TextInput
              value={withdrawBank}
              onChangeText={setWithdrawBank}
              placeholder="Conta de destino (demo)"
              placeholderTextColor={palette.textMuted}
              style={[styles.input, { color: palette.text, borderColor: palette.border, backgroundColor: palette.background }]}
            />
            <DuButton
              label="Confirmar saque demonstrativo"
              variant="gold"
              onPress={() => {
                const ok = requestSimulatedWithdrawal(parseFloat(withdrawAmt) || 0, withdrawBank);
                if (ok) setWithdrawModal(false);
              }}
              fullWidth
            />
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scroll: { paddingHorizontal: 16, alignItems: 'center' },
  container: { width: '100%', maxWidth: 920, gap: 16 },
  pageTitle: { fontFamily: Fonts.displayBold, fontSize: 25 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  field: { gap: 5 },
  label: { fontFamily: Fonts.sansSemiBold, fontSize: 12.5 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 12, paddingVertical: 10, fontFamily: Fonts.sans, fontSize: 14 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  serviceRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  bodyTxt: { fontFamily: Fonts.sansMedium, fontSize: 14 },
  smallTxt: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  dishCard: { width: 175, borderRadius: Radii.lg, borderWidth: 1, overflow: 'hidden' },
  dishImg: { width: '100%', height: 108 },
  dishName: { fontFamily: Fonts.sansBold, fontSize: 13 },
  shopRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 11, borderRadius: Radii.md, borderWidth: 1 },
  walletCard: { borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 10 },
  walletAmt: { color: '#FAF8F4', fontFamily: Fonts.displayBold, fontSize: 34 },
  walletSub: { color: 'rgba(250,248,244,0.78)', fontFamily: Fonts.sans, fontSize: 13 },
  txRow: { flexDirection: 'row', alignItems: 'center', paddingBottom: 10, borderBottomWidth: 1, gap: 10 },
  txAmount: { fontFamily: Fonts.sansBold, fontSize: 14.5 },
  planPrice: { fontFamily: Fonts.displayBold, fontSize: 22 },
  modalBackdrop: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  modalSheet: { width: '100%', maxWidth: 440, borderRadius: Radii.xl, borderWidth: 1, padding: 20, gap: 14 },
});

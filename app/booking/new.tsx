import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Chip, DuBadge, DuButton, DuCard, SmartImage } from '@/src/components/ui/Primitives';
import { ALLERGY_OPTIONS, BOOKING_ADDONS, DEMO_LOCATIONS } from '@/src/data/seed';
import { calculateBookingPrice, validateCoupon } from '@/src/services/pricing';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import { BookingAddon, Coupon, IngredientProvider, PaymentMethod } from '@/src/types/duchef';

const TIME_SLOTS = ['12:00', '13:00', '19:00', '19:30', '20:00', '20:30', '21:00'];

const STEP_LABELS = [
  '1-2 · Profissional & Serviço',
  '3-5 · Data, Convidados & Local',
  '6-8 · Cardápio & Ingredientes',
  '9 · Personalização',
  '10-13 · Orçamento & Confirmação',
];

export default function NewBookingWizardScreen() {
  const params = useLocalSearchParams<{
    chefId?: string;
    menuId?: string;
    date?: string;
    guests?: string;
    service?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    palette,
    chefs,
    coupons,
    userProfile,
    platformSettings,
    createBooking,
    showToast,
  } = useDuChef();

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved'),
    [chefs]
  );

  const [step, setStep] = useState(0);
  const [chefId, setChefId] = useState(params.chefId ?? approvedChefs[0]?.id ?? 'chef-1');
  const chef = approvedChefs.find((c) => c.id === chefId) ?? approvedChefs[0];

  const [serviceType, setServiceType] = useState(
    params.service ?? chef?.services[0] ?? 'Jantar Privado Completo'
  );
  const [date, setDate] = useState(params.date ?? chef?.availableDates[0] ?? '2026-12-05');
  const [time, setTime] = useState('20:00');
  const [guests, setGuests] = useState(Math.max(2, parseInt(params.guests ?? '6', 10) || 6));
  const [address, setAddress] = useState(userProfile.address);

  const [menuId, setMenuId] = useState(params.menuId ?? chef?.menus[0]?.id ?? '');
  const selectedMenu = chef?.menus.find((m) => m.id === menuId) ?? chef?.menus[0];

  const [allergies, setAllergies] = useState<string[]>([]);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [ingredientProvider, setIngredientProvider] = useState<IngredientProvider>('chef');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cartao_simulado');

  const selectedAddons: BookingAddon[] = useMemo(
    () =>
      BOOKING_ADDONS.filter((a) => selectedAddonIds.includes(a.id)).map((a) => ({
        id: a.id,
        label: a.label,
        price: a.price,
      })),
    [selectedAddonIds]
  );

  const pricing = useMemo(
    () =>
      calculateBookingPrice({
        pricePerGuest: selectedMenu?.pricePerGuest ?? chef?.startingPrice ?? 125,
        guests,
        ingredientProvider,
        addons: selectedAddons,
        coupon: appliedCoupon,
        commissionPercent: platformSettings.commissionPercent,
      }),
    [selectedMenu, chef, guests, ingredientProvider, selectedAddons, appliedCoupon, platformSettings.commissionPercent]
  );

  const handleSelectChef = (newChefId: string) => {
    setChefId(newChefId);
    const nextChef = approvedChefs.find((c) => c.id === newChefId);
    if (nextChef) {
      setServiceType(nextChef.services[0] ?? 'Jantar Privado Completo');
      setMenuId(nextChef.menus[0]?.id ?? '');
      setDate(nextChef.availableDates[0] ?? '2026-12-05');
    }
  };

  const toggleAllergy = (a: string) => {
    setAllergies((prev) => (prev.includes(a) ? prev.filter((x) => x !== a) : [...prev, a]));
  };

  const toggleAddon = (id: string) => {
    setSelectedAddonIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplyCoupon = (codeOverride?: string) => {
    const codeToTry = codeOverride ?? couponInput;
    if (codeOverride) setCouponInput(codeOverride);
    const res = validateCoupon(codeToTry, coupons, pricing.subtotalBeforeFee);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setCouponFeedback({ ok: true, msg: res.message });
      showToast('Cupom aplicado!', res.message);
    } else {
      setAppliedCoupon(null);
      setCouponFeedback({ ok: false, msg: res.message });
      showToast('Cupom não aplicado', res.message, 'warning');
    }
  };

  const handleConfirm = () => {
    if (!chef || !selectedMenu) return;
    if (!address.trim()) {
      showToast('Endereço obrigatório', 'Informe o endereço do evento para continuar.', 'error');
      setStep(1);
      return;
    }
    const created = createBooking({
      chefId: chef.id,
      clientName: userProfile.name,
      serviceType,
      menuId: selectedMenu.id,
      menuTitle: selectedMenu.title,
      date,
      time,
      guests,
      address: address.trim(),
      dietaryNotes: dietaryNotes.trim() || 'Sem observações adicionais.',
      allergies,
      ingredientProvider,
      addons: selectedAddons,
      baseSubtotal: pricing.baseSubtotal,
      ingredientsCost: pricing.ingredientsCost,
      addonsTotal: pricing.addonsTotal,
      platformFee: pricing.platformFee,
      discountAmount: pricing.discountAmount,
      couponCode: appliedCoupon?.code,
      totalPrice: pricing.totalPrice,
      paymentMethod,
    });
    router.replace(`/booking/${created.id}`);
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Top Header & Progress */}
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
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => (step > 0 ? setStep(step - 1) : router.back())}
              style={[styles.backBtn, { borderColor: palette.border }]}
            >
              <Ionicons name="arrow-back" size={19} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: palette.text }]}>Contratar Experiência</Text>
              <Text style={[styles.headerSub, { color: palette.champagneDark }]}>
                {STEP_LABELS[step]}
              </Text>
            </View>
            <DuBadge label="Simulação" tone="gold" />
          </View>

          <View style={styles.progressRow}>
            {STEP_LABELS.map((_, idx) => (
              <Pressable
                key={idx}
                onPress={() => setStep(idx)}
                style={[
                  styles.progressBar,
                  { backgroundColor: idx <= step ? palette.champagne : palette.border },
                ]}
              />
            ))}
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.container}>
          {/* STEP 0: Profissional & Serviço */}
          {step === 0 ? (
            <View style={styles.gap16}>
              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  1. Profissional escolhido
                </Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {approvedChefs.slice(0, 10).map((c) => {
                    const active = c.id === chef.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => handleSelectChef(c.id)}
                        style={[
                          styles.chefPickCard,
                          {
                            backgroundColor: active ? palette.forest : palette.background,
                            borderColor: active ? palette.champagne : palette.border,
                          },
                        ]}
                      >
                        <SmartImage uri={c.avatar} style={styles.chefPickAvatar} />
                        <Text
                          style={[
                            styles.chefPickName,
                            { color: active ? '#FAF8F4' : palette.text },
                          ]}
                          numberOfLines={1}
                        >
                          {c.name.replace('Chef ', '')}
                        </Text>
                        <Text
                          style={[
                            styles.chefPickPrice,
                            { color: active ? '#C9A66B' : palette.textMuted },
                          ]}
                        >
                          {formatBRL(c.startingPrice)}/p
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </DuCard>

              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  2. Selecione o formato do serviço
                </Text>
                <View style={styles.gap8}>
                  {chef.services.map((srv) => {
                    const active = serviceType === srv;
                    return (
                      <Pressable
                        key={srv}
                        onPress={() => setServiceType(srv)}
                        style={[
                          styles.optionRow,
                          {
                            backgroundColor: active ? palette.champagneLight : palette.background,
                            borderColor: active ? palette.champagne : palette.border,
                          },
                        ]}
                      >
                        <Ionicons
                          name={active ? 'checkmark-circle' : 'ellipse-outline'}
                          size={20}
                          color={active ? palette.forest : palette.textMuted}
                        />
                        <Text style={[styles.optionTxt, { color: palette.text }]}>{srv}</Text>
                      </Pressable>
                    );
                  })}
                </View>
              </DuCard>
            </View>
          ) : null}

          {/* STEP 1: Data, Horário, Convidados & Endereço */}
          {step === 1 ? (
            <View style={styles.gap16}>
              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  3. Data e horário da experiência
                </Text>
                <View style={styles.wrapRow}>
                  {chef.availableDates.map((iso) => (
                    <Chip
                      key={iso}
                      label={formatDateBR(iso)}
                      selected={date === iso}
                      onPress={() => setDate(iso)}
                    />
                  ))}
                </View>
                <Text style={[styles.fieldLabel, { color: palette.textSecondary, marginTop: 4 }]}>
                  Horário de início do serviço
                </Text>
                <View style={styles.wrapRow}>
                  {TIME_SLOTS.map((slot) => (
                    <Chip
                      key={slot}
                      label={slot}
                      selected={time === slot}
                      onPress={() => setTime(slot)}
                    />
                  ))}
                </View>
              </DuCard>

              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  4. Número de convidados
                </Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => setGuests((g) => Math.max(2, g - 1))}
                    style={[styles.stepperBtn, { borderColor: palette.border }]}
                  >
                    <Ionicons name="remove" size={20} color={palette.text} />
                  </Pressable>
                  <View style={{ alignItems: 'center' }}>
                    <Text style={[styles.stepperVal, { color: palette.text }]}>{guests}</Text>
                    <Text style={[styles.smallMuted, { color: palette.textMuted }]}>convidados</Text>
                  </View>
                  <Pressable
                    onPress={() => setGuests((g) => Math.min(50, g + 1))}
                    style={[styles.stepperBtn, { borderColor: palette.border }]}
                  >
                    <Ionicons name="add" size={20} color={palette.text} />
                  </Pressable>
                </View>
              </DuCard>

              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  5. Endereço da experiência
                </Text>
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  style={[
                    styles.textInput,
                    { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
                  ]}
                  placeholder="Rua, número, complemento, bairro e cidade"
                  placeholderTextColor={palette.textMuted}
                />
                <View style={styles.wrapRow}>
                  {DEMO_LOCATIONS.slice(0, 3).map((loc) => (
                    <Chip
                      key={loc.neighborhood}
                      label={loc.neighborhood}
                      selected={address.includes(loc.neighborhood)}
                      onPress={() => setAddress(loc.address)}
                    />
                  ))}
                </View>
              </DuCard>
            </View>
          ) : null}

          {/* STEP 2: Cardápio, Alergias & Ingredientes */}
          {step === 2 ? (
            <View style={styles.gap16}>
              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>6. Escolha o cardápio</Text>
                {chef.menus.map((m) => {
                  const active = m.id === selectedMenu?.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setMenuId(m.id)}
                      style={[
                        styles.menuOption,
                        {
                          backgroundColor: active ? palette.champagneLight : palette.background,
                          borderColor: active ? palette.champagne : palette.border,
                        },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={[styles.menuTitle, { color: palette.text }]}>{m.title}</Text>
                        <Text style={[styles.menuPrice, { color: palette.forest }]}>
                          {formatBRL(m.pricePerGuest)}/p
                        </Text>
                      </View>
                      <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>{m.subtitle}</Text>
                      {m.courses.map((c, idx) => (
                        <Text key={c} style={[styles.courseBullet, { color: palette.textSecondary }]}>
                          {idx + 1}. {c}
                        </Text>
                      ))}
                    </Pressable>
                  );
                })}
              </DuCard>

              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  7. Alergias e restrições alimentares
                </Text>
                <View style={styles.wrapRow}>
                  {ALLERGY_OPTIONS.map((a) => (
                    <Chip
                      key={a}
                      label={a}
                      selected={allergies.includes(a)}
                      onPress={() => toggleAllergy(a)}
                    />
                  ))}
                </View>
                <TextInput
                  value={dietaryNotes}
                  onChangeText={setDietaryNotes}
                  multiline
                  placeholder="Detalhes adicionais (ex: 1 convidado vegetariano, ponto da carne, utensílios disponíveis)..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.textInput,
                    { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </DuCard>

              <DuCard style={styles.gap12}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  8. Quem fornecerá os ingredientes?
                </Text>
                {[
                  {
                    id: 'chef' as const,
                    title: 'Chef fornece todos os ingredientes (+R$ 36/pessoa)',
                    desc: 'Máxima comodidade: o chef seleciona e leva tudo fresco no dia.',
                  },
                  {
                    id: 'conjunto' as const,
                    title: 'Lista conjunta (+R$ 18/pessoa)',
                    desc: 'Chef traz insumos especiais e você mantém itens básicos em casa.',
                  },
                  {
                    id: 'cliente' as const,
                    title: 'Cliente fornece todos os ingredientes (R$ 0)',
                    desc: 'Você recebe a lista detalhada 48h antes pelo chat.',
                  },
                ].map((opt) => {
                  const active = ingredientProvider === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => setIngredientProvider(opt.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: active ? palette.champagneLight : palette.background,
                          borderColor: active ? palette.champagne : palette.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? palette.forest : palette.textMuted}
                      />
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.optionTxt, { color: palette.text }]}>{opt.title}</Text>
                        <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>{opt.desc}</Text>
                      </View>
                    </Pressable>
                  );
                })}
              </DuCard>
            </View>
          ) : null}

          {/* STEP 3: Personalizar a Experiência */}
          {step === 3 ? (
            <DuCard style={styles.gap12}>
              <Text style={[styles.secTitle, { color: palette.text }]}>
                9. Personalize sua experiência
              </Text>
              <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>
                Eleve a noite com serviços extras selecionados (opcionais).
              </Text>
              {BOOKING_ADDONS.map((addon) => {
                const active = selectedAddonIds.includes(addon.id);
                return (
                  <Pressable
                    key={addon.id}
                    onPress={() => toggleAddon(addon.id)}
                    style={[
                      styles.optionRow,
                      {
                        backgroundColor: active ? palette.champagneLight : palette.background,
                        borderColor: active ? palette.champagne : palette.border,
                      },
                    ]}
                  >
                    <Ionicons
                      name={active ? 'checkbox' : 'square-outline'}
                      size={22}
                      color={active ? palette.forest : palette.textMuted}
                    />
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.optionTxt, { color: palette.text }]}>{addon.label}</Text>
                      <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>
                        {addon.description}
                      </Text>
                    </View>
                    <Text style={[styles.addonPrice, { color: palette.forest }]}>
                      +{formatBRL(addon.price)}
                    </Text>
                  </Pressable>
                );
              })}
            </DuCard>
          ) : null}

          {/* STEP 4: Orçamento, Cupom, Pagamento Simulado & Confirmação */}
          {step === 4 ? (
            <View style={styles.gap16}>
              <DuCard style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  10. Orçamento detalhado
                </Text>
                <View style={styles.summaryMeta}>
                  <Text style={[styles.optionTxt, { color: palette.text }]}>
                    {chef.name} · {selectedMenu?.title}
                  </Text>
                  <Text style={[styles.smallMuted, { color: palette.textSecondary }]}>
                    {formatDateBR(date)} às {time} · {guests} convidados
                  </Text>
                </View>

                <View style={styles.rowBetween}>
                  <Text style={[styles.lineKey, { color: palette.textSecondary }]}>
                    Honorário do Chef ({guests}x {formatBRL(selectedMenu?.pricePerGuest ?? chef.startingPrice)})
                  </Text>
                  <Text style={[styles.lineVal, { color: palette.text }]}>
                    {formatBRL(pricing.baseSubtotal)}
                  </Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={[styles.lineKey, { color: palette.textSecondary }]}>
                    Ingredientes ({ingredientProvider})
                  </Text>
                  <Text style={[styles.lineVal, { color: palette.text }]}>
                    {formatBRL(pricing.ingredientsCost)}
                  </Text>
                </View>
                {pricing.addonsTotal > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.lineKey, { color: palette.textSecondary }]}>
                      Personalizações ({selectedAddons.length})
                    </Text>
                    <Text style={[styles.lineVal, { color: palette.text }]}>
                      {formatBRL(pricing.addonsTotal)}
                    </Text>
                  </View>
                ) : null}
                <View style={styles.rowBetween}>
                  <Text style={[styles.lineKey, { color: palette.textSecondary }]}>
                    Taxa de serviço & garantia DuChef
                  </Text>
                  <Text style={[styles.lineVal, { color: palette.text }]}>
                    {formatBRL(pricing.platformFee)}
                  </Text>
                </View>
                {pricing.discountAmount > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.lineKey, { color: palette.success }]}>
                      Cupom {appliedCoupon?.code}
                    </Text>
                    <Text style={[styles.lineVal, { color: palette.success }]}>
                      -{formatBRL(pricing.discountAmount)}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.totalRow, { borderTopColor: palette.border }]}>
                  <Text style={[styles.totalLbl, { color: palette.text }]}>Total simulado</Text>
                  <Text style={[styles.totalVal, { color: palette.forest }]}>
                    {formatBRL(pricing.totalPrice)}
                  </Text>
                </View>
              </DuCard>

              {/* Coupon */}
              <DuCard style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  11. Cupom demonstrativo
                </Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={couponInput}
                    onChangeText={setCouponInput}
                    autoCapitalize="characters"
                    placeholder="Ex: DUCHEF15"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.couponInput,
                      { backgroundColor: palette.background, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                  <DuButton label="Aplicar" onPress={() => handleApplyCoupon()} />
                </View>
                <View style={styles.wrapRow}>
                  {coupons
                    .filter((c) => c.active)
                    .slice(0, 3)
                    .map((c) => (
                      <Chip
                        key={c.code}
                        label={`${c.code} (${c.discountType === 'percent' ? `${c.value}%` : `R$${c.value}`})`}
                        selected={appliedCoupon?.code === c.code}
                        onPress={() => handleApplyCoupon(c.code)}
                      />
                    ))}
                </View>
                {couponFeedback ? (
                  <Text
                    style={[
                      styles.smallMuted,
                      { color: couponFeedback.ok ? palette.success : palette.danger },
                    ]}
                  >
                    {couponFeedback.msg}
                  </Text>
                ) : null}
              </DuCard>

              {/* Simulated Payment */}
              <DuCard style={styles.gap10}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>
                    12. Pagamento simulado
                  </Text>
                  <DuBadge label="Sem cobrança real" tone="warning" />
                </View>
                {[
                  { id: 'cartao_simulado' as const, label: 'Cartão de Crédito Simulado •••• 4242', icon: 'card-outline' },
                  { id: 'pix_simulado' as const, label: 'Pix Instantâneo (Demonstração)', icon: 'qr-code-outline' },
                  { id: 'apple_pay_simulado' as const, label: 'Apple Pay / Carteira Digital (Demo)', icon: 'phone-portrait-outline' },
                ].map((pm) => {
                  const active = paymentMethod === pm.id;
                  return (
                    <Pressable
                      key={pm.id}
                      onPress={() => setPaymentMethod(pm.id)}
                      style={[
                        styles.optionRow,
                        {
                          backgroundColor: active ? palette.champagneLight : palette.background,
                          borderColor: active ? palette.champagne : palette.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={pm.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={palette.forest}
                      />
                      <Text style={[styles.optionTxt, { color: palette.text, flex: 1 }]}>{pm.label}</Text>
                      <Ionicons
                        name={active ? 'checkmark-circle' : 'ellipse-outline'}
                        size={20}
                        color={active ? palette.forest : palette.textMuted}
                      />
                    </Pressable>
                  );
                })}
              </DuCard>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {/* Bottom Wizard Footer */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: palette.surface,
            borderTopColor: palette.border,
            paddingBottom: Math.max(insets.bottom + 10, 14),
          },
        ]}
      >
        <View style={styles.footerInner}>
          <View>
            <Text style={[styles.smallMuted, { color: palette.textMuted }]}>Estimativa atual</Text>
            <Text style={[styles.footerPrice, { color: palette.text }]}>
              {formatBRL(pricing.totalPrice)}
            </Text>
          </View>

          {step < 4 ? (
            <DuButton
              label="Continuar"
              iconRight="arrow-forward"
              onPress={() => setStep((s) => s + 1)}
            />
          ) : (
            <DuButton
              label="Confirmar Contratação"
              variant="gold"
              icon="checkmark-circle"
              onPress={handleConfirm}
            />
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: 16, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 820, gap: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: Fonts.displayBold, fontSize: 20 },
  headerSub: { fontFamily: Fonts.sansSemiBold, fontSize: 12 },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressBar: { flex: 1, height: 4, borderRadius: 4 },
  scrollContent: { padding: 16, paddingBottom: 110, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820 },
  gap16: { gap: 16 },
  gap12: { gap: 12 },
  gap10: { gap: 10 },
  gap8: { gap: 8 },
  secTitle: { fontFamily: Fonts.displayBold, fontSize: 18 },
  chefPickCard: { width: 126, padding: 10, borderRadius: Radii.lg, borderWidth: 1, alignItems: 'center', gap: 6 },
  chefPickAvatar: { width: 52, height: 52, borderRadius: 26 },
  chefPickName: { fontFamily: Fonts.sansBold, fontSize: 12.5, textAlign: 'center' },
  chefPickPrice: { fontFamily: Fonts.sansSemiBold, fontSize: 11.5 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 13, borderRadius: Radii.md, borderWidth: 1 },
  optionTxt: { fontFamily: Fonts.sansSemiBold, fontSize: 14 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  fieldLabel: { fontFamily: Fonts.sansSemiBold, fontSize: 13 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 28, paddingVertical: 6 },
  stepperBtn: { width: 44, height: 44, borderRadius: 22, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepperVal: { fontFamily: Fonts.displayBold, fontSize: 30 },
  smallMuted: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  textInput: { borderWidth: 1, borderRadius: Radii.md, padding: 12, fontFamily: Fonts.sans, fontSize: 14, minHeight: 54 },
  menuOption: { padding: 13, borderRadius: Radii.md, borderWidth: 1, gap: 5 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  menuTitle: { fontFamily: Fonts.displayBold, fontSize: 16 },
  menuPrice: { fontFamily: Fonts.sansBold, fontSize: 15 },
  courseBullet: { fontFamily: Fonts.sans, fontSize: 12.5, lineHeight: 18 },
  addonPrice: { fontFamily: Fonts.sansBold, fontSize: 13.5 },
  summaryMeta: { paddingBottom: 8 },
  lineKey: { fontFamily: Fonts.sans, fontSize: 13.5, flex: 1 },
  lineVal: { fontFamily: Fonts.sansSemiBold, fontSize: 13.5 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 10, marginTop: 4 },
  totalLbl: { fontFamily: Fonts.sansBold, fontSize: 16 },
  totalVal: { fontFamily: Fonts.displayBold, fontSize: 22 },
  couponInput: { flex: 1, borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 13, fontFamily: Fonts.sansSemiBold, fontSize: 14 },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 16, paddingTop: 12, alignItems: 'center' },
  footerInner: { width: '100%', maxWidth: 820, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerPrice: { fontFamily: Fonts.displayBold, fontSize: 21 },
});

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
import { useResponsive } from '@/src/hooks/useResponsive';
import {
  Button,
  Chip,
  CleanImage,
  Divider,
  EmptyState,
  ErrorBanner,
  StatusPill,
} from '@/src/components/ui/CleanPrimitives';
import { ALLERGY_OPTIONS, BOOKING_ADDONS } from '@/src/data/seed';
import { hasScheduleConflict } from '@/src/services/bookingRules';
import {
  ALL_SERVICE_MODALITIES,
  getModalityRule,
  inferModalityFromServiceText,
} from '@/src/services/modalities';
import { calculateBookingPrice, validateCoupon } from '@/src/services/pricing';
import { useDuChef } from '@/src/store/DuChefContext';
import { Fonts, formatBRL, formatDateBR, Radii } from '@/src/theme/tokens';
import {
  Booking,
  BookingAddon,
  Coupon,
  FulfillmentMode,
  IngredientProvider,
  PaymentMethod,
  RecurrenceFrequency,
  ServiceModalityId,
} from '@/src/types/duchef';
import { getRelativeIsoDate, computeServiceScheduleWindow } from '@/src/utils/dates';

const STEPS = [
  '1. Sua experiência',
  '2. Cardápio',
  '3. Revisão',
  '4. Confirmação',
];

const TIME_SLOTS = ['12:00', '13:00', '19:30', '20:00', '20:30'];

export default function BookingFourStepWizard() {
  const params = useLocalSearchParams<{
    chefId?: string;
    menuId?: string;
    date?: string;
    time?: string;
    guests?: string;
    service?: string;
  }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useResponsive();
  const {
    palette,
    chefs,
    dishes,
    bookings,
    coupons,
    userProfile,
    favoriteAddresses,
    platformSettings,
    createBooking,
    createRecurringPlan,
    ensureConversationWithChef,
    showToast,
  } = useDuChef();

  const approvedChefs = useMemo(
    () => chefs.filter((c) => c.approvalStatus === 'approved' && c.menus.length > 0),
    [chefs]
  );

  const [step, setStep] = useState(0);
  const [chefId, setChefId] = useState(params.chefId ?? approvedChefs[0]?.id ?? '');
  const chef = approvedChefs.find((c) => c.id === chefId) ?? approvedChefs[0];

  // Etapa 1 — Sua experiência
  const [serviceType, setServiceType] = useState(
    params.service ?? chef?.services[0] ?? 'Chef em casa'
  );
  const [modalityId, setModalityId] = useState<ServiceModalityId>(() =>
    inferModalityFromServiceText(params.service ?? chef?.services[0] ?? 'Chef em casa', chef?.categories)
  );
  const modRule = getModalityRule(modalityId);
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('entrega_chef');
  const [deliveryWindow, setDeliveryWindow] = useState('19:30 – 20:30');
  const [recipientName, setRecipientName] = useState(userProfile.name);
  const [deliveryInstructions, setDeliveryInstructions] = useState('Deixar na portaria se não houver resposta em 5 min.');
  const [recurrenceEnabled, setRecurrenceEnabled] = useState(false);
  const [recurrenceFrequency, setRecurrenceFrequency] = useState<RecurrenceFrequency>('semanal');
  const [date, setDate] = useState(
    params.date ?? chef?.availableDates[0] ?? getRelativeIsoDate(3)
  );
  const [time, setTime] = useState(params.time ?? '20:00');
  const [guests, setGuests] = useState(Math.max(2, parseInt(params.guests ?? '6', 10) || 6));
  const [address, setAddress] = useState(userProfile.address);

  // Etapa 2 — Cardápio
  const [menuId, setMenuId] = useState(params.menuId ?? chef?.menus[0]?.id ?? '');
  const selectedMenu = chef?.menus.find((m) => m.id === menuId) ?? chef?.menus[0];
  const chefDishes = useMemo(
    () => (chef ? dishes.filter((d) => d.chefId === chef.id) : []),
    [dishes, chef]
  );
  const [selectedDishIds, setSelectedDishIds] = useState<string[]>(() =>
    chefDishes.map((d) => d.id)
  );

  const handleSelectChef = (nextId: string) => {
    if (!chef || nextId === chef.id) return;
    const nextChef = approvedChefs.find((c) => c.id === nextId);
    if (!nextChef) return;
    const nextService = nextChef.services[0] ?? 'Chef em casa';
    setChefId(nextId);
    setServiceType(nextService);
    setModalityId(inferModalityFromServiceText(nextService, nextChef.categories));
    setDate(nextChef.availableDates[0] ?? getRelativeIsoDate(3));
    setMenuId(nextChef.menus[0]?.id ?? '');
    setSelectedDishIds(dishes.filter((d) => d.chefId === nextId).map((d) => d.id));
    setBookingError(null);
  };
  const [allergies, setAllergies] = useState<string[]>([]);
  const [dietaryNotes, setDietaryNotes] = useState('');
  const [ingredientProvider, setIngredientProvider] = useState<IngredientProvider>('chef');
  const [selectedAddonIds, setSelectedAddonIds] = useState<string[]>([]);

  // Etapa 3 — Revisão & Cupons
  const [couponCode, setCouponCode] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponMessage, setCouponMessage] = useState<string | null>(null);

  // Etapa 4 — Confirmação
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cartao_simulado');
  const [confirmedBooking, setConfirmedBooking] = useState<Booking | null>(null);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedAddons: BookingAddon[] = useMemo(
    () =>
      BOOKING_ADDONS.filter((a) => selectedAddonIds.includes(a.id)).map((a) => ({
        id: a.id,
        label: a.label,
        price: a.price,
      })),
    [selectedAddonIds]
  );

  const effectiveDeliveryFee =
    modRule.flowKind === 'entrega' && fulfillmentMode !== 'retirada'
      ? fulfillmentMode === 'entrega_parceiro_demo'
        ? modRule.baseDeliveryFee + 10
        : modRule.baseDeliveryFee
      : 0;

  const pricing = useMemo(
    () =>
      calculateBookingPrice({
        pricePerGuest: selectedMenu?.pricePerGuest ?? 0,
        guests,
        ingredientProvider: modRule.supportsIngredientProvider ? ingredientProvider : 'cliente',
        addons: modRule.supportsAddons ? selectedAddons : [],
        distanceKm: chef?.distanceKm ?? 0,
        travelFeeOverrideCents: modRule.flowKind === 'entrega' ? 0 : undefined,
        deliveryFee: effectiveDeliveryFee,
        coupon: appliedCoupon,
        discountFundingRule: platformSettings.discountFundingRule,
        commissionPercent: platformSettings.commissionPercent,
        clientServiceFeePercent: platformSettings.clientServiceFeePercent,
      }),
    [
      selectedMenu,
      guests,
      modRule.supportsIngredientProvider,
      modRule.supportsAddons,
      modRule.flowKind,
      ingredientProvider,
      selectedAddons,
      chef?.distanceKm,
      effectiveDeliveryFee,
      appliedCoupon,
      platformSettings.discountFundingRule,
      platformSettings.commissionPercent,
      platformSettings.clientServiceFeePercent,
    ]
  );

  if (!chef || !selectedMenu) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background, justifyContent: 'center', padding: 20 }]}>
        <EmptyState
          icon="restaurant-outline"
          title="Nenhum profissional ou cardápio disponível"
          description="Volte para Explorar para selecionar um chef com cardápios ativos."
          actionLabel="Explorar chefs"
          onAction={() => router.replace('/client/explore')}
        />
      </View>
    );
  }

  const scheduleWindow = computeServiceScheduleWindow({
    startTime: time,
    durationHours: selectedMenu.durationHours,
    distanceKm: chef.distanceKm,
  });
  const slotConflict = hasScheduleConflict(chef.id, date, time, bookings, {
    durationHours: selectedMenu.durationHours,
    distanceKm: chef.distanceKm,
  });
  const unverifiedAllergies = allergies.filter(
    (tag) => !chef.verifiedDietaryTags.includes(tag) && !selectedMenu.dietaryTags.includes(tag)
  );

  const toggleDish = (id: string) => {
    setSelectedDishIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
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
    const raw = codeOverride ?? couponCode;
    if (codeOverride) setCouponCode(codeOverride);
    const res = validateCoupon(raw, coupons, pricing.subtotalBeforeFee);
    if (res.valid && res.coupon) {
      setAppliedCoupon(res.coupon);
      setCouponMessage(res.message);
      showToast('Desconto aplicado', res.message);
    } else {
      setAppliedCoupon(null);
      setCouponMessage(res.message);
      showToast('Cupom inválido', res.message, 'warning');
    }
  };

  const handleConfirmBooking = () => {
    if (submitting || confirmedBooking) return;
    setSubmitting(true);
    setBookingError(null);
    try {
      const res = createBooking({
        chefId: chef.id,
        clientName: userProfile.name,
        serviceType,
        modalityId,
        flowKind: modRule.flowKind,
        fulfillmentMode: modRule.flowKind === 'entrega' ? fulfillmentMode : undefined,
        recipientName: modRule.flowKind === 'entrega' ? recipientName.trim() || userProfile.name : undefined,
        deliveryInstructions:
          modRule.flowKind === 'entrega'
            ? `Janela ${deliveryWindow} · ${deliveryInstructions.trim()}`
            : undefined,
        menuId: selectedMenu.id,
        selectedDishIds,
        date,
        time,
        guests,
        address: address.trim(),
        dietaryNotes: dietaryNotes.trim() || 'Sem observações adicionais.',
        allergies,
        ingredientProvider: modRule.supportsIngredientProvider ? ingredientProvider : 'cliente',
        addons: modRule.supportsAddons ? selectedAddons : [],
        couponCode: appliedCoupon?.code,
        paymentMethod,
      });
      if (!res.ok) {
        setBookingError(res.error);
        if (
          res.error.includes('endereço') ||
          res.error.includes('data') ||
          res.error.includes('horário') ||
          res.error.includes('agenda')
        ) {
          setStep(0);
        }
        return;
      }
      if (recurrenceEnabled && modRule.supportsRecurrence) {
        createRecurringPlan({
          chefId: chef.id,
          modalityId,
          frequency: recurrenceFrequency,
          startDateIso: date,
          time,
          guests,
          estimatedPerOccurrence: res.booking.totalPrice,
        });
      }
      setConfirmedBooking(res.booking);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Header */}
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
        <View style={[styles.headerInner, isDesktop && styles.headerInnerWide]}>
          <View style={styles.headerRow}>
            <Pressable
              onPress={() => {
                if (confirmedBooking) router.replace('/client/bookings');
                else if (step > 0) setStep(step - 1);
                else router.back();
              }}
              style={styles.backBtn}
            >
              <Ionicons name="arrow-back" size={20} color={palette.text} />
            </Pressable>
            <View style={{ flex: 1 }}>
              <Text style={[styles.headerTitle, { color: palette.text }]}>
                {confirmedBooking ? 'Solicitação enviada' : STEPS[step]}
              </Text>
              <Text style={[styles.headerSub, { color: palette.textSecondary }]}>
                {chef.name}
              </Text>
            </View>
            <StatusPill label={`${step + 1}/4`} tone="primary" />
          </View>

          {!confirmedBooking ? (
            <View style={styles.progressRow}>
              {STEPS.map((s, idx) => (
                <View
                  key={s}
                  style={[
                    styles.progressBar,
                    { backgroundColor: idx <= step ? palette.primary : palette.border },
                  ]}
                />
              ))}
            </View>
          ) : null}
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={[styles.container, isDesktop && styles.containerWide]}>
          <View style={styles.mainColumn}>
          {bookingError ? (
            <View style={{ marginBottom: 14 }}>
              <ErrorBanner title="Verifique os dados da reserva" message={bookingError} />
            </View>
          ) : null}
          {slotConflict && !confirmedBooking ? (
            <View style={{ marginBottom: 14 }}>
              <ErrorBanner
                title="Horário indisponível"
                message={`${chef.name} já possui outro atendimento em ${formatDateBR(date)} às ${time}. Escolha outro horário ou data.`}
                tone="warning"
              />
            </View>
          ) : null}
          {/* ETAPA 1 — SUA EXPERIÊNCIA */}
          {step === 0 ? (
            <View style={styles.gap20}>
              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Chef selecionado</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                  {approvedChefs.slice(0, 12).map((c) => {
                    const active = c.id === chef.id;
                    return (
                      <Pressable
                        key={c.id}
                        onPress={() => handleSelectChef(c.id)}
                        style={[
                          styles.chefQuickCard,
                          {
                            backgroundColor: active ? palette.primarySoft : palette.surfaceSecondary,
                            borderColor: active ? palette.primary : palette.border,
                          },
                        ]}
                      >
                        <CleanImage uri={c.avatar} style={styles.chefQuickAvatar} />
                        <View style={{ flex: 1 }}>
                          <Text style={[styles.optTitle, { color: palette.text }]} numberOfLines={1}>
                            {c.name}
                          </Text>
                          <Text style={[styles.smallNote, { color: palette.textSecondary }]} numberOfLines={1}>
                            {c.neighborhood} · {formatBRL(c.startingPrice)}/p
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>

              <Divider />

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Modalidade do serviço (13 formatos)</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {ALL_SERVICE_MODALITIES.map((mod) => (
                    <Chip
                      key={mod.id}
                      label={mod.label}
                      selected={modalityId === mod.id}
                      onPress={() => {
                        setModalityId(mod.id);
                        setServiceType(mod.label);
                        if (!mod.supportsRecurrence) setRecurrenceEnabled(false);
                      }}
                    />
                  ))}
                </ScrollView>
                <Text style={[styles.smallNote, { color: palette.textSecondary }]}>
                  {modRule.shortDesc} · Fluxo {modRule.flowKind === 'entrega' ? 'Logística / Entrega' : 'Atendimento Presencial'}
                </Text>
                <View style={styles.wrapRow}>
                  {chef.services.map((srv) => (
                    <Chip
                      key={srv}
                      label={srv}
                      selected={serviceType === srv}
                      onPress={() => {
                        setServiceType(srv);
                        setModalityId(inferModalityFromServiceText(srv, chef.categories));
                      }}
                    />
                  ))}
                </View>
              </View>

              {modRule.supportsDeliveryMode ? (
                <View style={[styles.optionBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, gap: 10 }]}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>Logística de entrega ou retirada</Text>
                  <View style={styles.wrapRow}>
                    <Chip
                      label="Entrega pelo chef"
                      selected={fulfillmentMode === 'entrega_chef'}
                      onPress={() => setFulfillmentMode('entrega_chef')}
                    />
                    <Chip
                      label="Entregador parceiro (Demo)"
                      selected={fulfillmentMode === 'entrega_parceiro_demo'}
                      onPress={() => setFulfillmentMode('entrega_parceiro_demo')}
                    />
                    {modRule.supportsPickup ? (
                      <Chip
                        label="Retirada no local (R$ 0)"
                        selected={fulfillmentMode === 'retirada'}
                        onPress={() => setFulfillmentMode('retirada')}
                      />
                    ) : null}
                  </View>
                  <View style={styles.wrapRow}>
                    {['11:30 – 12:30', '18:30 – 19:30', '19:30 – 20:30'].map((w) => (
                      <Chip
                        key={w}
                        label={w}
                        selected={deliveryWindow === w}
                        onPress={() => setDeliveryWindow(w)}
                      />
                    ))}
                  </View>
                  <TextInput
                    value={recipientName}
                    onChangeText={setRecipientName}
                    placeholder="Nome de quem vai receber"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                  <TextInput
                    value={deliveryInstructions}
                    onChangeText={setDeliveryInstructions}
                    placeholder="Instruções de portaria, embalagem térmica ou retirada"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                </View>
              ) : null}

              <Divider />

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Data e horário</Text>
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
                <View style={styles.wrapRow}>
                  {TIME_SLOTS.map((t) => (
                    <Chip key={t} label={t} selected={time === t} onPress={() => setTime(t)} />
                  ))}
                </View>
                <Text style={[styles.smallNote, { color: palette.textSecondary }]}>
                  Janela do serviço: {time} – {scheduleWindow.endTime} · preparo {scheduleWindow.prepMinutes} min + deslocamento {scheduleWindow.travelMinutes} min
                </Text>
              </View>

              <Divider />

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Número de pessoas</Text>
                <View style={styles.stepperRow}>
                  <Pressable
                    onPress={() => setGuests((g) => Math.max(2, g - 1))}
                    style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                  >
                    <Ionicons name="remove" size={20} color={palette.text} />
                  </Pressable>
                  <Text style={[styles.stepperVal, { color: palette.text }]}>{guests} pessoas</Text>
                  <Pressable
                    onPress={() => setGuests((g) => Math.min(50, g + 1))}
                    style={[styles.stepperBtn, { borderColor: palette.borderStrong }]}
                  >
                    <Ionicons name="add" size={20} color={palette.text} />
                  </Pressable>
                </View>
              </View>

              <Divider />

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Localização</Text>
                {favoriteAddresses.length > 0 ? (
                  <View style={styles.wrapRow}>
                    {favoriteAddresses.map((fav) => {
                      const fullAddress = `${fav.street}, ${fav.neighborhood}, ${fav.city}`;
                      return (
                        <Chip
                          key={fav.id}
                          label={`${fav.label} · ${fav.neighborhood}`}
                          selected={address === fullAddress}
                          onPress={() => setAddress(fullAddress)}
                        />
                      );
                    })}
                  </View>
                ) : null}
                <TextInput
                  value={address}
                  onChangeText={setAddress}
                  multiline
                  placeholder="Endereço completo do atendimento"
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              {modRule.supportsRecurrence ? (
                <View style={[styles.optionBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, gap: 8 }]}>
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optTitle, { color: palette.text }]}>Repetir periodicamente (Demo)</Text>
                    <Chip
                      label={recurrenceEnabled ? 'Plano ativo' : 'Avulso'}
                      selected={recurrenceEnabled}
                      onPress={() => setRecurrenceEnabled((v) => !v)}
                    />
                  </View>
                  {recurrenceEnabled ? (
                    <View style={styles.wrapRow}>
                      {(['semanal', 'quinzenal', 'mensal'] as const).map((freq) => (
                        <Chip
                          key={freq}
                          label={freq}
                          selected={recurrenceFrequency === freq}
                          onPress={() => setRecurrenceFrequency(freq)}
                        />
                      ))}
                    </View>
                  ) : null}
                  <Text style={[styles.smallNote, { color: palette.textMuted }]}>
                    Sem cobrança automática real; cada ocorrência futura passa por validação de agenda.
                  </Text>
                </View>
              ) : null}
            </View>
          ) : null}

          {/* ETAPA 2 — CARDÁPIO & SEGURANÇA ALIMENTAR */}
          {step === 1 ? (
            <View style={styles.gap20}>
              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Escolha do cardápio</Text>
                {chef.menus.map((m) => {
                  const active = m.id === selectedMenu.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => setMenuId(m.id)}
                      style={[
                        styles.optionBox,
                        {
                          backgroundColor: active ? palette.primarySoft : palette.surfaceSecondary,
                          borderColor: active ? palette.primary : palette.border,
                        },
                      ]}
                    >
                      <View style={styles.rowBetween}>
                        <Text style={[styles.optTitle, { color: palette.text }]}>{m.title}</Text>
                        <Text style={[styles.optPrice, { color: palette.primary }]}>
                          {formatBRL(m.pricePerGuest)}/p
                        </Text>
                      </View>
                      <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                        {m.subtitle}
                      </Text>
                      {active && m.courses.length > 0 ? (
                        <View style={{ marginTop: 6, gap: 2 }}>
                          {m.courses.map((course, idx) => (
                            <Text key={course} style={[styles.smallNote, { color: palette.text }]}>
                              {idx + 1}. {course}
                            </Text>
                          ))}
                        </View>
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>

              {chefDishes.length > 0 ? (
                <View style={styles.gap10}>
                  <Text style={[styles.secTitle, { color: palette.text }]}>Pratos do chef</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                    {chefDishes.map((d) => {
                      const active = selectedDishIds.includes(d.id);
                      return (
                        <Pressable
                          key={d.id}
                          onPress={() => toggleDish(d.id)}
                          style={[
                            styles.dishPickCard,
                            {
                              backgroundColor: active ? palette.primarySoft : palette.surface,
                              borderColor: active ? palette.primary : palette.border,
                            },
                          ]}
                        >
                          <CleanImage uri={d.image} style={styles.dishPickImg} />
                          <View style={{ padding: 8, gap: 3 }}>
                            <Text style={[styles.smallNote, { fontFamily: Fonts.semiBold, color: palette.text }]} numberOfLines={2}>
                              {d.name}
                            </Text>
                            <View style={styles.rowBetween}>
                              <Text style={[styles.smallNote, { color: palette.textMuted }]}>{d.course}</Text>
                              <Ionicons
                                name={active ? 'checkmark-circle' : 'ellipse-outline'}
                                size={16}
                                color={active ? palette.primary : palette.textMuted}
                              />
                            </View>
                          </View>
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </View>
              ) : null}

              <Divider />

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  Alergias e restrições alimentares
                </Text>
                <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                  Essencial para segurança alimentar dos seus convidados.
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
                  placeholder="Preferências ou restrições específicas (ex: 1 convidado celíaco)..."
                  placeholderTextColor={palette.textMuted}
                  style={[
                    styles.input,
                    { backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text },
                  ]}
                />
              </View>

              {modRule.supportsIngredientProvider ? (
                <>
                  <Divider />

                  <View style={styles.gap10}>
                    <Text style={[styles.secTitle, { color: palette.text }]}>
                      Responsabilidade pelos ingredientes
                    </Text>
                    {[
                      { id: 'chef' as const, title: 'Chef leva os ingredientes (+R$ 36/pessoa)', sub: 'Compras frescas feitas pelo chef no dia.' },
                      { id: 'conjunto' as const, title: 'Lista dividida (+R$ 18/pessoa)', sub: 'Chef leva insumos especiais; você fornece básicos.' },
                      { id: 'cliente' as const, title: 'Você compra os ingredientes (R$ 0)', sub: 'Receba a lista exata pelo chat.' },
                    ].map((opt) => {
                      const active = ingredientProvider === opt.id;
                      return (
                        <Pressable
                          key={opt.id}
                          onPress={() => setIngredientProvider(opt.id)}
                          style={[
                            styles.optionBox,
                            {
                              backgroundColor: active ? palette.primarySoft : palette.surfaceSecondary,
                              borderColor: active ? palette.primary : palette.border,
                            },
                          ]}
                        >
                          <Text style={[styles.optTitle, { color: palette.text }]}>{opt.title}</Text>
                          <Text style={[styles.optDesc, { color: palette.textSecondary }]}>{opt.sub}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </>
              ) : null}
            </View>
          ) : null}

          {/* ETAPA 3 — REVISÃO */}
          {step === 2 ? (
            <View style={styles.gap20}>
              <View style={[styles.summaryBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                <View style={styles.row}>
                  <CleanImage uri={chef.avatar} style={styles.chefThumb} />
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.optTitle, { color: palette.text }]}>{chef.name}</Text>
                    <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                      {selectedMenu.title} · {serviceType}
                    </Text>
                    <Text style={[styles.optDesc, { color: palette.textMuted }]}>
                      {formatDateBR(date)} às {time} · {guests} convidados
                    </Text>
                  </View>
                </View>
                {allergies.length > 0 ? (
                  <Text style={[styles.optDesc, { color: palette.warning }]}>
                    Restrições informadas: {allergies.join(', ')}
                    {unverifiedAllergies.length > 0 ? ' (sujeito à confirmação do chef)' : ' (compatível)'}
                  </Text>
                ) : null}
              </View>

              {modRule.supportsAddons ? (
                <>
                  <View style={styles.gap10}>
                    <Text style={[styles.secTitle, { color: palette.text }]}>Extras opcionais</Text>
                    <View style={styles.wrapRow}>
                      {BOOKING_ADDONS.map((a) => (
                        <Chip
                          key={a.id}
                          label={`${a.label} (+${formatBRL(a.price)})`}
                          selected={selectedAddonIds.includes(a.id)}
                          onPress={() => toggleAddon(a.id)}
                        />
                      ))}
                    </View>
                  </View>

                  <Divider />
                </>
              ) : null}

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Cupom de desconto</Text>
                <View style={{ flexDirection: 'row', gap: 8 }}>
                  <TextInput
                    value={couponCode}
                    onChangeText={setCouponCode}
                    autoCapitalize="characters"
                    placeholder="Ex: DUCHEF15"
                    placeholderTextColor={palette.textMuted}
                    style={[
                      styles.input,
                      { flex: 1, backgroundColor: palette.surfaceSecondary, borderColor: palette.border, color: palette.text },
                    ]}
                  />
                  <Button label="Aplicar" onPress={() => handleApplyCoupon()} />
                </View>
                <View style={styles.wrapRow}>
                  {coupons
                    .filter((c) => c.active)
                    .map((c) => (
                      <Chip
                        key={c.code}
                        label={c.code}
                        selected={appliedCoupon?.code === c.code}
                        onPress={() => handleApplyCoupon(c.code)}
                      />
                    ))}
                </View>
                {couponMessage ? (
                  <Text
                    style={[
                      styles.optDesc,
                      { color: appliedCoupon ? palette.success : palette.danger },
                    ]}
                  >
                    {couponMessage}
                  </Text>
                ) : null}
              </View>

              <Divider />

              <View style={styles.gap8}>
                <Text style={[styles.secTitle, { color: palette.text }]}>Valores detalhados</Text>
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                    Chef ({guests}x {formatBRL(selectedMenu.pricePerGuest)})
                  </Text>
                  <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.baseSubtotal)}</Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                    Ingredientes ({ingredientProvider})
                  </Text>
                  <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.ingredientsCost)}</Text>
                </View>
                {pricing.travelFee > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                      Deslocamento ({chef.distanceKm} km)
                    </Text>
                    <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.travelFee)}</Text>
                  </View>
                ) : null}
                {pricing.deliveryFee > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                      Taxa de entrega ({fulfillmentMode === 'entrega_parceiro_demo' ? 'Parceiro demo' : 'Chef'})
                    </Text>
                    <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.deliveryFee)}</Text>
                  </View>
                ) : null}
                {pricing.addonsTotal > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optDesc, { color: palette.textSecondary }]}>Extras</Text>
                    <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.addonsTotal)}</Text>
                  </View>
                ) : null}
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                    Taxa de serviço ({platformSettings.clientServiceFeePercent}%)
                  </Text>
                  <Text style={[styles.optTitle, { color: palette.text }]}>{formatBRL(pricing.platformFee)}</Text>
                </View>
                {pricing.discountAmount > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optDesc, { color: palette.success }]}>
                      Desconto ({appliedCoupon?.code})
                    </Text>
                    <Text style={[styles.optTitle, { color: palette.success }]}>
                      -{formatBRL(pricing.discountAmount)}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.totalRow, { borderTopColor: palette.border }]}>
                  <Text style={[styles.totalLbl, { color: palette.text }]}>Valor total</Text>
                  <Text style={[styles.totalVal, { color: palette.primary }]}>{formatBRL(pricing.totalPrice)}</Text>
                </View>
              </View>
            </View>
          ) : null}

          {/* ETAPA 4 — CONFIRMAÇÃO */}
          {step === 3 && !confirmedBooking ? (
            <View style={styles.gap20}>
              <View style={[styles.demoAlert, { backgroundColor: palette.primarySoft, borderColor: palette.primary }]}>
                <Ionicons name="shield-checkmark-outline" size={20} color={palette.primary} />
                <Text style={[styles.optDesc, { color: palette.primary, flex: 1 }]}>
                  Modo demonstrativo: nenhuma cobrança real será feita. Após o chef aceitar sua solicitação, você poderá confirmar o pagamento simulado em Reservas.
                </Text>
              </View>

              <View style={styles.gap10}>
                <Text style={[styles.secTitle, { color: palette.text }]}>
                  Pagamento demonstrativo
                </Text>
                {[
                  { id: 'cartao_simulado' as const, label: 'Cartão de crédito simulado •••• 4242', icon: 'card-outline' },
                  { id: 'pix_simulado' as const, label: 'Pix instantâneo (simulação)', icon: 'qr-code-outline' },
                  { id: 'apple_pay_simulado' as const, label: 'Apple Pay / Carteira (simulação)', icon: 'phone-portrait-outline' },
                ].map((pm) => {
                  const active = paymentMethod === pm.id;
                  return (
                    <Pressable
                      key={pm.id}
                      onPress={() => setPaymentMethod(pm.id)}
                      style={[
                        styles.optionBox,
                        styles.row,
                        {
                          backgroundColor: active ? palette.primarySoft : palette.surfaceSecondary,
                          borderColor: active ? palette.primary : palette.border,
                        },
                      ]}
                    >
                      <Ionicons
                        name={pm.icon as keyof typeof Ionicons.glyphMap}
                        size={20}
                        color={active ? palette.primary : palette.textSecondary}
                      />
                      <Text style={[styles.optTitle, { color: palette.text, flex: 1 }]}>{pm.label}</Text>
                      {active ? <Ionicons name="checkmark-circle" size={20} color={palette.primary} /> : null}
                    </Pressable>
                  );
                })}
              </View>

              <View style={[styles.summaryBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.border }]}>
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>Total da contratação</Text>
                  <Text style={[styles.totalVal, { color: palette.primary }]}>{formatBRL(pricing.totalPrice)}</Text>
                </View>
              </View>
            </View>
          ) : null}

          {confirmedBooking ? (
            <View style={[styles.confirmedBox, { backgroundColor: palette.surfaceSecondary, borderColor: palette.primary }]}>
              <View style={[styles.confirmCircle, { backgroundColor: palette.primarySoft }]}>
                <Ionicons name="time-outline" size={32} color={palette.primary} />
              </View>
              <StatusPill label="Aguardando aprovação do chef" tone="warning" />
              <Text style={[styles.confirmTitle, { color: palette.text }]}>
                Solicitação {confirmedBooking.code} enviada!
              </Text>
              <Text style={[styles.optDesc, { color: palette.textSecondary, textAlign: 'center' }]}>
                {chef.name} recebeu seu pedido para {formatDateBR(confirmedBooking.date)} às{' '}
                {confirmedBooking.time} ({confirmedBooking.guests} pessoas). Assim que o chef aceitar, você poderá liberar o pagamento simulado sem cobrança real.
              </Text>
              <View style={{ width: '100%', gap: 10, marginTop: 8 }}>
                <Button
                  label="Acompanhar solicitação"
                  onPress={() => router.replace(`/booking/${confirmedBooking.id}`)}
                  fullWidth
                />
                <Button
                  label="Conversar no chat"
                  variant="outline"
                  icon="chatbubble-outline"
                  onPress={() => {
                    const cid = ensureConversationWithChef(chef.id);
                    router.replace(`/chat/${cid}`);
                  }}
                  fullWidth
                />
              </View>
            </View>
          ) : null}
          </View>

          {isDesktop && !confirmedBooking ? (
            <View style={styles.asideColumn}>
              <View
                style={[
                  styles.summaryBox,
                  { backgroundColor: palette.surface, borderColor: palette.border },
                ]}
              >
                <Text style={[styles.secTitle, { color: palette.text }]}>Resumo do pedido</Text>
                <View style={styles.row}>
                  <CleanImage uri={chef.avatar} style={styles.chefThumb} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Text style={[styles.optTitle, { color: palette.text }]} numberOfLines={1}>
                      {chef.name}
                    </Text>
                    <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                      {selectedMenu.title}
                    </Text>
                  </View>
                </View>
                <View style={{ gap: 4 }}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>
                    {formatDateBR(date)} às {time} · {guests} convidados
                  </Text>
                  <Text style={[styles.optDesc, { color: palette.textMuted }]}>
                    {getModalityRule(modalityId).label} · {modRule.flowKind === 'entrega' ? 'Entrega' : 'Presencial'}
                  </Text>
                </View>
                <Divider />
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>Subtotal</Text>
                  <Text style={[styles.optTitle, { color: palette.text }]}>
                    {formatBRL(pricing.subtotalBeforeFee)}
                  </Text>
                </View>
                <View style={styles.rowBetween}>
                  <Text style={[styles.optDesc, { color: palette.textSecondary }]}>Taxa de serviço</Text>
                  <Text style={[styles.optTitle, { color: palette.text }]}>
                    {formatBRL(pricing.platformFee)}
                  </Text>
                </View>
                {pricing.discountAmount > 0 ? (
                  <View style={styles.rowBetween}>
                    <Text style={[styles.optDesc, { color: palette.success }]}>Desconto</Text>
                    <Text style={[styles.optTitle, { color: palette.success }]}>
                      -{formatBRL(pricing.discountAmount)}
                    </Text>
                  </View>
                ) : null}
                <View style={[styles.totalRow, { borderTopColor: palette.border }]}>
                  <Text style={[styles.totalLbl, { color: palette.text }]}>Total estimado</Text>
                  <Text style={[styles.totalVal, { color: palette.primary }]}>
                    {formatBRL(pricing.totalPrice)}
                  </Text>
                </View>
                <Text style={[styles.optDesc, { color: palette.textMuted }]}>
                  Pagamento apenas simulado após o aceite do chef. Valores em centavos inteiros.
                </Text>
                {step < 3 ? (
                  <Button
                    label="Avançar etapa"
                    iconRight="arrow-forward"
                    onPress={() => setStep((s) => s + 1)}
                    fullWidth
                  />
                ) : (
                  <Button
                    label={submitting ? 'Enviando...' : 'Confirmar envio'}
                    icon="send-outline"
                    disabled={submitting}
                    onPress={handleConfirmBooking}
                    fullWidth
                  />
                )}
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      {!confirmedBooking ? (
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
              <Text style={[styles.optDesc, { color: palette.textMuted }]}>Total estimado</Text>
              <Text style={[styles.footerPrice, { color: palette.text }]}>{formatBRL(pricing.totalPrice)}</Text>
            </View>
            {step < 3 ? (
              <Button label="Continuar" iconRight="arrow-forward" onPress={() => setStep((s) => s + 1)} />
            ) : (
              <Button
                label={submitting ? 'Enviando...' : 'Enviar solicitação'}
                icon="send-outline"
                disabled={submitting}
                onPress={handleConfirmBooking}
              />
            )}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: { borderBottomWidth: 1, paddingHorizontal: 16, paddingBottom: 12, alignItems: 'center' },
  headerInner: { width: '100%', maxWidth: 820, gap: 12 },
  headerInnerWide: { maxWidth: 1180 },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: { padding: 6 },
  headerTitle: { fontFamily: Fonts.bold, fontSize: 19 },
  headerSub: { fontFamily: Fonts.regular, fontSize: 13.5 },
  progressRow: { flexDirection: 'row', gap: 6 },
  progressBar: { flex: 1, height: 4, borderRadius: 4 },
  scroll: { padding: 18, paddingBottom: 110, alignItems: 'center' },
  container: { width: '100%', maxWidth: 820 },
  containerWide: {
    maxWidth: 1180,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 24,
  },
  mainColumn: { flex: 1, minWidth: 0 },
  asideColumn: { width: 320, flexShrink: 0 },
  gap20: { gap: 20 },
  gap10: { gap: 10 },
  gap8: { gap: 8 },
  secTitle: { fontFamily: Fonts.bold, fontSize: 17 },
  wrapRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepperRow: { flexDirection: 'row', alignItems: 'center', gap: 20 },
  stepperBtn: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  stepperVal: { fontFamily: Fonts.bold, fontSize: 19 },
  input: { borderWidth: 1, borderRadius: Radii.md, paddingHorizontal: 14, paddingVertical: 12, fontFamily: Fonts.regular, fontSize: 15 },
  optionBox: { borderRadius: Radii.md, borderWidth: 1, padding: 14, gap: 4 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  optTitle: { fontFamily: Fonts.semiBold, fontSize: 15 },
  optPrice: { fontFamily: Fonts.bold, fontSize: 15 },
  optDesc: { fontFamily: Fonts.regular, fontSize: 14, lineHeight: 20 },
  summaryBox: { borderRadius: Radii.lg, borderWidth: 1, padding: 16, gap: 10 },
  chefThumb: { width: 52, height: 52, borderRadius: 26 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderTopWidth: 1, paddingTop: 12, marginTop: 4 },
  totalLbl: { fontFamily: Fonts.bold, fontSize: 16 },
  totalVal: { fontFamily: Fonts.bold, fontSize: 22 },
  demoAlert: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 14, borderRadius: Radii.md, borderWidth: 1 },
  confirmedBox: { borderRadius: Radii.xl, borderWidth: 1.5, padding: 28, alignItems: 'center', gap: 12 },
  confirmCircle: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center' },
  confirmTitle: { fontFamily: Fonts.bold, fontSize: 22, textAlign: 'center' },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 12, alignItems: 'center' },
  footerInner: { width: '100%', maxWidth: 820, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  footerPrice: { fontFamily: Fonts.bold, fontSize: 20 },
  chefQuickCard: {
    width: 196,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radii.md,
    borderWidth: 1,
  },
  chefQuickAvatar: { width: 40, height: 40, borderRadius: 20 },
  dishPickCard: { width: 162, borderRadius: Radii.md, borderWidth: 1, overflow: 'hidden' },
  dishPickImg: { width: '100%', height: 92 },
  smallNote: { fontFamily: Fonts.regular, fontSize: 12.5, lineHeight: 17 },
});

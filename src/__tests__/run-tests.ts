import { CATEGORIES } from '@/src/data/categories';
import { CHEFS } from '@/src/data/chefs';
import { DISHES } from '@/src/data/dishes';
import { EXPERIENCES } from '@/src/data/experiences';
import {
  GENERATED_DATASET_SUMMARY,
  SYNTHETIC_COMPANIES,
  SYNTHETIC_EVENTS,
  SYNTHETIC_TEAMS,
} from '@/src/data/generated';
import { INITIAL_REVIEWS } from '@/src/data/reviews';
import {
  INITIAL_ADMIN_CLIENTS,
  INITIAL_AUDIT_LOGS,
  INITIAL_BOOKINGS,
  INITIAL_CONSENTS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_DISPUTES,
  INITIAL_FAVORITE_ADDRESSES,
  INITIAL_NOTIFICATION_PREFS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYOUTS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PRO_SETTINGS,
  INITIAL_PROPOSALS,
  INITIAL_RECURRING_PLANS,
  INITIAL_REPORTS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_USER_PROFILE,
  INITIAL_VERIFICATION_PROFILES,
  INITIAL_WASTE_LOGS,
  PRO_PLANS,
} from '@/src/data/seed';
import {
  compareCommercialProposals,
  detectMissingBookingRequirements,
  generateProAIResponse,
  generateWeeklyMealPlanSuggestion,
  matchChefsForRequest,
} from '@/src/services/aiEngine';
import {
  canTransitionBookingStatus,
  generateUniqueBookingCode,
  generateUniqueId,
  hasScheduleConflict,
  validateBookingCreation,
  validateStatusTransition,
} from '@/src/services/bookingRules';
import {
  applyAcceptProposal,
  applyAddOptionalTip,
  applyAdvanceDemoLive,
  applyAnonymizeUserAccount,
  applyCancelBooking,
  applyConfirmDietaryRestrictions,
  applyConfirmSimulatedPayment,
  applyCreateBooking,
  applyCreateRecurringPlan,
  applyCreateSafetyIncident,
  applyDecideExtraExpense,
  applyLogDeliveryAttempt,
  applyMarkPayoutPaid,
  applyReportLiveDelay,
  applyRequestExtraExpense,
  applyShareTrustedContact,
  applySimulatedWithdrawal,
  applyStartLiveSession,
  applyStopLiveSession,
  applyUpdateBookingStatus,
  applyUpdateLiveRealCoordinate,
  applyUpdateProposalStatus,
  applyUpdateRecurringPlanStatus,
  applyVerifyBookingConfirmationCode,
  PersistedState,
  purgeExpiredLiveSessions,
  verifyLedgerConsistency,
} from '@/src/services/domainStore';
import {
  isLocationStale,
  maskResidentialAddress,
  resolveIllustrativeDestination,
  validateLiveCoordinate,
} from '@/src/services/live/geo';
import {
  advanceDemoLiveSession,
  canAccessLiveSession,
  canStartLiveTracking,
  createLiveSessionForBooking,
  updateLiveSessionWithRealCoordinate,
} from '@/src/services/live/liveSession';
import { isLiveRelayConfigured } from '@/src/services/live/realtimeTransport';
import { apiProviders, getProviders } from '@/src/providers';
import { createInitialV4Store } from '@/src/data/v4Seed';
import { canonicalJson, sha256Hex } from '@/src/services/sha256';
import { bundleChecksum, bundleToSql, stableUuid } from '@/src/services/demoExport';
import { buildLocalSnapshot, parseLocalSnapshot } from '@/src/services/localSnapshot';
import { ALL_SERVICE_MODALITIES, getModalityRule } from '@/src/services/modalities';
import {
  buildUserPersonalDataExport,
  canAdminAccessModule,
  canAdminPerform,
} from '@/src/services/privacyAndAudit';
import { buildFoodSafetyProfile, scaleMenuShoppingList, verifyConfirmationCode } from '@/src/services/safetyAndDelivery';
import {
  calculateBookingPrice,
  calculateChefMargin,
  fromCents,
  isFiniteNonNegative,
  isValidIntegerGuests,
  toCents,
  validateCoupon,
} from '@/src/services/pricing';
import { migratePersistedState } from '@/src/store/DuChefContext';
import { formatBRL, formatCentsBRL } from '@/src/theme/tokens';
import { QuoteProposal } from '@/src/types/duchef';
import {
  computeServiceScheduleWindow,
  getRelativeIsoDate,
  isIsoDateInPast,
  isValidTimeHHMM,
  parseDatePreferenceToIso,
  scheduleWindowsOverlap,
} from '@/src/utils/dates';

const assert = {
  ok(cond: unknown, msg?: string) {
    if (!cond) throw new Error(msg ?? 'Assertion failed');
  },
  equal<T>(actual: T, expected: T, msg?: string) {
    if (actual !== expected) {
      throw new Error(msg ?? `Expected ${String(expected)}, got ${String(actual)}`);
    }
  },
};

let passed = 0;
const queuedTests: { name: string; fn: () => void | Promise<void> }[] = [];

function test(name: string, fn: () => void | Promise<void>) {
  queuedTests.push({ name, fn });
}

test('Dataset & integridade referencial sem alegação falsa de verificação real', () => {
  assert.ok(CHEFS.length >= 30);
  assert.ok(DISHES.length >= 60);
  assert.ok(EXPERIENCES.length >= 20);
  assert.ok(CATEGORIES.length >= 15);
  assert.ok(INITIAL_REVIEWS.length >= 50);
  assert.ok(INITIAL_BOOKINGS.length >= 20);
  assert.ok(INITIAL_CONVERSATIONS.length >= 15);
  assert.ok(INITIAL_PROPOSALS.length >= 10);
  assert.equal(PRO_PLANS.length, 3);
  assert.equal(CATEGORIES.filter((c) => c.homePrimary).length, 7);

  const chefIds = new Set(CHEFS.map((c) => c.id));
  for (const chef of CHEFS) {
    assert.ok(chef.credentials.some((c) => c.toLowerCase().includes('demonstrativo')));
    assert.ok(chef.maxGuests >= 4);
    assert.ok(chef.availableDates.every((iso) => !isIsoDateInPast(iso)));
  }
  for (const d of DISHES) assert.ok(chefIds.has(d.chefId));
  for (const bk of INITIAL_BOOKINGS) assert.ok(chefIds.has(bk.chefId));
});

test('Datas relativas ao calendário atual sem dependência de datas fixas', () => {
  const fixedBase = new Date(2027, 4, 12); // Quarta 12/05/2027
  const sat = parseDatePreferenceToIso('Sábado', fixedBase);
  assert.equal(sat.isoDate, '2027-05-15');
  assert.equal(isIsoDateInPast('2027-05-10', fixedBase), true);
  assert.equal(isIsoDateInPast('2027-05-15', fixedBase), false);
  assert.equal(getRelativeIsoDate(3, fixedBase), '2027-05-15');
});

test('Cálculo monetário estrito em centavos inteiros (com casas decimais reais)', () => {
  assert.equal(toCents(125.55), 12555);
  assert.equal(toCents(89.99), 8999);
  assert.equal(fromCents(12555), 125.55);
  assert.ok(formatCentsBRL(12550).includes('125,50'));
  assert.ok(formatBRL(89.99).includes('89,99'));

  const p = calculateBookingPrice({
    pricePerGuest: 125.55,
    guests: 3,
    ingredientProvider: 'conjunto',
    addons: [{ id: 'a1', label: 'Mesa', price: 49.9 }],
    distanceKm: 4.5, // travelFee = R$ 25,00 (2500 cents)
    commissionPercent: 10,
    clientServiceFeePercent: 5,
  });

  // 3 * 12555 = 37665; ingredients 3 * 1800 = 5400; travel = 2500; addons = 4990 -> 50555
  assert.equal(p.baseSubtotalCents, 37665);
  assert.equal(p.ingredientsCostCents, 5400);
  assert.equal(p.travelFeeCents, 2500);
  assert.equal(p.addonsTotalCents, 4990);
  assert.equal(p.subtotalBeforeFeeCents, 50555);
  assert.equal(p.platformFeeCents, Math.round((50555 * 5) / 100));
  assert.equal(p.platformCommissionCents, Math.round((50555 * 10) / 100));
  assert.equal(p.totalPriceCents, p.subtotalBeforeFeeCents + p.platformFeeCents);
  assert.equal(p.chefNetPayoutCents, p.subtotalBeforeFeeCents - p.platformCommissionCents);

  // Guard negative values cleanly
  const neg = calculateBookingPrice({
    pricePerGuest: -100,
    guests: 0,
    ingredientProvider: 'cliente',
    addons: [{ id: 'bad', label: 'Inv', price: -50 }],
  });
  assert.equal(neg.totalPriceCents, 0);
});

test('Cupom inválido, inativo, abaixo do mínimo e revalidação no checkout', () => {
  assert.equal(validateCoupon('NAOEXISTE', INITIAL_COUPONS, 1000).valid, false);
  assert.equal(validateCoupon('BLACKCHEF', INITIAL_COUPONS, 2000).valid, false);
  assert.equal(validateCoupon('VIP100', INITIAL_COUPONS, 500).valid, false);

  const chef = CHEFS[0];
  const invalidAtCheckout = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Cliente Teste',
      serviceType: chef.services[0],
      menuId: chef.menus[0].id,
      selectedDishIds: [],
      date: chef.availableDates[0],
      time: '20:00',
      guests: 2, // 2 * 125 + 2*36 = 322 < VIP100 minOrder 700
      address: 'Rua Teste, 123, Jardins',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      couponCode: 'VIP100',
      paymentMethod: 'cartao_simulado',
    },
    {
      chefs: [{ ...chef, menus: [{ ...chef.menus[0], minGuests: 2 }] }],
      bookings: [],
      coupons: INITIAL_COUPONS,
      commissionPercent: 10,
      clientServiceFeePercent: 5,
    }
  );
  assert.equal(invalidAtCheckout.ok, false);
});

test('Reserva duplicada, chef indisponível/conflito, ausência de chefs e ausência de cardápios', () => {
  const chef = CHEFS[0];
  const validDate = chef.availableDates[0];
  const existing = {
    ...INITIAL_BOOKINGS[0],
    id: 'bk-dup-1',
    code: 'DC-9999',
    chefId: chef.id,
    clientName: 'Camila Duarte',
    date: validDate,
    time: '20:00',
    status: 'aceito' as const,
  };

  assert.equal(hasScheduleConflict(chef.id, validDate, '20:00', [existing]), true);
  assert.equal(hasScheduleConflict(chef.id, validDate, '19:30', [existing]), true); // Overlaps 20:00 window
  assert.equal(hasScheduleConflict(chef.id, validDate, '12:00', [existing]), false); // Lunch slot does not overlap 20:00 dinner

  // Duplicate booking blocked
  const dupRes = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Camila Duarte',
      serviceType: chef.services[0],
      menuId: chef.menus[0].id,
      selectedDishIds: [],
      date: validDate,
      time: '20:00',
      guests: 6,
      address: 'Alameda Lorena, 1420',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      paymentMethod: 'cartao_simulado',
    },
    {
      chefs: CHEFS,
      bookings: [existing],
      coupons: INITIAL_COUPONS,
      commissionPercent: 10,
      clientServiceFeePercent: 5,
    }
  );
  assert.equal(dupRes.ok, false);

  // Chef unavailable on date blocked
  const closedDateRes = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Novo Cliente',
      serviceType: chef.services[0],
      menuId: chef.menus[0].id,
      selectedDishIds: [],
      date: getRelativeIsoDate(45), // not in chef.availableDates
      time: '20:00',
      guests: 6,
      address: 'Alameda Lorena, 1420',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      paymentMethod: 'cartao_simulado',
    },
    {
      chefs: CHEFS,
      bookings: [],
      coupons: INITIAL_COUPONS,
      commissionPercent: 10,
      clientServiceFeePercent: 5,
    }
  );
  assert.equal(closedDateRes.ok, false);

  // Chef without menus handled gracefully
  const noMenusChef = { ...chef, menus: [] };
  const noMenusRes = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Novo Cliente',
      serviceType: 'Jantar',
      menuId: 'inexistente',
      selectedDishIds: [],
      date: validDate,
      time: '20:00',
      guests: 6,
      address: 'Alameda Lorena, 1420',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      paymentMethod: 'cartao_simulado',
    },
    {
      chefs: [noMenusChef],
      bookings: [],
      coupons: INITIAL_COUPONS,
      commissionPercent: 10,
      clientServiceFeePercent: 5,
    }
  );
  assert.equal(noMenusRes.ok, false);

  // Empty chefs list handled gracefully
  const emptyRes = matchChefsForRequest(
    { query: 'Churrasqueiro para 10 pessoas', city: 'São Paulo' },
    [],
    EXPERIENCES
  );
  assert.equal(emptyRes.hasNoCompatibleChefs, true);
  assert.equal(emptyRes.exactMatches.length, 0);

  // Unique IDs & booking codes
  const ids = new Set(Array.from({ length: 50 }, () => generateUniqueId('bk')));
  assert.equal(ids.size, 50);
  const code = generateUniqueBookingCode(INITIAL_BOOKINGS.map((b) => b.code));
  assert.ok(!INITIAL_BOOKINGS.some((b) => b.code === code));
});

test('Recomendador IA: orçamento insuficiente, mudança de localização e restrições alimentares', () => {
  // Insufficient budget MUST NOT classify expensive chef as withinBudget
  const lowBudget = matchChefsForRequest(
    {
      specialtyCategory: 'churrasqueiro',
      guests: 10,
      budget: 500,
      city: 'São Paulo',
    },
    CHEFS,
    EXPERIENCES
  );
  assert.equal(lowBudget.exactMatches.length, 0);
  for (const m of lowBudget.matches) {
    assert.equal(m.withinBudget, false);
    assert.ok(m.mismatchReasons.some((r) => r.includes('Acima do orçamento')));
  }

  // Location change filters city accurately
  const bhRes = matchChefsForRequest(
    { specialtyCategory: 'chef-em-casa', guests: 6, budget: 3000, city: 'Belo Horizonte' },
    CHEFS,
    EXPERIENCES
  );
  assert.ok(bhRes.matches.every((m) => m.chef.city === 'Belo Horizonte'));

  // Dietary restrictions MUST NOT assume compatibility for unverified chefs
  const celiacItalian = matchChefsForRequest(
    {
      specialtyCategory: 'gastronomia-italiana',
      guests: 6,
      budget: 3000,
      city: 'São Paulo',
      restrictions: ['Sem Glúten'],
    },
    CHEFS,
    EXPERIENCES
  );
  assert.ok(celiacItalian.matches.length > 0);
  assert.equal(celiacItalian.matches[0].dietaryStatus, 'needs_confirmation');

  // Verified healthy chef handles Sem Glúten cleanly
  const healthyCeliac = matchChefsForRequest(
    {
      specialtyCategory: 'alimentacao-saudavel',
      guests: 4,
      budget: 3000,
      city: 'São Paulo',
      restrictions: ['Sem Glúten'],
    },
    CHEFS,
    EXPERIENCES
  );
  assert.ok(healthyCeliac.exactMatches.length > 0);
  assert.equal(healthyCeliac.exactMatches[0].dietaryStatus, 'verified');
});

test('Transições de status válidas/inválidas, cancelamento e consistência financeira entre Cliente/Pro/Admin', () => {
  assert.equal(canTransitionBookingStatus('solicitado', 'aceito'), true);
  assert.equal(canTransitionBookingStatus('solicitado', 'concluido'), false); // Cannot skip acceptance & execution
  assert.equal(canTransitionBookingStatus('aceito', 'pago_simulado'), true);
  assert.equal(canTransitionBookingStatus('concluido', 'cancelado'), false);
  assert.equal(canTransitionBookingStatus('cancelado', 'aceito'), false);

  // Financial reconciliation across Client, Pro and Admin payouts
  for (const payout of INITIAL_PAYOUTS) {
    const bk = INITIAL_BOOKINGS.find((b) => b.code === payout.bookingCode);
    assert.ok(bk, `Payout ${payout.id} missing booking`);
    if (bk) {
      const grossCents =
        bk.baseSubtotalCents + bk.ingredientsCostCents + bk.travelFeeCents + bk.addonsTotalCents;
      assert.equal(toCents(payout.grossAmount), grossCents);
      assert.equal(toCents(payout.commissionAmount), bk.platformCommissionCents);
      assert.equal(toCents(payout.netAmount), bk.chefNetPayoutCents);
      assert.equal(
        toCents(payout.commissionAmount) + toCents(payout.netAmount),
        toCents(payout.grossAmount)
      );
    }
  }

  const m = calculateChefMargin({
    guests: 12,
    pricePerGuest: 150,
    ingredientCostPerGuest: 42,
    commissionPercent: 10,
    transportAndAuxCost: 180,
  });
  assert.equal(m.grossRevenue, 1800);
  assert.equal(m.ingredientsTotal, 504);
  assert.equal(m.platformFee, 180);
  assert.equal(m.netProfit, 1800 - 504 - 180 - 180);
});

test('Persistência após reiniciar, migração V2->V2.1 e IA Pro', () => {
  const legacyPayload = {
    bookings: [
      {
        ...INITIAL_BOOKINGS[0],
        status: 'confirmado', // legacy V2 status
      },
    ],
  };
  const fallback = {
    themeMode: 'light' as const,
    role: 'client' as const,
    userProfile: INITIAL_USER_PROFILE,
    favoriteChefIds: [],
    compareChefIds: [],
    chefs: CHEFS,
    dishes: DISHES,
    categories: CATEGORIES,
    reviews: INITIAL_REVIEWS,
    bookings: INITIAL_BOOKINGS,
    proposals: INITIAL_PROPOSALS,
    conversations: INITIAL_CONVERSATIONS,
    notifications: INITIAL_NOTIFICATIONS,
    coupons: INITIAL_COUPONS,
    adminClients: INITIAL_ADMIN_CLIENTS,
    payouts: INITIAL_PAYOUTS,
    supportTickets: INITIAL_SUPPORT_TICKETS,
    reports: INITIAL_REPORTS,
    disputes: INITIAL_DISPUTES,
    proSettings: INITIAL_PRO_SETTINGS,
    platformSettings: INITIAL_PLATFORM_SETTINGS,
    liveSessions: [],
    favoriteAddresses: INITIAL_FAVORITE_ADDRESSES,
    recurringPlans: INITIAL_RECURRING_PLANS,
    verificationProfiles: INITIAL_VERIFICATION_PROFILES,
    safetyIncidents: [],
    blockedUsers: [],
    wasteLogs: INITIAL_WASTE_LOGS,
    notificationPrefs: INITIAL_NOTIFICATION_PREFS,
    consents: INITIAL_CONSENTS,
    auditLogs: INITIAL_AUDIT_LOGS,
  };
  const roundTrip = JSON.parse(JSON.stringify(legacyPayload));
  const migrated = migratePersistedState(roundTrip, fallback);
  assert.equal(migrated.bookings[0].status, 'aceito');
  assert.ok(migrated.bookings[0].totalPriceCents > 0);
  assert.ok(migrated.dishes.length >= 60);
  assert.ok(Array.isArray(migrated.recurringPlans));
  assert.ok(Array.isArray(migrated.liveSessions));

  const proReply = generateProAIResponse('Calcule margem de lucro para 10 pessoas', 'Lorenzo Bellini');
  assert.equal(proReply.category, 'margin');
  assert.ok(proReply.marginData);
});

function makeTestState(): PersistedState {
  return {
    themeMode: 'light',
    role: 'client',
    userProfile: { ...INITIAL_USER_PROFILE },
    favoriteChefIds: ['chef-1'],
    compareChefIds: [],
    chefs: CHEFS.map((c) => ({ ...c, menus: [...c.menus], availableDates: [...c.availableDates] })),
    dishes: DISHES.map((d) => ({ ...d, dietaryTags: [...d.dietaryTags] })),
    categories: CATEGORIES.map((c) => ({ ...c })),
    reviews: INITIAL_REVIEWS.map((r) => ({ ...r })),
    bookings: INITIAL_BOOKINGS.map((b) => ({ ...b, allergies: [...b.allergies], addons: [...b.addons] })),
    proposals: INITIAL_PROPOSALS.map((p) => ({ ...p, allergies: [...p.allergies], addons: [...p.addons] })),
    conversations: INITIAL_CONVERSATIONS.map((c) => ({ ...c, messages: [...c.messages] })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
    coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
    adminClients: INITIAL_ADMIN_CLIENTS.map((c) => ({ ...c })),
    payouts: INITIAL_PAYOUTS.map((p) => ({ ...p })),
    supportTickets: INITIAL_SUPPORT_TICKETS.map((t) => ({ ...t })),
    reports: INITIAL_REPORTS.map((r) => ({ ...r })),
    disputes: INITIAL_DISPUTES.map((d) => ({ ...d })),
    proSettings: { ...INITIAL_PRO_SETTINGS, transactions: [...INITIAL_PRO_SETTINGS.transactions] },
    platformSettings: { ...INITIAL_PLATFORM_SETTINGS },
    liveSessions: [],
    favoriteAddresses: INITIAL_FAVORITE_ADDRESSES.map((a) => ({ ...a })),
    recurringPlans: INITIAL_RECURRING_PLANS.map((r) => ({ ...r, occurrences: [...r.occurrences] })),
    verificationProfiles: INITIAL_VERIFICATION_PROFILES.map((v) => ({ ...v })),
    safetyIncidents: [],
    blockedUsers: [],
    wasteLogs: INITIAL_WASTE_LOGS.map((w) => ({ ...w })),
    notificationPrefs: { ...INITIAL_NOTIFICATION_PREFS },
    consents: INITIAL_CONSENTS.map((c) => ({ ...c })),
    auditLogs: INITIAL_AUDIT_LOGS.map((a) => ({ ...a })),
  };
}

test('Missão 04 #1/#2/#7: Proposta negociada preserva valor, cardápio, convidados, restrições e bloqueia mutação após aceite', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const chosenMenu = chef.menus[1] ?? chef.menus[0];
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  const customProposal: QuoteProposal = {
    id: 'prop-custom-negotiated',
    code: 'ORC-2026-9999',
    chefId: chef.id,
    clientName: 'Marina Costa',
    serviceType: 'Menu Degustação Especial',
    menuId: chosenMenu.id,
    menuTitle: chosenMenu.title,
    durationHours: 5,
    date: freeDate,
    time: '19:30',
    guests: 11,
    address: 'Rua Haddock Lobo, 1200 - Jardins, São Paulo',
    dietaryNotes: 'Cliente celíaca e sem derivados de leite.',
    allergies: ['Sem Glúten', 'Sem Lactose'],
    ingredientProvider: 'cliente',
    addons: [{ id: 'addon-wine', label: 'Harmonização de vinhos', price: 320 }],
    estimatedTotal: 2745.8,
    estimatedTotalCents: toCents(2745.8),
    chefNote: 'Valor fechado negociado no chat.',
    status: 'enviada',
    createdAt: getRelativeIsoDate(0),
  };

  const stateWithProp: PersistedState = {
    ...base,
    proposals: [customProposal, ...base.proposals],
  };

  const accepted = applyAcceptProposal(stateWithProp, customProposal.id);
  assert.equal(accepted.ok, true);
  assert.ok(accepted.booking);

  const bk = accepted.booking!;
  assert.equal(bk.totalPriceCents, customProposal.estimatedTotalCents);
  assert.equal(bk.totalPrice, 2745.8);
  assert.equal(bk.menuId, chosenMenu.id);
  assert.equal(bk.menuTitle, chosenMenu.title);
  assert.equal(bk.guests, 11);
  assert.equal(bk.ingredientProvider, 'cliente');
  assert.equal(bk.addons.length, 1);
  assert.equal(bk.addons[0].id, 'addon-wine');
  assert.equal(bk.allergies.includes('Sem Glúten'), true);
  assert.equal(bk.allergies.includes('Sem Lactose'), true);
  assert.equal(bk.dietaryNotes, 'Cliente celíaca e sem derivados de leite.');
  assert.equal(bk.dietaryConfirmationRequired, true);
  assert.equal(bk.dietaryConfirmedByChef, false);

  // Fix #2: Immutable after acceptance — cannot mutate status/re-accept
  const mutateAfterAccept = applyUpdateProposalStatus(accepted.state, customProposal.id, 'recusada');
  assert.equal(mutateAfterAccept.ok, false);
  const reAccept = applyAcceptProposal(accepted.state, customProposal.id);
  assert.equal(reAccept.ok, false);
  assert.equal(reAccept.booking?.id, bk.id);
});

test('Missão 04 #3: Revalidação obrigatória de condições ao aceitar proposta (chef aprovado, data, lotação, endereço)', () => {
  const base = makeTestState();
  const pendingChef = base.chefs[0];
  const freeDate = pendingChef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === pendingChef.id && b.date === d)
  )!;

  const propTemplate: QuoteProposal = {
    id: 'prop-reval',
    code: 'ORC-2026-9998',
    chefId: pendingChef.id,
    clientName: 'Marina Costa',
    serviceType: 'Jantar',
    date: freeDate,
    time: '20:00',
    guests: 8,
    address: 'Rua Augusta, 900, São Paulo',
    dietaryNotes: 'Sem restrições',
    allergies: [],
    ingredientProvider: 'chef',
    addons: [],
    estimatedTotal: 1500,
    estimatedTotalCents: 150000,
    chefNote: 'Proposta teste',
    status: 'enviada',
    createdAt: getRelativeIsoDate(0),
  };

  // Unapproved chef
  const unapprovedState: PersistedState = {
    ...base,
    chefs: base.chefs.map((c) => (c.id === pendingChef.id ? { ...c, approvalStatus: 'pending' } : c)),
    proposals: [propTemplate, ...base.proposals],
  };
  assert.equal(applyAcceptProposal(unapprovedState, propTemplate.id).ok, false);

  // Over chef capacity
  const overCapState: PersistedState = {
    ...base,
    proposals: [{ ...propTemplate, guests: pendingChef.maxGuests + 5 }, ...base.proposals],
  };
  assert.equal(applyAcceptProposal(overCapState, propTemplate.id).ok, false);

  // Unavailable date
  const badDateState: PersistedState = {
    ...base,
    proposals: [{ ...propTemplate, date: getRelativeIsoDate(80) }, ...base.proposals],
  };
  assert.equal(applyAcceptProposal(badDateState, propTemplate.id).ok, false);

  // Missing address
  const badAddrState: PersistedState = {
    ...base,
    proposals: [{ ...propTemplate, address: 'abc' }, ...base.proposals],
  };
  assert.equal(applyAcceptProposal(badAddrState, propTemplate.id).ok, false);
});

test('Missão 04 #4/#5: Janela início/término (preparo + duração + deslocamento) e bloqueio de sobreposição na agenda', () => {
  const w = computeServiceScheduleWindow({
    startTime: '20:00',
    durationHours: 4,
    distanceKm: 6,
    prepMinutes: 60,
  });
  assert.equal(w.startTime, '20:00');
  assert.equal(w.endTime, '00:00');
  assert.equal(w.travelMinutes, 45);
  assert.equal(w.blockedStartMin, 20 * 60 - 60 - 45);
  assert.equal(w.blockedEndMin, 24 * 60 + 45);

  const chef = CHEFS[0];
  const freeDate = getRelativeIsoDate(15);
  const booked = {
    ...INITIAL_BOOKINGS[0],
    id: 'bk-window-1',
    chefId: chef.id,
    date: freeDate,
    time: '19:00',
    durationHours: 4,
    prepMinutes: 60,
    travelMinutes: 30,
    status: 'aceito' as const,
  };

  // Overlapping window at 20:30 same chef & day MUST be rejected
  assert.equal(
    hasScheduleConflict(chef.id, freeDate, '20:30', [booked], {
      durationHours: 3,
      distanceKm: chef.distanceKm,
    }),
    true
  );

  // Adjacent too-close slot at 23:15 overlaps return/prep buffer -> rejected
  assert.equal(
    hasScheduleConflict(chef.id, freeDate, '23:15', [booked], {
      durationHours: 2,
      distanceKm: chef.distanceKm,
    }),
    true
  );

  // Morning slot 10:00 with 3h duration finishes long before evening block -> allowed
  assert.equal(
    hasScheduleConflict(chef.id, freeDate, '10:00', [booked], {
      durationHours: 3,
      distanceKm: chef.distanceKm,
    }),
    false
  );

  // Overlapping windows utility direct check
  const morning = computeServiceScheduleWindow({ startTime: '10:00', durationHours: 2, distanceKm: 5 });
  const evening = computeServiceScheduleWindow({ startTime: '19:00', durationHours: 4, distanceKm: 5 });
  assert.equal(scheduleWindowsOverlap(morning, evening), false);
  const overlapNight = computeServiceScheduleWindow({ startTime: '20:00', durationHours: 3, distanceKm: 5 });
  assert.equal(scheduleWindowsOverlap(evening, overlapNight), true);
});

test('Missão 04 #6/#8: Bloqueio de preparo sem pagamento simulado e confirmação alimentar explícita antes do pagamento', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  // Create booking with Sem Glúten (unverified for Lorenzo)
  const created = applyCreateBooking(base, {
    chefId: chef.id,
    clientName: 'Marina Costa',
    serviceType: chef.services[0],
    menuId: chef.menus[0].id,
    selectedDishIds: [],
    date: freeDate,
    time: '20:00',
    guests: 6,
    address: 'Rua Oscar Freire, 1000 - São Paulo',
    dietaryNotes: 'Celíaca',
    allergies: ['Sem Glúten'],
    ingredientProvider: 'chef',
    addons: [],
    paymentMethod: 'cartao_simulado',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.booking.dietaryConfirmationRequired, true);
  assert.equal(created.booking.dietaryConfirmedByChef, false);

  // Chef accepts solicitation -> booking moves to 'aceito'
  const accepted = applyUpdateBookingStatus(created.state, created.booking.id, 'aceito');
  assert.equal(accepted.ok, true);

  // Fix #6: Cannot jump to 'preparo' while unpaid
  const blockedPrep = applyUpdateBookingStatus(accepted.state, created.booking.id, 'preparo');
  assert.equal(blockedPrep.ok, false);
  assert.equal(
    validateStatusTransition(
      accepted.state.bookings.find((b) => b.id === created.booking.id)!,
      'preparo'
    ).ok,
    false
  );

  // Fix #8: Payment MUST fail until chef explicitly confirms dietary restrictions
  const blockedPay = applyConfirmSimulatedPayment(accepted.state, created.booking.id);
  assert.equal(blockedPay.ok, false);

  // Chef confirms dietary restrictions -> now payment succeeds
  const dietaryOk = applyConfirmDietaryRestrictions(accepted.state, created.booking.id);
  assert.equal(dietaryOk.ok, true);

  const paid = applyConfirmSimulatedPayment(dietaryOk.state, created.booking.id);
  assert.equal(paid.ok, true);

  // Now moving to 'preparo' succeeds
  const prepOk = applyUpdateBookingStatus(paid.state, created.booking.id, 'preparo');
  assert.equal(prepOk.ok, true);
});

test('Missão 04 #9: Idempotência estrita em pagamentos, aceites, saques, repasses e cancelamentos repetidos', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === base.proSettings.activeChefId)!;
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  const c1 = applyCreateBooking(base, {
    chefId: chef.id,
    clientName: 'Marina Costa',
    serviceType: chef.services[0],
    menuId: chef.menus[0].id,
    selectedDishIds: [],
    date: freeDate,
    time: '13:00',
    guests: 4,
    address: 'Alameda Campinas, 500 - São Paulo',
    dietaryNotes: 'Sem restrições',
    allergies: [],
    ingredientProvider: 'chef',
    addons: [],
    paymentMethod: 'pix_simulado',
  });
  assert.equal(c1.ok, true);
  if (!c1.ok) return;

  const sAccepted = applyUpdateBookingStatus(c1.state, c1.booking.id, 'aceito');
  assert.equal(sAccepted.ok, true);

  const initialPendingCents = toCents(sAccepted.state.proSettings.pendingBalance);
  const initialPayoutCount = sAccepted.state.payouts.length;

  // Triple payment call -> only first credits pendingBalance & creates 1 payout
  const p1 = applyConfirmSimulatedPayment(sAccepted.state, c1.booking.id);
  const p2 = applyConfirmSimulatedPayment(p1.state, c1.booking.id);
  const p3 = applyConfirmSimulatedPayment(p2.state, c1.booking.id);
  assert.equal(p1.ok, true);
  assert.equal(p2.ok, false);
  assert.equal(p3.ok, false);
  assert.equal(
    toCents(p3.state.proSettings.pendingBalance),
    initialPendingCents + c1.booking.chefNetPayoutCents
  );
  assert.equal(p3.state.payouts.length, initialPayoutCount + 1);

  // Double payout settlement -> second call blocked cleanly
  const newPayout = p3.state.payouts.find((p) => p.bookingCode === c1.booking.code)!;
  const wBeforePayout = toCents(p3.state.proSettings.walletBalance);
  const m1 = applyMarkPayoutPaid(p3.state, newPayout.id);
  const m2 = applyMarkPayoutPaid(m1.state, newPayout.id);
  assert.equal(m1.ok, true);
  assert.equal(m2.ok, false);
  assert.equal(
    toCents(m2.state.proSettings.walletBalance),
    wBeforePayout + c1.booking.chefNetPayoutCents
  );

  // Repeated withdrawals cannot overdraw walletBalance below 0
  const withdrawAmt = m2.state.proSettings.walletBalance;
  const wd1 = applySimulatedWithdrawal(m2.state, withdrawAmt, 'Conta Demo');
  const wd2 = applySimulatedWithdrawal(wd1.state, withdrawAmt, 'Conta Demo');
  assert.equal(wd1.ok, true);
  assert.equal(wd2.ok, false);
  assert.equal(toCents(wd2.state.proSettings.walletBalance), 0);

  // Repeated cancelBooking -> strictly idempotent (returns unchanged state, refunds only once)
  const cancelTarget = p1.state;
  const can1 = applyCancelBooking(cancelTarget, c1.booking.id, 'Teste estorno');
  const can2 = applyCancelBooking(can1.state, c1.booking.id, 'Teste estorno 2');
  assert.equal(can1.ok, true);
  assert.equal(can2.state, can1.state);
  assert.equal(can2.state.proSettings.transactions.length, can1.state.proSettings.transactions.length);
  assert.equal(toCents(can2.state.proSettings.pendingBalance), initialPendingCents);
});

test('Missão 04 #10: Validação estrita de horários reais, convidados inteiros e valores monetários finitos', () => {
  assert.equal(isValidTimeHHMM('00:00'), true);
  assert.equal(isValidTimeHHMM('23:59'), true);
  assert.equal(isValidTimeHHMM('24:00'), false);
  assert.equal(isValidTimeHHMM('25:99'), false);
  assert.equal(isValidTimeHHMM('19:60'), false);
  assert.equal(isValidTimeHHMM('-1:00'), false);
  assert.equal(isValidTimeHHMM('abcd'), false);

  assert.equal(isValidIntegerGuests(6), true);
  assert.equal(isValidIntegerGuests(6.5), false);
  assert.equal(isValidIntegerGuests(0), false);
  assert.equal(isValidIntegerGuests(-3), false);
  assert.equal(isValidIntegerGuests(Number.NaN), false);

  assert.equal(isFiniteNonNegative(100), true);
  assert.equal(isFiniteNonNegative(0), true);
  assert.equal(isFiniteNonNegative(-1), false);
  assert.equal(isFiniteNonNegative(Number.NaN), false);
  assert.equal(isFiniteNonNegative(Number.POSITIVE_INFINITY), false);

  const chef = CHEFS[0];
  const freeDate = chef.availableDates.find(
    (d) => !INITIAL_BOOKINGS.some((b) => b.chefId === chef.id && b.date === d)
  )!;
  const badTimeBooking = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Teste',
      serviceType: chef.services[0],
      menuId: chef.menus[0].id,
      selectedDishIds: [],
      date: freeDate,
      time: '25:99',
      guests: 6,
      address: 'Av Paulista, 1000',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      paymentMethod: 'cartao_simulado',
    },
    { chefs: CHEFS, bookings: [], coupons: INITIAL_COUPONS, commissionPercent: 10, clientServiceFeePercent: 5 }
  );
  assert.equal(badTimeBooking.ok, false);

  const fractionalGuestsBooking = validateBookingCreation(
    {
      chefId: chef.id,
      clientName: 'Teste',
      serviceType: chef.services[0],
      menuId: chef.menus[0].id,
      selectedDishIds: [],
      date: freeDate,
      time: '20:00',
      guests: 4.5,
      address: 'Av Paulista, 1000',
      dietaryNotes: '',
      allergies: [],
      ingredientProvider: 'chef',
      addons: [],
      paymentMethod: 'cartao_simulado',
    },
    { chefs: CHEFS, bookings: [], coupons: INITIAL_COUPONS, commissionPercent: 10, clientServiceFeePercent: 5 }
  );
  assert.equal(fractionalGuestsBooking.ok, false);
});

test('Missão 04 #11: Consistência contábil e de agenda completa (seed + ciclo completo Cliente/Pro/Admin)', () => {
  const initialState = makeTestState();
  const seedCheck = verifyLedgerConsistency(initialState);
  assert.equal(seedCheck.ok, true, `Seed ledger check errors: ${seedCheck.errors.join('; ')}`);

  // Execute a full proposal -> acceptance -> dietary confirmation -> payment -> completion -> payout cycle
  const chef = initialState.chefs.find((c) => c.id === initialState.proSettings.activeChefId)!;
  const freeDate = chef.availableDates.find(
    (d) => !initialState.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;
  const prop: QuoteProposal = {
    id: 'prop-ledger-full',
    code: 'ORC-2026-8888',
    chefId: chef.id,
    clientName: 'Marina Costa',
    serviceType: 'Menu Completo',
    menuId: chef.menus[0].id,
    menuTitle: chef.menus[0].title,
    durationHours: chef.menus[0].durationHours,
    date: freeDate,
    time: '12:00',
    guests: 8,
    address: 'Rua Bela Cintra, 1500 - São Paulo',
    dietaryNotes: 'Sem Glúten estrito',
    allergies: ['Sem Glúten'],
    ingredientProvider: 'chef',
    addons: [],
    estimatedTotal: 1990.5,
    estimatedTotalCents: toCents(1990.5),
    chefNote: 'Proposta fechada',
    status: 'enviada',
    createdAt: getRelativeIsoDate(0),
  };

  let cur: PersistedState = { ...initialState, proposals: [prop, ...initialState.proposals] };
  const s1 = applyAcceptProposal(cur, prop.id);
  assert.equal(s1.ok, true);
  cur = s1.state;
  const bkId = s1.booking!.id;

  cur = applyConfirmDietaryRestrictions(cur, bkId).state;
  cur = applyConfirmSimulatedPayment(cur, bkId).state;
  cur = applyUpdateBookingStatus(cur, bkId, 'preparo').state;
  cur = applyUpdateBookingStatus(cur, bkId, 'a_caminho').state;
  cur = applyUpdateBookingStatus(cur, bkId, 'em_andamento').state;
  cur = applyUpdateBookingStatus(cur, bkId, 'concluido').state;

  const pay = cur.payouts.find((p) => p.bookingCode === s1.booking!.code)!;
  cur = applyMarkPayoutPaid(cur, pay.id).state;

  const finalCheck = verifyLedgerConsistency(cur);
  assert.equal(finalCheck.ok, true, `Lifecycle ledger check errors: ${finalCheck.errors.join('; ')}`);
});

test('V3 Modalidades (13 formatos) e fluxo de entrega (retirada vs entrega chef/parceiro + tentativas)', () => {
  assert.equal(ALL_SERVICE_MODALITIES.length, 13);
  const marmitaRule = getModalityRule('marmitas');
  assert.equal(marmitaRule.flowKind, 'entrega');
  assert.equal(marmitaRule.supportsPickup, true);

  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  // Delivery booking charges delivery fee (0 when pickup)
  const resDelivery = applyCreateBooking(base, {
    chefId: chef.id,
    clientName: 'Camila Duarte',
    serviceType: 'Marmitas da Semana',
    modalityId: 'marmitas',
    flowKind: 'entrega',
    fulfillmentMode: 'entrega_chef',
    recipientName: 'Portaria Camila',
    deliveryInstructions: 'Deixar na portaria se ausente',
    menuId: chef.menus[0].id,
    selectedDishIds: [],
    date: freeDate,
    time: '12:00',
    guests: 4,
    address: 'Alameda Lorena, 1420 - São Paulo',
    dietaryNotes: 'Sem restrições',
    allergies: [],
    ingredientProvider: 'chef',
    addons: [],
    paymentMethod: 'pix_simulado',
  });
  assert.equal(resDelivery.ok, true);
  if (!resDelivery.ok) return;
  assert.equal(resDelivery.booking.flowKind, 'entrega');
  assert.equal(resDelivery.booking.deliveryFee, marmitaRule.baseDeliveryFee);
  assert.ok(resDelivery.booking.deliveryCode);

  // Cannot mix presencial statuses into delivery booking
  const invalidJump = validateStatusTransition(
    { status: 'preparo', paymentStatus: 'simulado_pago', flowKind: 'entrega' },
    'a_caminho'
  );
  assert.equal(invalidJump.ok, false);

  // Advance delivery flow cleanly
  let cur = applyUpdateBookingStatus(resDelivery.state, resDelivery.booking.id, 'aceito').state;
  cur = applyConfirmSimulatedPayment(cur, resDelivery.booking.id).state;
  cur = applyUpdateBookingStatus(cur, resDelivery.booking.id, 'preparo').state;
  cur = applyUpdateBookingStatus(cur, resDelivery.booking.id, 'embalando').state;
  cur = applyUpdateBookingStatus(cur, resDelivery.booking.id, 'saiu_entrega').state;

  // Log absent recipient attempt cleanly
  const att = applyLogDeliveryAttempt(cur, resDelivery.booking.id, 'destinatario_ausente', 'Interfone sem resposta', 'deixar_portaria');
  assert.equal(att.ok, true);
  cur = att.state;

  // Verify delivery code
  const code = resDelivery.booking.deliveryCode!.code;
  const verified = applyVerifyBookingConfirmationCode(cur, resDelivery.booking.id, 'entrega', code);
  assert.equal(verified.ok, true);
  cur = applyUpdateBookingStatus(verified.state, resDelivery.booking.id, 'concluido').state;
  assert.equal(verifyLedgerConsistency(cur).ok, true);
});

test('V3 DuChef Live: autorização, controle de acesso, GPS real vs Demo, coordenada obsoleta e auto-encerramento', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  const created = applyCreateBooking(base, {
    chefId: chef.id,
    clientName: 'Camila Duarte',
    serviceType: 'Chef em casa',
    menuId: chef.menus[0].id,
    selectedDishIds: [],
    date: freeDate,
    time: '20:00',
    guests: 4,
    address: 'Alameda Lorena, 1420 - São Paulo',
    dietaryNotes: '',
    allergies: [],
    ingredientProvider: 'chef',
    addons: [],
    paymentMethod: 'cartao_simulado',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  // Must NOT allow live tracking before payment/authorization
  assert.equal(canStartLiveTracking(created.booking).ok, false);
  const blockedLive = applyStartLiveSession(created.state, created.booking.id, 'demo');
  assert.equal(blockedLive.ok, false);

  let cur = applyUpdateBookingStatus(created.state, created.booking.id, 'aceito').state;
  cur = applyConfirmSimulatedPayment(cur, created.booking.id).state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'preparo').state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'a_caminho').state;

  const started = applyStartLiveSession(cur, created.booking.id, 'demo', 1_000_000);
  assert.equal(started.ok, true);
  cur = started.state;
  const sid = started.sessionId!;
  const session = cur.liveSessions.find((s) => s.id === sid)!;

  // Access control: only participants allowed
  assert.equal(canAccessLiveSession(session, 'Camila Duarte', 'client'), true);
  assert.equal(canAccessLiveSession(session, 'chef-1', 'pro'), true);
  assert.equal(canAccessLiveSession(session, 'Intruso Qualquer', 'client'), false);

  // Staleness check (>90s)
  assert.equal(isLocationStale(session.currentPosition, 1_000_000 + 30_000), false);
  assert.equal(isLocationStale(session.currentPosition, 1_000_000 + 120_000), true);

  // Advance demo & update real GPS coordinate & report delay
  cur = applyAdvanceDemoLive(cur, sid, 0.3, 1_020_000).state;
  cur = applyUpdateLiveRealCoordinate(cur, sid, {
    latitude: -23.568,
    longitude: -46.666,
    accuracyMeters: 12,
    timestamp: 1_040_000,
    source: 'real_gps',
  }).state;
  assert.equal(cur.liveSessions[0].mode, 'real_gps');
  cur = applyReportLiveDelay(cur, sid, 15, 'Chuva forte na região').state;
  assert.equal(cur.liveSessions[0].delayMinutes, 15);

  // Auto-stop when booking concludes or cancels + masks residential address
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'em_andamento').state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'concluido').state;
  assert.equal(cur.liveSessions[0].status, 'encerrada');
  assert.ok(maskResidentialAddress('Alameda Lorena, 1420 · Jardins, SP', false).includes('protegido'));
  assert.equal(verifyLedgerConsistency(cur).ok, true);

  // Manual stop test
  const stopNoop = applyStopLiveSession(cur, sid, 'manual_stop');
  assert.equal(stopNoop.ok, true);
});

test('V3 Segurança presencial (TTL/3 tentativas/uso único), Despesa Extra explícita, Gorjeta e Contato de Confiança', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const freeDate = chef.availableDates.find(
    (d) => !base.bookings.some((b) => b.chefId === chef.id && b.date === d && b.status !== 'cancelado')
  )!;

  const created = applyCreateBooking(base, {
    chefId: chef.id,
    clientName: 'Camila Duarte',
    serviceType: chef.services[0],
    menuId: chef.menus[0].id,
    selectedDishIds: [],
    date: freeDate,
    time: '19:30',
    guests: 4,
    address: 'Alameda Lorena, 1420 - São Paulo',
    dietaryNotes: 'Sem Glúten',
    allergies: ['Sem Glúten'],
    ingredientProvider: 'chef',
    addons: [],
    paymentMethod: 'cartao_simulado',
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  const arrivalCode = created.booking.arrivalCode!;
  // Expired code fails cleanly
  assert.equal(verifyConfirmationCode(arrivalCode, arrivalCode.code, Date.parse(arrivalCode.expiresAt) + 5000).ok, false);

  let cur = applyUpdateBookingStatus(created.state, created.booking.id, 'aceito').state;
  cur = applyConfirmDietaryRestrictions(cur, created.booking.id).state;
  cur = applyConfirmSimulatedPayment(cur, created.booking.id).state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'preparo').state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'a_caminho').state;

  // 3 wrong attempts lock the arrival code
  let bkCur = cur;
  for (let i = 0; i < 3; i++) {
    const wrong = applyVerifyBookingConfirmationCode(bkCur, created.booking.id, 'chegada', '0000');
    assert.equal(wrong.ok, false);
    bkCur = wrong.state;
  }
  assert.equal(applyVerifyBookingConfirmationCode(bkCur, created.booking.id, 'chegada', arrivalCode.code).ok, false);

  // Valid code once succeeds, second reuse blocked
  const okCode = applyVerifyBookingConfirmationCode(cur, created.booking.id, 'chegada', arrivalCode.code);
  assert.equal(okCode.ok, true);
  assert.equal(okCode.state.bookings.find((b) => b.id === created.booking.id)?.status, 'chegou');
  assert.equal(applyVerifyBookingConfirmationCode(okCode.state, created.booking.id, 'chegada', arrivalCode.code).ok, false);

  // Extra expense: pending MUST NOT change booking totalPriceCents silently
  cur = okCode.state;
  const totalBefore = cur.bookings.find((b) => b.id === created.booking.id)!.totalPriceCents;
  const expReq = applyRequestExtraExpense(cur, created.booking.id, { description: 'Trufa fresca extra', amount: 120 });
  assert.equal(expReq.ok, true);
  cur = expReq.state;
  assert.equal(cur.bookings.find((b) => b.id === created.booking.id)!.totalPriceCents, totalBefore);

  // Approve extra expense (idempotent)
  const expId = expReq.expense!.id;
  const expOk = applyDecideExtraExpense(cur, created.booking.id, expId, 'aprovada');
  assert.equal(expOk.ok, true);
  cur = applyDecideExtraExpense(expOk.state, created.booking.id, expId, 'aprovada').state; // 2nd call no-op
  assert.equal(cur.bookings.find((b) => b.id === created.booking.id)!.totalPriceCents, totalBefore + 12000);

  // Trusted contact share & safety incident
  cur = applyShareTrustedContact(cur, created.booking.id, 'Irmã', '11999998888').state;
  assert.ok(cur.bookings.find((b) => b.id === created.booking.id)?.trustedContact?.summaryText.includes(created.booking.code));
  cur = applyCreateSafetyIncident(cur, {
    bookingCode: created.booking.code,
    reporterRole: 'client',
    reporterName: 'Camila Duarte',
    category: 'atraso',
    description: 'Chegada com pequeno atraso registrado.',
  }).state;

  // Complete & optional tip (idempotent)
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'em_andamento').state;
  cur = applyUpdateBookingStatus(cur, created.booking.id, 'concluido').state;
  const wBeforeTip = toCents(cur.proSettings.walletBalance);
  const tip1 = applyAddOptionalTip(cur, created.booking.id, 80);
  const tip2 = applyAddOptionalTip(tip1.state, created.booking.id, 80);
  assert.equal(tip1.ok, true);
  assert.equal(tip2.ok, false);
  assert.equal(toCents(tip2.state.proSettings.walletBalance), wBeforeTip + 8000);
  assert.equal(verifyLedgerConsistency(tip2.state).ok, true);
});

test('V3 Recorrências (validação por ocorrência), Food Safety, Compras, RBAC Admin, LGPD e IA', () => {
  const base = makeTestState();
  const chef = base.chefs.find((c) => c.id === 'chef-1')!;
  const existingBk = base.bookings.find((b) => b.chefId === chef.id && b.status !== 'cancelado')!;

  // Recurrence starting on conflicting date marks that specific occurrence paused with conflictReason
  const rec = applyCreateRecurringPlan(base, {
    chefId: chef.id,
    modalityId: 'contratacao_recorrente',
    frequency: 'semanal',
    startDateIso: existingBk.date,
    time: existingBk.time,
    guests: 4,
    estimatedPerOccurrence: 720,
  });
  assert.equal(rec.ok, true);
  const createdPlan = rec.state.recurringPlans[0];
  assert.equal(createdPlan.occurrences[0].status, 'pausada');
  assert.ok(createdPlan.occurrences[0].conflictReason);

  const paused = applyUpdateRecurringPlanStatus(rec.state, createdPlan.id, 'pausada');
  assert.equal(paused.ok, true);

  // Food safety & shopping list scaling
  const fs = buildFoodSafetyProfile(chef.menus[0], ['Sem Glúten', 'Amendoim']);
  assert.equal(fs.allergens.length, 2);
  assert.ok(fs.crossContaminationRisks.length > 0);
  const scaled = scaleMenuShoppingList(chef.menus[0], 10, 'DC-SCALE');
  assert.equal(scaled.length, 3);

  // RBAC Admin + LGPD export + Anonymization
  assert.equal(canAdminAccessModule('financeiro', 'payouts'), true);
  assert.equal(canAdminAccessModule('financeiro', 'security'), false);
  const exported = buildUserPersonalDataExport(paused.state);
  assert.ok(exported.includes('Camila Duarte'));
  const anon = applyAnonymizeUserAccount(paused.state);
  assert.ok(anon.state.userProfile.name.includes('Anonimizado'));
  assert.equal(anon.state.consents.every((c) => c.granted === false), true);

  // Transparent AI helpers
  const missing = detectMissingBookingRequirements({ query: 'Jantar' });
  assert.ok(missing.length >= 3);
  const comp = compareCommercialProposals(base.proposals);
  assert.ok(comp.items.length > 0);
  const mealPlan = generateWeeklyMealPlanSuggestion(chef, 4, ['Sem Glúten']);
  assert.equal(mealPlan.days.length, 5);
  assert.ok(mealPlan.dietaryNote.includes('confirmação explícita'));
});

test('V3.5 Dataset sintético ampliado, determinístico e referencialmente íntegro', () => {
  assert.ok(CHEFS.length >= 150, `CHEFS=${CHEFS.length}`);
  assert.ok(DISHES.length >= 500, `DISHES=${DISHES.length}`);
  assert.ok(EXPERIENCES.length >= 80, `EXPERIENCES=${EXPERIENCES.length}`);
  assert.ok(CATEGORIES.length >= 30, `CATEGORIES=${CATEGORIES.length}`);
  assert.ok(INITIAL_REVIEWS.length >= 800, `REVIEWS=${INITIAL_REVIEWS.length}`);
  assert.ok(INITIAL_BOOKINGS.length >= 200, `BOOKINGS=${INITIAL_BOOKINGS.length}`);
  assert.ok(INITIAL_PROPOSALS.length >= 150, `PROPOSALS=${INITIAL_PROPOSALS.length}`);
  assert.ok(INITIAL_CONVERSATIONS.length >= 100, `CONVERSATIONS=${INITIAL_CONVERSATIONS.length}`);
  assert.ok(INITIAL_COUPONS.length >= 50, `COUPONS=${INITIAL_COUPONS.length}`);
  assert.ok(INITIAL_PAYOUTS.length >= 100, `PAYOUTS=${INITIAL_PAYOUTS.length}`);
  assert.ok(INITIAL_RECURRING_PLANS.length >= 40, `RECURRING=${INITIAL_RECURRING_PLANS.length}`);
  assert.ok(INITIAL_SUPPORT_TICKETS.length >= 50, `TICKETS=${INITIAL_SUPPORT_TICKETS.length}`);
  assert.ok(INITIAL_DISPUTES.length >= 25, `DISPUTES=${INITIAL_DISPUTES.length}`);
  assert.equal(SYNTHETIC_COMPANIES.length, 25);
  assert.equal(SYNTHETIC_EVENTS.length, 40);
  assert.equal(SYNTHETIC_TEAMS.length, 30);
  assert.ok(GENERATED_DATASET_SUMMARY.chefs >= 120);

  const chefIds = new Set(CHEFS.map((c) => c.id));
  assert.equal(chefIds.size, CHEFS.length, 'IDs de chef duplicados');
  const dishIds = new Set(DISHES.map((d) => d.id));
  assert.equal(dishIds.size, DISHES.length, 'IDs de prato duplicados');
  const bookingCodes = new Set(INITIAL_BOOKINGS.map((b) => b.code));
  assert.equal(bookingCodes.size, INITIAL_BOOKINGS.length, 'Códigos de reserva duplicados');

  for (const chef of CHEFS) {
    assert.ok(chef.credentials.some((c) => c.toLowerCase().includes('demonstrativo')));
    assert.ok(chef.availableDates.every((iso) => !isIsoDateInPast(iso)));
  }
  for (const dish of DISHES) assert.ok(chefIds.has(dish.chefId));
  for (const experience of EXPERIENCES) assert.ok(chefIds.has(experience.chefId));

  const activeSlots = new Set<string>();
  for (const booking of INITIAL_BOOKINGS) {
    assert.ok(chefIds.has(booking.chefId));
    if (booking.status !== 'cancelado') {
      const key = `${booking.chefId}|${booking.date}`;
      assert.ok(!activeSlots.has(key), `Sobreposição em ${key}`);
      activeSlots.add(key);
    }
  }
  for (const payout of INITIAL_PAYOUTS) {
    const booking = INITIAL_BOOKINGS.find((b) => b.code === payout.bookingCode);
    assert.ok(booking, `Repasse sem reserva ${payout.bookingCode}`);
    if (booking) {
      assert.equal(toCents(payout.netAmount), booking.chefNetPayoutCents);
      assert.ok(booking.status !== 'cancelado');
    }
  }
});

test('V3.5 Live: validação de coordenadas, GPS real honesto e retenção', () => {
  const now = Date.parse('2027-05-12T15:00:00Z');
  const valid = validateLiveCoordinate(
    { latitude: -23.5612, longitude: -46.6558, timestamp: now, accuracyMeters: 12, source: 'real_gps' },
    now
  );
  assert.equal(valid.ok, true);
  assert.equal(validateLiveCoordinate({ latitude: 91, longitude: 0, timestamp: now }, now).ok, false);
  assert.equal(validateLiveCoordinate({ latitude: 0, longitude: 181, timestamp: now }, now).ok, false);
  assert.equal(validateLiveCoordinate({ latitude: 0, longitude: 0, timestamp: now + 600_000 }, now).ok, false);
  assert.equal(validateLiveCoordinate({ latitude: NaN, longitude: 0, timestamp: now }, now).ok, false);

  const destA = resolveIllustrativeDestination('São Paulo', 'Rua Sintética, 100 · Jardins');
  const destB = resolveIllustrativeDestination('São Paulo', 'Rua Sintética, 100 · Jardins');
  assert.equal(destA.latitude, destB.latitude);
  assert.equal(destA.longitude, destB.longitude);

  const base = makeTestState();
  const source = base.bookings.find((b) => b.status === 'concluido');
  assert.ok(source);
  if (!source) return;
  const booking = { ...source, status: 'pago_simulado' as const, paymentStatus: 'simulado_pago' as const };
  const chef = base.chefs.find((c) => c.id === booking.chefId);
  const created = createLiveSessionForBooking({ booking, chef, mode: 'real_gps', nowMs: now });
  assert.equal(created.ok, true);
  if (!created.ok) return;
  const session = created.session;
  assert.equal(session.gpsAwaitingFirstFix, true);
  assert.equal(session.mapIllustrative, true);
  assert.equal(session.connectionState, 'reconnecting');

  const demoAttempt = advanceDemoLiveSession(session, 0.5, now + 1000);
  assert.equal(demoAttempt.currentPosition.latitude, session.currentPosition.latitude);
  assert.equal(demoAttempt.demoProgress, session.demoProgress);

  const fixed = updateLiveSessionWithRealCoordinate(
    session,
    { latitude: -23.562, longitude: -46.656, timestamp: now + 2000, source: 'real_gps' },
    now + 2000
  );
  assert.equal(fixed.gpsAwaitingFirstFix, false);
  assert.equal(fixed.connectionState, 'connected');

  const rejected = updateLiveSessionWithRealCoordinate(
    fixed,
    { latitude: 200, longitude: 0, timestamp: now + 3000, source: 'real_gps' },
    now + 3000
  );
  assert.equal(rejected.connectionState, 'reconnecting');
  assert.equal(rejected.currentPosition.latitude, fixed.currentPosition.latitude);

  const expiredState: PersistedState = {
    ...base,
    liveSessions: [
      { ...fixed, retentionExpiresAt: new Date(now - 1000).toISOString() },
    ],
  };
  const purged = purgeExpiredLiveSessions(expiredState, now);
  const purgedSession = purged.liveSessions[0];
  assert.equal(purgedSession.retentionScrubbed, true);
  assert.equal(purgedSession.status, 'encerrada');
  assert.equal(purgedSession.currentPosition.latitude, 0);
  assert.equal(purgedSession.routeWaypoints.length, 0);
});

test('V3.5 Providers demonstrativos: pagamento idempotente, IA e relay desligado', async () => {
  const providers = getProviders();
  assert.equal(providers.mode, 'demo');
  assert.equal(apiProviders.mode, 'api');
  assert.equal(isLiveRelayConfigured(), false);

  const first = await providers.payment.authorize({
    bookingId: 'bk-provider-test',
    amountCents: 12555,
    method: 'pix_simulado',
    idempotencyKey: 'provider-idempotency-key-v35',
  });
  assert.equal(first.ok, true);
  if (!first.ok || !first.data) throw new Error('Pagamento demo não autorizado');
  assert.equal(first.data.status, 'simulated_paid');
  assert.equal(first.data.amountCents, 12555);
  assert.equal(first.data.demo, true);

  const replay = await providers.payment.authorize({
    bookingId: 'bk-provider-test',
    amountCents: 12555,
    method: 'pix_simulado',
    idempotencyKey: 'provider-idempotency-key-v35',
  });
  assert.equal(replay.ok, true);
  assert.equal(replay.data?.reference, first.data.reference);

  const invalid = await providers.payment.authorize({
    bookingId: 'bk-provider-test',
    amountCents: 0,
    method: 'pix_simulado',
    idempotencyKey: 'invalid',
  });
  assert.equal(invalid.ok, false);

  const refund = await providers.payment.refund(first.data.reference, 1000);
  assert.equal(refund.ok, true);

  const suggestions = await providers.ai.recommendChefs(
    { city: 'São Paulo', budgetPerGuest: 180, guests: 6, restrictions: [] },
    CHEFS
  );
  assert.equal(suggestions.ok, true);
  assert.ok((suggestions.data?.length ?? 0) > 0);

  const data = await providers.data.chefs.list();
  assert.equal(data.ok, true);
  assert.ok((data.data?.length ?? 0) >= 150);
});

test('V4 repositório local tipado: entidades, referências e centavos', () => {
  const store = createInitialV4Store();
  assert.equal(store.version, 4);
  assert.equal(store.families.length, 3);
  assert.equal(store.companies.length, 25);
  assert.equal(store.events.length, 40);
  assert.equal(store.teams.length, 30);
  assert.equal(store.campaigns.length, 5);
  assert.equal(store.giftCards.length, 2);
  assert.equal(store.loyalty.length, 2);
  assert.equal(store.inventory.length, 8);
  assert.equal(store.recipes.length, 3);
  assert.equal(store.cartOrders.length, 3);
  assert.equal(store.couriers.length, 6);
  assert.equal(store.deliveryAssignments.length, 3);

  const unique = (values: string[]) => new Set(values).size === values.length;
  assert.ok(unique(store.families.map((f) => f.id)));
  assert.ok(unique(store.companies.map((c) => c.id)));
  assert.ok(unique(store.events.map((e) => e.id)));
  assert.ok(unique(store.teams.map((t) => t.id)));
  assert.ok(unique(store.campaigns.map((c) => c.id)));
  assert.ok(unique(store.giftCards.map((c) => c.id)));
  assert.ok(unique(store.couriers.map((c) => c.id)));

  for (const company of store.companies) {
    assert.ok(company.costCenters.every((cc) => cc.usedCents <= cc.monthlyLimitCents));
  }
  for (const order of store.cartOrders) {
    const computedSubtotal = order.items.reduce(
      (acc, item) => acc + item.unitPriceCents * item.quantity,
      0
    );
    assert.equal(computedSubtotal, order.subtotalCents);
    assert.equal(
      order.totalCents,
      order.subtotalCents + order.deliveryFeeCents + order.serviceFeeCents - order.discountCents
    );
  }
  assert.equal(store.loyalty[0].points, 101);
  assert.equal(store.campaigns.filter((campaign) => campaign.status === 'ativa').length >= 3, true);
});

test('V4 integridade SHA-256, UUID v5 e serialização canônica', () => {
  assert.equal(
    sha256Hex('abc'),
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad'
  );
  assert.equal(
    sha256Hex(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'
  );
  assert.equal(canonicalJson({ b: 1, a: { d: 2, c: 3 } }), '{"a":{"c":3,"d":2},"b":1}');
  const first = stableUuid('chef', 'chef-1');
  const second = stableUuid('chef', 'chef-1');
  assert.equal(first, second);
  assert.equal(first.length, 36);
  assert.equal(first[14], '5');
  assert.ok('89ab'.includes(first[19]));
  assert.ok(first !== stableUuid('chef', 'chef-2'));
});

test('V4 snapshot local: checksum SHA-256, prévia e detecção de adulteração', () => {
  const store = createInitialV4Store();
  const snapshot = buildLocalSnapshot(store);
  assert.equal(snapshot.format, 'duchef-local-snapshot-v1');
  assert.equal(snapshot.checksum.length, 64);
  const parsed = parseLocalSnapshot(JSON.stringify(snapshot));
  assert.equal(parsed.ok, true);
  assert.equal(parsed.counts.companies, 25);
  assert.equal(parsed.counts.events, 40);
  const tampered = JSON.parse(JSON.stringify(snapshot));
  tampered.store.companies[0].name = 'Adulterada';
  const rejected = parseLocalSnapshot(tampered);
  assert.equal(rejected.ok, false);
  assert.ok(rejected.errors.some((error) => error.includes('Checksum')));
  assert.equal(parseLocalSnapshot('{ inválido').ok, false);
});

test('V4 SQL exporta manifesto, rejeições explícitas e upsert por id', () => {
  const timestamp = '2026-12-09T00:00:00.000Z';
  const bundle = {
    metadata: {
      app: 'DuChef' as const,
      version: '4.0.0-offline',
      schemaVersion: '4.0.0-demo',
      exportedAt: timestamp,
      environment: 'offline-demo' as const,
      databaseConnected: false as const,
      warnings: ['demo'],
    },
    idMap: {},
    counts: { profiles: 1, reviews: 1 },
    collections: {
      profiles: [
        { id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', name: 'Pessoa Demo', email: 'demo@exemplo.com.br', role: 'client' },
      ],
      reviews: [
        { id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', chef_id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc' },
      ],
    },
    manifest: {
      generatedAt: timestamp,
      canonicalization: 'json-stable-keys-v1' as const,
      checksumAlgorithm: 'SHA-256' as const,
      checksum: '',
      entities: {
        profiles: { source: 1, exported: 1, sqlEligible: 1, sqlRejected: 0, reasons: {}, sqlTable: 'profiles' },
        reviews: { source: 1, exported: 1, sqlEligible: 0, sqlRejected: 1, reasons: { sem_booking_id_elegivel: 1 }, sqlTable: 'reviews' },
      },
      rejections: [
        { entity: 'reviews', id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', reason: 'sem_booking_id_elegivel' },
      ],
      totals: { source: 2, exported: 2, sqlEligible: 1, sqlRejected: 1 },
    },
  };
  bundle.manifest.checksum = bundleChecksum(bundle as never);
  const sql = bundleToSql(bundle as never);
  assert.ok(sql.includes('manifest_checksum:'));
  assert.ok(sql.includes('ON CONFLICT (id) DO UPDATE SET'));
  assert.ok(sql.includes('ATENÇÃO reviews: 1 registro(s) não elegível(is) para SQL'));
  assert.ok(!sql.includes('ON CONFLICT DO NOTHING'));
  assert.ok(bundle.manifest.checksum.length === 64);
});

test('V4 matriz de permissões administrativas por recurso e ação', () => {
  assert.equal(canAdminPerform('super_admin', 'companies', 'delete'), true);
  assert.equal(canAdminPerform('auditoria', 'orders', 'read'), true);
  assert.equal(canAdminPerform('auditoria', 'orders', 'export'), true);
  assert.equal(canAdminPerform('auditoria', 'orders', 'update'), false);
  assert.equal(canAdminPerform('auditoria', 'companies', 'create'), false);
  assert.equal(canAdminPerform('marketing', 'marketing', 'create'), true);
  assert.equal(canAdminPerform('marketing', 'finance', 'read'), false);
  assert.equal(canAdminPerform('financeiro', 'data_migration', 'export'), true);
  assert.equal(canAdminPerform('financeiro', 'data_migration', 'create'), false);
  assert.equal(canAdminPerform('verificacao', 'verification', 'approve'), true);
  assert.equal(canAdminPerform('verificacao', 'clients', 'read'), false);
  assert.equal(canAdminAccessModule('super_admin', 'data_migration'), true);
  assert.equal(canAdminAccessModule('marketing', 'marketing'), true);
  assert.equal(canAdminAccessModule('marketing', 'finance'), false);
});

async function runQueuedTests() {
  for (const item of queuedTests) {
    await item.fn();
    passed += 1;
    console.log(`✔ ${item.name}`);
  }
  console.log(`\n✅ All ${passed} DuChef V4 Offline tests passed!`);
}

runQueuedTests().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});

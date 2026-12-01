import { CATEGORIES } from '@/src/data/categories';
import { CHEFS } from '@/src/data/chefs';
import { DISHES } from '@/src/data/dishes';
import { EXPERIENCES } from '@/src/data/experiences';
import { INITIAL_REVIEWS } from '@/src/data/reviews';
import {
  INITIAL_ADMIN_CLIENTS,
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_DISPUTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYOUTS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PRO_SETTINGS,
  INITIAL_PROPOSALS,
  INITIAL_REPORTS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_USER_PROFILE,
  PRO_PLANS,
} from '@/src/data/seed';
import { generateProAIResponse, matchChefsForRequest } from '@/src/services/aiEngine';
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
  applyCancelBooking,
  applyConfirmDietaryRestrictions,
  applyConfirmSimulatedPayment,
  applyCreateBooking,
  applyMarkPayoutPaid,
  applySimulatedWithdrawal,
  applyUpdateBookingStatus,
  applyUpdateProposalStatus,
  PersistedState,
  verifyLedgerConsistency,
} from '@/src/services/domainStore';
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

function test(name: string, fn: () => void) {
  fn();
  passed += 1;
  console.log(`✔ ${name}`);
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
  };
  const roundTrip = JSON.parse(JSON.stringify(legacyPayload));
  const migrated = migratePersistedState(roundTrip, fallback);
  assert.equal(migrated.bookings[0].status, 'aceito');
  assert.ok(migrated.bookings[0].totalPriceCents > 0);
  assert.ok(migrated.dishes.length >= 60);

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

console.log(`\n✅ All ${passed} DuChef V2.2 certification tests passed!`);

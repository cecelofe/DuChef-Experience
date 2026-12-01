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
} from '@/src/services/bookingRules';
import {
  calculateBookingPrice,
  calculateChefMargin,
  fromCents,
  toCents,
  validateCoupon,
} from '@/src/services/pricing';
import { migratePersistedState } from '@/src/store/DuChefContext';
import { formatBRL, formatCentsBRL } from '@/src/theme/tokens';
import { getRelativeIsoDate, isIsoDateInPast, parseDatePreferenceToIso } from '@/src/utils/dates';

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
  assert.equal(hasScheduleConflict(chef.id, validDate, '19:30', [existing]), false);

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

console.log(`\n✅ All ${passed} DuChef V2.1 tests passed!`);

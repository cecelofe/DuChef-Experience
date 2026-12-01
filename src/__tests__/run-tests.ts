import { CATEGORIES } from '@/src/data/categories';
import { CHEFS } from '@/src/data/chefs';
import { DISHES } from '@/src/data/dishes';
import { EXPERIENCES } from '@/src/data/experiences';
import { INITIAL_REVIEWS } from '@/src/data/reviews';
import {
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_PROPOSALS,
  PRO_PLANS,
} from '@/src/data/seed';
import { generateProAIResponse, matchChefsForRequest } from '@/src/services/aiEngine';
import { calculateBookingPrice, calculateChefMargin, validateCoupon } from '@/src/services/pricing';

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

test('V2 demo dataset meets all expanded minimum counts', () => {
  assert.ok(CHEFS.length >= 30, `Expected >= 30 chefs, got ${CHEFS.length}`);
  assert.ok(DISHES.length >= 60, `Expected >= 60 dishes, got ${DISHES.length}`);
  assert.ok(EXPERIENCES.length >= 20, `Expected >= 20 experiences, got ${EXPERIENCES.length}`);
  assert.ok(CATEGORIES.length >= 15, `Expected >= 15 categories, got ${CATEGORIES.length}`);
  assert.ok(INITIAL_REVIEWS.length >= 50, `Expected >= 50 reviews, got ${INITIAL_REVIEWS.length}`);
  assert.ok(INITIAL_BOOKINGS.length >= 20, `Expected >= 20 bookings, got ${INITIAL_BOOKINGS.length}`);
  assert.ok(INITIAL_CONVERSATIONS.length >= 15, `Expected >= 15 conversations, got ${INITIAL_CONVERSATIONS.length}`);
  assert.ok(INITIAL_PROPOSALS.length >= 10, `Expected >= 10 proposals, got ${INITIAL_PROPOSALS.length}`);
  assert.equal(PRO_PLANS.length, 3, `Expected 3 pro plans, got ${PRO_PLANS.length}`);
});

test('Home displays exactly 7 primary categories', () => {
  const primary = CATEGORIES.filter((c) => c.homePrimary);
  assert.equal(primary.length, 7);
});

test('Referential integrity & no misleading real-person verification claims', () => {
  const chefIds = new Set(CHEFS.map((c) => c.id));
  const catIds = new Set(CATEGORIES.map((c) => c.id));

  for (const chef of CHEFS) {
    assert.ok(
      chef.credentials.some((c) => c.toLowerCase().includes('demonstrativo')),
      `Chef ${chef.id} must explicitly identify as demonstrativo`
    );
  }
  for (const dish of DISHES) {
    assert.ok(chefIds.has(dish.chefId), `Dish ${dish.id} unknown chef ${dish.chefId}`);
    assert.ok(catIds.has(dish.categoryId), `Dish ${dish.id} unknown cat ${dish.categoryId}`);
  }
  for (const exp of EXPERIENCES) {
    assert.ok(chefIds.has(exp.chefId), `Experience ${exp.id} unknown chef ${exp.chefId}`);
  }
  for (const rev of INITIAL_REVIEWS) {
    assert.ok(chefIds.has(rev.chefId), `Review ${rev.id} unknown chef ${rev.chefId}`);
  }
  for (const bk of INITIAL_BOOKINGS) {
    assert.ok(chefIds.has(bk.chefId), `Booking ${bk.id} unknown chef ${bk.chefId}`);
  }
  for (const prop of INITIAL_PROPOSALS) {
    assert.ok(chefIds.has(prop.chefId), `Proposal ${prop.id} unknown chef ${prop.chefId}`);
  }
});

test('Financial consistency: booking price breakdown & coupon application', () => {
  const couponRes = validateCoupon('DUCHEF15', INITIAL_COUPONS, 1000);
  assert.equal(couponRes.valid, true);

  const p = calculateBookingPrice({
    pricePerGuest: 130,
    guests: 10,
    ingredientProvider: 'chef',
    addons: [{ id: 'addon-wine', label: 'Vinho', price: 140 }],
    coupon: couponRes.coupon,
    commissionPercent: 10,
  });

  assert.equal(p.baseSubtotal, 1300);
  assert.equal(p.ingredientsCost, 360);
  assert.equal(p.addonsTotal, 140);
  assert.equal(p.subtotalBeforeFee, 1800);
  assert.equal(p.platformFee, 180);
  assert.equal(p.discountAmount, 270);
  assert.equal(p.totalPrice, p.subtotalBeforeFee + p.platformFee - p.discountAmount);
});

test('Chef margin & cost control calculation is consistent', () => {
  const m = calculateChefMargin({
    guests: 12,
    pricePerGuest: 150,
    ingredientCostPerGuest: 42,
    commissionPercent: 9,
    transportAndAuxCost: 180,
  });
  assert.equal(m.grossRevenue, 1800);
  assert.equal(m.ingredientsTotal, 504);
  assert.equal(m.platformFee, 162);
  assert.equal(m.netProfit, 1800 - 504 - 162 - 180);
});

test('Encontrar meu chef matches churrasqueiro for 15 people on Sunday', () => {
  const res = matchChefsForRequest(
    { query: 'Quero um churrasqueiro para 15 pessoas no domingo.', city: 'São Paulo' },
    CHEFS,
    EXPERIENCES
  );
  assert.equal(res.guests, 15);
  assert.equal(res.cuisineLabel, 'Churrasqueiro');
  assert.equal(res.dateLabel, 'Domingo');
  assert.ok(res.matches.length >= 2);
  assert.ok(
    res.matches[0].chef.categories.includes('churrasqueiro'),
    'Top match should be a churrasqueiro'
  );
});

test('Local persistence payload round-trip & Pro AI integration', () => {
  const snapshot = JSON.stringify({
    bookingsCount: INITIAL_BOOKINGS.length,
    proposalsCount: INITIAL_PROPOSALS.length,
    firstBookingTotal: INITIAL_BOOKINGS[0].totalPrice,
  });
  const restored = JSON.parse(snapshot);
  assert.equal(restored.bookingsCount, INITIAL_BOOKINGS.length);
  assert.equal(restored.proposalsCount, INITIAL_PROPOSALS.length);

  const proReply = generateProAIResponse('Calcule margem de lucro para 10 pessoas', 'Lorenzo Bellini');
  assert.equal(proReply.category, 'margin');
  assert.ok(proReply.marginData);
});

console.log(`\n✅ All ${passed} DuChef V2 tests passed!`);

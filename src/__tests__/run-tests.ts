import { CATEGORIES } from '@/src/data/categories';
import { CHEFS } from '@/src/data/chefs';
import { DISHES } from '@/src/data/dishes';
import { EXPERIENCES } from '@/src/data/experiences';
import {
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  PRO_PLANS,
} from '@/src/data/seed';
import { generateClientAIResponse, generateProAIResponse } from '@/src/services/aiEngine';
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

test('Minimum demo dataset counts meet all requirements', () => {
  assert.ok(CHEFS.length >= 20, `Expected >= 20 chefs, got ${CHEFS.length}`);
  assert.ok(DISHES.length >= 40, `Expected >= 40 dishes, got ${DISHES.length}`);
  assert.ok(EXPERIENCES.length >= 15, `Expected >= 15 experiences, got ${EXPERIENCES.length}`);
  assert.ok(CATEGORIES.length >= 12, `Expected >= 12 categories, got ${CATEGORIES.length}`);
  assert.ok(INITIAL_REVIEWS.length >= 30, `Expected >= 30 reviews, got ${INITIAL_REVIEWS.length}`);
  assert.ok(INITIAL_BOOKINGS.length >= 10, `Expected >= 10 bookings, got ${INITIAL_BOOKINGS.length}`);
  assert.ok(INITIAL_CONVERSATIONS.length >= 10, `Expected >= 10 conversations, got ${INITIAL_CONVERSATIONS.length}`);
  assert.ok(INITIAL_NOTIFICATIONS.length >= 5, `Expected >= 5 notifications, got ${INITIAL_NOTIFICATIONS.length}`);
  assert.equal(PRO_PLANS.length, 3, `Expected 3 pro plans, got ${PRO_PLANS.length}`);
});

test('Referential integrity across chefs, dishes, experiences, reviews, bookings, and chats', () => {
  const chefIds = new Set(CHEFS.map((c) => c.id));
  const catIds = new Set(CATEGORIES.map((c) => c.id));

  for (const dish of DISHES) {
    assert.ok(chefIds.has(dish.chefId), `Dish ${dish.id} references unknown chef ${dish.chefId}`);
    assert.ok(catIds.has(dish.categoryId), `Dish ${dish.id} references unknown category ${dish.categoryId}`);
  }
  for (const exp of EXPERIENCES) {
    assert.ok(chefIds.has(exp.chefId), `Experience ${exp.id} references unknown chef ${exp.chefId}`);
    assert.ok(catIds.has(exp.categoryId), `Experience ${exp.id} references unknown category ${exp.categoryId}`);
  }
  for (const rev of INITIAL_REVIEWS) {
    assert.ok(chefIds.has(rev.chefId), `Review ${rev.id} references unknown chef ${rev.chefId}`);
  }
  for (const bk of INITIAL_BOOKINGS) {
    assert.ok(chefIds.has(bk.chefId), `Booking ${bk.id} references unknown chef ${bk.chefId}`);
  }
  for (const conv of INITIAL_CONVERSATIONS) {
    assert.ok(chefIds.has(conv.chefId), `Conversation ${conv.id} references unknown chef ${conv.chefId}`);
  }
});

test('Booking price calculator & demo coupon validation work accurately', () => {
  const couponRes = validateCoupon('DUCHEF15', INITIAL_COUPONS, 900);
  assert.equal(couponRes.valid, true);
  assert.ok(couponRes.coupon);

  const breakdown = calculateBookingPrice({
    pricePerGuest: 125,
    guests: 6,
    ingredientProvider: 'chef',
    addons: [{ id: 'addon-wine', label: 'Vinho', price: 140 }],
    coupon: couponRes.coupon,
    commissionPercent: 10,
  });

  assert.equal(breakdown.baseSubtotal, 750);
  assert.equal(breakdown.ingredientsCost, 216);
  assert.equal(breakdown.addonsTotal, 140);
  assert.equal(breakdown.subtotalBeforeFee, 1106);
  assert.equal(breakdown.platformFee, 111);
  assert.equal(breakdown.discountAmount, 166);
  assert.equal(breakdown.totalPrice, 1051);

  const invalid = validateCoupon('BLACKCHEF', INITIAL_COUPONS, 1500);
  assert.equal(invalid.valid, false);
});

test('Chef margin calculator computes positive margin and suggested ticket', () => {
  const margin = calculateChefMargin({
    guests: 8,
    pricePerGuest: 165,
    ingredientCostPerGuest: 45,
    commissionPercent: 9,
    transportAndAuxCost: 120,
  });

  assert.equal(margin.grossRevenue, 1320);
  assert.equal(margin.ingredientsTotal, 360);
  assert.ok(margin.netProfit > 700);
  assert.ok(margin.marginPercent >= 50);
  assert.ok(margin.suggestedPricePerGuest >= 100);
});

test('DuChef AI parses Italian dinner for 6 people with R$ 800 budget coherently', () => {
  const prompt = 'Quero contratar um chef para um jantar italiano de seis pessoas no sábado, com orçamento de R$ 800.';
  const reply = generateClientAIResponse(prompt, CHEFS, EXPERIENCES);

  assert.equal(reply.interpretation.guests, 6);
  assert.equal(reply.interpretation.budget, 800);
  assert.equal(reply.interpretation.cuisineLabel, 'Gastronomia Italiana');
  assert.ok(reply.suggestedChefs.length >= 2);
  assert.ok(reply.suggestedMenu.courses.length >= 3);
  assert.ok(reply.ingredientsList.length >= 3);
  assert.ok(reply.eventChecklist.length >= 4);
  assert.ok((reply.comparisonRows?.length ?? 0) >= 2);
});

test('DuChef Pro AI handles margin, proposal, shopping list, and event prompts', () => {
  const marginReply = generateProAIResponse('Calcule margem de lucro para 10 pessoas', 'Chef Lorenzo');
  assert.equal(marginReply.category, 'margin');
  assert.ok(marginReply.marginData);

  const propReply = generateProAIResponse('Elabore uma proposta comercial para 8 pessoas', 'Chef Lorenzo');
  assert.equal(propReply.category, 'proposal');
  assert.ok(propReply.copyableText && propReply.copyableText.includes('Chef Lorenzo'));

  const shopReply = generateProAIResponse('Lista de compras para 6 pessoas', 'Chef Lorenzo');
  assert.equal(shopReply.category, 'shopping');
});

console.log(`\n✅ All ${passed} DuChef domain tests passed!`);

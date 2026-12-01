import { BookingAddon, Coupon, IngredientProvider } from '@/src/types/duchef';

/** Convert a BRL decimal amount into integer centavos safely. */
export function toCents(brl: number): number {
  if (!Number.isFinite(brl)) return 0;
  return Math.round(brl * 100);
}

/** Validate finite non-negative numeric input. */
export function isFiniteNonNegative(value: number): boolean {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

/** Validate finite positive integer guests count. */
export function isValidIntegerGuests(guests: number): boolean {
  return typeof guests === 'number' && Number.isInteger(guests) && guests >= 1;
}

/** Convert integer centavos into BRL decimal value rounded to 2 decimal places. */
export function fromCents(cents: number): number {
  if (!Number.isFinite(cents)) return 0;
  return Math.round(cents) / 100;
}

/** Deterministic travel fee in integer centavos based on distance in km. */
export function calculateTravelFeeCents(distanceKm = 0): number {
  const safeDist = Number.isFinite(distanceKm) ? Math.max(0, distanceKm) : 0;
  if (safeDist <= 2) return 0;
  if (safeDist <= 5) return 2500;
  if (safeDist <= 10) return 4500;
  return 6500;
}

export interface PriceBreakdownInput {
  pricePerGuest: number;
  guests: number;
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  distanceKm?: number;
  travelFeeOverrideCents?: number;
  deliveryFee?: number;
  coupon?: Coupon | null;
  discountFundingRule?: 'platform' | 'split_50_50';
  /** Percentage of chef commission retained from chef gross subtotal (default 10%). */
  commissionPercent?: number;
  /** Client service fee percentage charged at checkout (default 5%). */
  clientServiceFeePercent?: number;
}

export interface PriceBreakdownResult {
  // Exact integer cents
  baseSubtotalCents: number;
  ingredientsCostCents: number;
  travelFeeCents: number;
  deliveryFeeCents: number;
  addonsTotalCents: number;
  subtotalBeforeFeeCents: number;
  platformFeeCents: number;
  platformCommissionCents: number;
  discountAmountCents: number;
  discountPlatformShareCents: number;
  discountChefShareCents: number;
  totalPriceCents: number;
  chefNetPayoutCents: number;
  pricePerGuestFinalCents: number;

  // BRL projections derived exclusively from integer cents
  baseSubtotal: number;
  ingredientsCost: number;
  travelFee: number;
  deliveryFee: number;
  addonsTotal: number;
  subtotalBeforeFee: number;
  platformFee: number;
  platformCommission: number;
  discountAmount: number;
  totalPrice: number;
  chefNetPayout: number;
  pricePerGuestFinal: number;
}

/**
 * Pure integer-cent pricing engine shared identically across Cliente, Chef Pro,
 * Recomendador IA and Painel Administrativo.
 */
export function calculateBookingPrice(input: PriceBreakdownInput): PriceBreakdownResult {
  const guests = Math.max(1, Math.round(Number.isFinite(input.guests) ? input.guests : 1));
  const safePriceCents = Math.max(0, toCents(input.pricePerGuest));
  const baseSubtotalCents = safePriceCents * guests;

  const ingredientRateCents =
    input.ingredientProvider === 'chef' ? 3600 : input.ingredientProvider === 'conjunto' ? 1800 : 0;
  const ingredientsCostCents = ingredientRateCents * guests;

  const travelFeeCents =
    typeof input.travelFeeOverrideCents === 'number' && Number.isFinite(input.travelFeeOverrideCents)
      ? Math.max(0, Math.round(input.travelFeeOverrideCents))
      : calculateTravelFeeCents(input.distanceKm ?? 0);

  const addonsTotalCents = input.addons.reduce(
    (acc, item) => acc + Math.max(0, toCents(item.price)),
    0
  );

  const deliveryFeeCents =
    typeof input.deliveryFee === 'number' && Number.isFinite(input.deliveryFee)
      ? Math.max(0, toCents(input.deliveryFee))
      : 0;

  const subtotalBeforeFeeCents =
    baseSubtotalCents + ingredientsCostCents + travelFeeCents + deliveryFeeCents + addonsTotalCents;

  const serviceFeeRate = Math.min(25, Math.max(0, input.clientServiceFeePercent ?? 5));
  const platformFeeCents = Math.round((subtotalBeforeFeeCents * serviceFeeRate) / 100);

  const commissionRate = Math.min(35, Math.max(0, input.commissionPercent ?? 10));
  const platformCommissionCents = Math.round((subtotalBeforeFeeCents * commissionRate) / 100);

  let discountAmountCents = 0;
  if (
    input.coupon &&
    input.coupon.active &&
    input.coupon.value > 0 &&
    subtotalBeforeFeeCents >= toCents(Math.max(0, input.coupon.minOrder))
  ) {
    if (input.coupon.discountType === 'percent') {
      const pct = Math.min(100, Math.max(0, input.coupon.value));
      discountAmountCents = Math.min(
        subtotalBeforeFeeCents,
        Math.round((subtotalBeforeFeeCents * pct) / 100)
      );
    } else {
      discountAmountCents = Math.min(subtotalBeforeFeeCents, Math.max(0, toCents(input.coupon.value)));
    }
  }

  const discountChefShareCents =
    input.discountFundingRule === 'split_50_50' ? Math.floor(discountAmountCents / 2) : 0;
  const discountPlatformShareCents = discountAmountCents - discountChefShareCents;
  const chefNetPayoutCents = Math.max(
    0,
    subtotalBeforeFeeCents - platformCommissionCents - discountChefShareCents
  );

  const totalPriceCents = Math.max(
    0,
    subtotalBeforeFeeCents + platformFeeCents - discountAmountCents
  );
  const pricePerGuestFinalCents = Math.round(totalPriceCents / guests);

  return {
    baseSubtotalCents,
    ingredientsCostCents,
    travelFeeCents,
    deliveryFeeCents,
    addonsTotalCents,
    subtotalBeforeFeeCents,
    platformFeeCents,
    platformCommissionCents,
    discountAmountCents,
    discountPlatformShareCents,
    discountChefShareCents,
    totalPriceCents,
    chefNetPayoutCents,
    pricePerGuestFinalCents,

    baseSubtotal: fromCents(baseSubtotalCents),
    ingredientsCost: fromCents(ingredientsCostCents),
    travelFee: fromCents(travelFeeCents),
    deliveryFee: fromCents(deliveryFeeCents),
    addonsTotal: fromCents(addonsTotalCents),
    subtotalBeforeFee: fromCents(subtotalBeforeFeeCents),
    platformFee: fromCents(platformFeeCents),
    platformCommission: fromCents(platformCommissionCents),
    discountAmount: fromCents(discountAmountCents),
    totalPrice: fromCents(totalPriceCents),
    chefNetPayout: fromCents(chefNetPayoutCents),
    pricePerGuestFinal: fromCents(pricePerGuestFinalCents),
  };
}

/**
 * Reconcile a negotiated proposal total strictly in integer cents without silently altering
 * the agreed final price (`totalPriceCents === negotiatedTotalCents`).
 */
export function buildNegotiatedProposalPricing(input: {
  negotiatedTotalCents: number;
  guests: number;
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  distanceKm?: number;
  commissionPercent?: number;
  clientServiceFeePercent?: number;
}): PriceBreakdownResult {
  const guests = Math.max(1, Math.round(Number.isFinite(input.guests) ? input.guests : 1));
  const totalPriceCents = Math.max(0, Math.round(input.negotiatedTotalCents));
  const serviceFeeRate = Math.min(25, Math.max(0, input.clientServiceFeePercent ?? 5));
  const subtotalBeforeFeeCents = Math.round((totalPriceCents * 100) / (100 + serviceFeeRate));
  const platformFeeCents = Math.max(0, totalPriceCents - subtotalBeforeFeeCents);

  const desiredIngredientsCents =
    (input.ingredientProvider === 'chef' ? 3600 : input.ingredientProvider === 'conjunto' ? 1800 : 0) *
    guests;
  const desiredTravelCents = calculateTravelFeeCents(input.distanceKm ?? 0);
  const desiredAddonsCents = input.addons.reduce(
    (acc, item) => acc + Math.max(0, toCents(item.price)),
    0
  );

  let remaining = subtotalBeforeFeeCents;
  const addonsTotalCents = Math.min(remaining, desiredAddonsCents);
  remaining -= addonsTotalCents;
  const travelFeeCents = Math.min(remaining, desiredTravelCents);
  remaining -= travelFeeCents;
  const ingredientsCostCents = Math.min(remaining, desiredIngredientsCents);
  remaining -= ingredientsCostCents;
  const baseSubtotalCents = remaining;

  const commissionRate = Math.min(35, Math.max(0, input.commissionPercent ?? 10));
  const platformCommissionCents = Math.round((subtotalBeforeFeeCents * commissionRate) / 100);
  const chefNetPayoutCents = Math.max(0, subtotalBeforeFeeCents - platformCommissionCents);
  const pricePerGuestFinalCents = Math.round(totalPriceCents / guests);

  return {
    baseSubtotalCents,
    ingredientsCostCents,
    travelFeeCents,
    deliveryFeeCents: 0,
    addonsTotalCents,
    subtotalBeforeFeeCents,
    platformFeeCents,
    platformCommissionCents,
    discountAmountCents: 0,
    discountPlatformShareCents: 0,
    discountChefShareCents: 0,
    totalPriceCents,
    chefNetPayoutCents,
    pricePerGuestFinalCents,

    baseSubtotal: fromCents(baseSubtotalCents),
    ingredientsCost: fromCents(ingredientsCostCents),
    travelFee: fromCents(travelFeeCents),
    deliveryFee: 0,
    addonsTotal: fromCents(addonsTotalCents),
    subtotalBeforeFee: fromCents(subtotalBeforeFeeCents),
    platformFee: fromCents(platformFeeCents),
    platformCommission: fromCents(platformCommissionCents),
    discountAmount: 0,
    totalPrice: fromCents(totalPriceCents),
    chefNetPayout: fromCents(chefNetPayoutCents),
    pricePerGuestFinal: fromCents(pricePerGuestFinalCents),
  };
}

/** Validate a coupon against subtotal in BRL using centavo comparison. */
export function validateCoupon(
  codeRaw: string,
  coupons: Coupon[],
  orderSubtotalBRL: number
): { valid: boolean; coupon?: Coupon; message: string } {
  const code = codeRaw.trim().toUpperCase();
  if (!code) {
    return { valid: false, message: 'Digite um código de cupom demonstrativo.' };
  }
  const found = coupons.find((c) => c.code.toUpperCase() === code);
  if (!found) {
    return {
      valid: false,
      message: `Cupom "${code}" não encontrado. Tente DUCHEF15, BEMVINDO ou VIP100.`,
    };
  }
  if (!found.active) {
    return { valid: false, message: `O cupom "${found.code}" está expirado ou inativo.` };
  }
  if (!Number.isFinite(found.value) || found.value <= 0) {
    return { valid: false, message: `O cupom "${found.code}" possui valor inválido.` };
  }
  const subtotalCents = Math.max(0, toCents(orderSubtotalBRL));
  const minOrderCents = Math.max(0, toCents(found.minOrder));
  if (subtotalCents < minOrderCents) {
    return {
      valid: false,
      message: `Pedido mínimo de R$ ${found.minOrder} para usar ${found.code}.`,
    };
  }
  return {
    valid: true,
    coupon: found,
    message:
      found.discountType === 'percent'
        ? `Cupom ${found.code} aplicado: ${found.value}% OFF!`
        : `Cupom ${found.code} aplicado: R$ ${found.value} de desconto!`,
  };
}

export interface MarginCalculation {
  grossRevenueCents: number;
  ingredientsTotalCents: number;
  platformFeeCents: number;
  operationalCostsCents: number;
  netProfitCents: number;
  grossRevenue: number;
  ingredientsTotal: number;
  platformFee: number;
  operationalCosts: number;
  netProfit: number;
  marginPercent: number;
  suggestedPricePerGuest: number;
}

/** Calculate chef margin in exact integer centavos. */
export function calculateChefMargin(params: {
  guests: number;
  pricePerGuest: number;
  ingredientCostPerGuest: number;
  commissionPercent: number;
  transportAndAuxCost: number;
}): MarginCalculation {
  const guests = Math.max(1, Math.round(params.guests));
  const grossRevenueCents = guests * Math.max(0, toCents(params.pricePerGuest));
  const ingredientsTotalCents = guests * Math.max(0, toCents(params.ingredientCostPerGuest));
  const commissionRate = Math.min(35, Math.max(0, params.commissionPercent));
  const platformFeeCents = Math.round((grossRevenueCents * commissionRate) / 100);
  const operationalCostsCents = Math.max(0, toCents(params.transportAndAuxCost));
  const netProfitCents =
    grossRevenueCents - ingredientsTotalCents - platformFeeCents - operationalCostsCents;
  const marginPercent =
    grossRevenueCents > 0 ? Math.round((netProfitCents / grossRevenueCents) * 100) : 0;
  const targetNetCents = ingredientsTotalCents + operationalCostsCents;
  const suggestedBRL = fromCents((targetNetCents * 2.15) / guests);
  const suggestedPricePerGuest = Math.max(50, Math.ceil(suggestedBRL / 5) * 5);

  return {
    grossRevenueCents,
    ingredientsTotalCents,
    platformFeeCents,
    operationalCostsCents,
    netProfitCents,
    grossRevenue: fromCents(grossRevenueCents),
    ingredientsTotal: fromCents(ingredientsTotalCents),
    platformFee: fromCents(platformFeeCents),
    operationalCosts: fromCents(operationalCostsCents),
    netProfit: fromCents(netProfitCents),
    marginPercent,
    suggestedPricePerGuest,
  };
}

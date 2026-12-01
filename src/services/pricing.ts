import { BookingAddon, Coupon, IngredientProvider } from '@/src/types/duchef';

export interface PriceBreakdownInput {
  pricePerGuest: number;
  guests: number;
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  coupon?: Coupon | null;
  commissionPercent?: number;
}

export interface PriceBreakdownResult {
  baseSubtotal: number;
  ingredientsCost: number;
  addonsTotal: number;
  subtotalBeforeFee: number;
  platformFee: number;
  discountAmount: number;
  totalPrice: number;
  pricePerGuestFinal: number;
}

export function calculateBookingPrice(input: PriceBreakdownInput): PriceBreakdownResult {
  const guests = Math.max(1, Math.round(input.guests));
  const baseSubtotal = Math.round(input.pricePerGuest * guests);

  const ingredientRatePerGuest =
    input.ingredientProvider === 'chef' ? 36 : input.ingredientProvider === 'conjunto' ? 18 : 0;
  const ingredientsCost = ingredientRatePerGuest * guests;

  const addonsTotal = input.addons.reduce((acc, item) => acc + item.price, 0);
  const subtotalBeforeFee = baseSubtotal + ingredientsCost + addonsTotal;

  const feeRate = (input.commissionPercent ?? 8) / 100;
  const platformFee = Math.round(subtotalBeforeFee * feeRate);

  let discountAmount = 0;
  if (input.coupon && input.coupon.active && subtotalBeforeFee >= input.coupon.minOrder) {
    if (input.coupon.discountType === 'percent') {
      discountAmount = Math.round((subtotalBeforeFee * input.coupon.value) / 100);
    } else {
      discountAmount = Math.min(subtotalBeforeFee, input.coupon.value);
    }
  }

  const totalPrice = Math.max(0, subtotalBeforeFee + platformFee - discountAmount);
  const pricePerGuestFinal = Math.round(totalPrice / guests);

  return {
    baseSubtotal,
    ingredientsCost,
    addonsTotal,
    subtotalBeforeFee,
    platformFee,
    discountAmount,
    totalPrice,
    pricePerGuestFinal,
  };
}

export function validateCoupon(
  codeRaw: string,
  coupons: Coupon[],
  orderSubtotal: number
): { valid: boolean; coupon?: Coupon; message: string } {
  const code = codeRaw.trim().toUpperCase();
  if (!code) {
    return { valid: false, message: 'Digite um código de cupom demonstrativo.' };
  }
  const found = coupons.find((c) => c.code.toUpperCase() === code);
  if (!found) {
    return { valid: false, message: `Cupom "${code}" não encontrado. Tente DUCHEF15, BEMVINDO ou VIP100.` };
  }
  if (!found.active) {
    return { valid: false, message: `O cupom "${found.code}" está expirado ou inativo.` };
  }
  if (orderSubtotal < found.minOrder) {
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
  grossRevenue: number;
  ingredientsTotal: number;
  platformFee: number;
  operationalCosts: number;
  netProfit: number;
  marginPercent: number;
  suggestedPricePerGuest: number;
}

export function calculateChefMargin(params: {
  guests: number;
  pricePerGuest: number;
  ingredientCostPerGuest: number;
  commissionPercent: number;
  transportAndAuxCost: number;
}): MarginCalculation {
  const guests = Math.max(1, params.guests);
  const grossRevenue = guests * params.pricePerGuest;
  const ingredientsTotal = guests * params.ingredientCostPerGuest;
  const platformFee = Math.round((grossRevenue * params.commissionPercent) / 100);
  const operationalCosts = params.transportAndAuxCost;
  const netProfit = grossRevenue - ingredientsTotal - platformFee - operationalCosts;
  const marginPercent = grossRevenue > 0 ? Math.round((netProfit / grossRevenue) * 100) : 0;
  const targetNet = ingredientsTotal + operationalCosts;
  const suggestedPricePerGuest = Math.ceil((targetNet * 2.15) / guests / 5) * 5;

  return {
    grossRevenue,
    ingredientsTotal,
    platformFee,
    operationalCosts,
    netProfit,
    marginPercent,
    suggestedPricePerGuest,
  };
}

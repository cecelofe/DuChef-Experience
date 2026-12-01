import { calculateBookingPrice, PriceBreakdownResult, validateCoupon } from '@/src/services/pricing';
import {
  Booking,
  BookingAddon,
  BookingStatus,
  Chef,
  Coupon,
  IngredientProvider,
  PaymentMethod,
} from '@/src/types/duchef';
import { isIsoDateInPast } from '@/src/utils/dates';

let idSequence = 0;

/** Generate collision-free monotonic IDs even inside rapid batch creation or tests. */
export function generateUniqueId(prefix: string): string {
  idSequence += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${idSequence}-${rand}`;
}

/** Generate unique human-readable booking code (e.g., DC-2026-901) without colliding. */
export function generateUniqueBookingCode(existingCodes: string[], baseDate: Date = new Date()): string {
  const year = baseDate.getFullYear();
  const used = new Set(existingCodes);
  let num = 900;
  while (used.has(`DC-${year}-${num}`)) {
    num += 1;
  }
  return `DC-${year}-${num}`;
}

/** Generate unique proposal code (e.g., ORC-2026-401) without colliding. */
export function generateUniqueProposalCode(existingCodes: string[], baseDate: Date = new Date()): string {
  const year = baseDate.getFullYear();
  const used = new Set(existingCodes);
  let num = 400;
  while (used.has(`ORC-${year}-${num}`)) {
    num += 1;
  }
  return `ORC-${year}-${num}`;
}

export const BOOKING_STATUS_META: Record<
  BookingStatus,
  { label: string; shortDesc: string; tone: 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral' }
> = {
  solicitado: {
    label: 'Solicitação enviada',
    shortDesc: 'Aguardando aprovação do profissional',
    tone: 'warning',
  },
  proposta_recebida: {
    label: 'Proposta recebida',
    shortDesc: 'Chef enviou proposta para sua análise',
    tone: 'info',
  },
  aceito: {
    label: 'Aceita pelo chef',
    shortDesc: 'Data aprovada — realize o pagamento simulado',
    tone: 'primary',
  },
  pago_simulado: {
    label: 'Pagamento simulado',
    shortDesc: 'Reserva garantida na demonstração',
    tone: 'success',
  },
  preparo: {
    label: 'Em preparo',
    shortDesc: 'Seleção e preparo de ingredientes frescos',
    tone: 'info',
  },
  a_caminho: {
    label: 'Chef a caminho',
    shortDesc: 'Deslocamento até o endereço informado',
    tone: 'primary',
  },
  em_andamento: {
    label: 'Em atendimento',
    shortDesc: 'Serviço acontecendo na sua cozinha',
    tone: 'primary',
  },
  concluido: {
    label: 'Concluído',
    shortDesc: 'Evento finalizado e pronto para avaliação',
    tone: 'success',
  },
  cancelado: {
    label: 'Cancelado',
    shortDesc: 'Reserva encerrada sem execução',
    tone: 'danger',
  },
};

export const VALID_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  solicitado: ['proposta_recebida', 'aceito', 'cancelado'],
  proposta_recebida: ['aceito', 'cancelado'],
  aceito: ['pago_simulado', 'preparo', 'cancelado'],
  pago_simulado: ['preparo', 'cancelado'],
  preparo: ['a_caminho', 'cancelado'],
  a_caminho: ['em_andamento', 'cancelado'],
  em_andamento: ['concluido'],
  concluido: [],
  cancelado: [],
};

export function canTransitionBookingStatus(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return false;
  return VALID_BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Check whether a chef already has a non-cancelled booking at the same date and time. */
export function hasScheduleConflict(
  chefId: string,
  dateIso: string,
  timeSlot: string,
  bookings: Booking[],
  ignoreBookingId?: string
): boolean {
  return bookings.some(
    (bk) =>
      bk.id !== ignoreBookingId &&
      bk.chefId === chefId &&
      bk.date === dateIso &&
      bk.time === timeSlot &&
      bk.status !== 'cancelado'
  );
}

/** Check whether the same client already submitted an equivalent active booking (duplicate guard). */
export function isDuplicateClientBooking(
  clientName: string,
  chefId: string,
  dateIso: string,
  timeSlot: string,
  bookings: Booking[]
): boolean {
  const normalizedClient = clientName.trim().toLowerCase();
  return bookings.some(
    (bk) =>
      bk.clientName.trim().toLowerCase() === normalizedClient &&
      bk.chefId === chefId &&
      bk.date === dateIso &&
      bk.time === timeSlot &&
      bk.status !== 'cancelado'
  );
}

export interface BookingDraftInput {
  chefId: string;
  clientName: string;
  serviceType: string;
  menuId: string;
  selectedDishIds: string[];
  date: string;
  time: string;
  guests: number;
  address: string;
  dietaryNotes: string;
  allergies: string[];
  ingredientProvider: IngredientProvider;
  addons: BookingAddon[];
  couponCode?: string;
  paymentMethod: PaymentMethod;
}

export type BookingValidationResult =
  | {
      ok: true;
      chef: Chef;
      menuTitle: string;
      pricing: PriceBreakdownResult;
      appliedCoupon?: Coupon;
      dietaryConfirmationRequired: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/** Full pre-submission booking validation (availability, duplicates, capacity, coupon re-check, cents math). */
export function validateBookingCreation(
  input: BookingDraftInput,
  ctx: {
    chefs: Chef[];
    bookings: Booking[];
    coupons: Coupon[];
    commissionPercent: number;
    clientServiceFeePercent: number;
    baseDate?: Date;
  }
): BookingValidationResult {
  const chef = ctx.chefs.find((c) => c.id === input.chefId);
  if (!chef) {
    return { ok: false, error: 'Profissional selecionado não está disponível na base.' };
  }
  if (chef.approvalStatus !== 'approved') {
    return { ok: false, error: `${chef.name} ainda não está ativo para novas reservas.` };
  }
  if (!chef.menus || chef.menus.length === 0) {
    return { ok: false, error: `${chef.name} não possui cardápios cadastrados no momento.` };
  }
  const menu = chef.menus.find((m) => m.id === input.menuId);
  if (!menu) {
    return { ok: false, error: 'O cardápio selecionado não foi encontrado para este chef.' };
  }

  if (!input.clientName.trim()) {
    return { ok: false, error: 'Informe o nome do responsável pela reserva.' };
  }
  if (!input.address || input.address.trim().length < 6) {
    return { ok: false, error: 'Informe o endereço completo para o atendimento.' };
  }
  if (!Number.isFinite(input.guests) || input.guests < menu.minGuests) {
    return {
      ok: false,
      error: `Este cardápio requer no mínimo ${menu.minGuests} convidados.`,
    };
  }
  if (input.guests > chef.maxGuests) {
    return {
      ok: false,
      error: `${chef.name} atende até ${chef.maxGuests} convidados neste formato.`,
    };
  }
  if (!input.date || isIsoDateInPast(input.date, ctx.baseDate)) {
    return { ok: false, error: 'Escolha uma data futura válida para o atendimento.' };
  }
  if (!chef.availableDates.includes(input.date)) {
    return {
      ok: false,
      error: `${chef.name} não possui agenda livre na data selecionada.`,
    };
  }
  if (!input.time || !/^\d{2}:\d{2}$/.test(input.time)) {
    return { ok: false, error: 'Selecione um horário válido para o atendimento.' };
  }
  if (isDuplicateClientBooking(input.clientName, chef.id, input.date, input.time, ctx.bookings)) {
    return {
      ok: false,
      error: `Você já possui uma reserva ativa com ${chef.name} nesta data e horário.`,
    };
  }
  if (hasScheduleConflict(chef.id, input.date, input.time, ctx.bookings)) {
    return {
      ok: false,
      error: `${chef.name} já possui outro evento agendado para este mesmo dia e horário.`,
    };
  }
  if (menu.pricePerGuest < 0 || chef.distanceKm < 0 || input.addons.some((a) => a.price < 0)) {
    return { ok: false, error: 'Foram detectados valores monetários inválidos no pedido.' };
  }

  // Compute baseline without coupon first, then re-validate coupon against exact subtotal
  const basePricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests: input.guests,
    ingredientProvider: input.ingredientProvider,
    addons: input.addons,
    distanceKm: chef.distanceKm,
    commissionPercent: ctx.commissionPercent,
    clientServiceFeePercent: ctx.clientServiceFeePercent,
  });

  let appliedCoupon: Coupon | undefined;
  if (input.couponCode && input.couponCode.trim()) {
    const couponCheck = validateCoupon(input.couponCode, ctx.coupons, basePricing.subtotalBeforeFee);
    if (!couponCheck.valid || !couponCheck.coupon) {
      return { ok: false, error: couponCheck.message };
    }
    appliedCoupon = couponCheck.coupon;
  }

  const finalPricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests: input.guests,
    ingredientProvider: input.ingredientProvider,
    addons: input.addons,
    distanceKm: chef.distanceKm,
    coupon: appliedCoupon ?? null,
    commissionPercent: ctx.commissionPercent,
    clientServiceFeePercent: ctx.clientServiceFeePercent,
  });

  if (finalPricing.totalPriceCents <= 0) {
    return { ok: false, error: 'O valor final da reserva deve ser maior que zero.' };
  }

  const unverifiedAllergies = input.allergies.filter(
    (tag) => !chef.verifiedDietaryTags.includes(tag) && !menu.dietaryTags.includes(tag)
  );

  return {
    ok: true,
    chef,
    menuTitle: menu.title,
    pricing: finalPricing,
    appliedCoupon,
    dietaryConfirmationRequired: unverifiedAllergies.length > 0,
  };
}

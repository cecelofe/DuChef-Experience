import {
  buildNegotiatedProposalPricing,
  calculateBookingPrice,
  isFiniteNonNegative,
  isValidIntegerGuests,
  PriceBreakdownResult,
  toCents,
  validateCoupon,
} from '@/src/services/pricing';
import { inferModalityFromServiceText, getModalityRule } from '@/src/services/modalities';
import {
  Booking,
  BookingAddon,
  BookingFlowKind,
  BookingStatus,
  Chef,
  Coupon,
  FulfillmentMode,
  IngredientProvider,
  PaymentMethod,
  QuoteProposal,
  ServiceModalityId,
} from '@/src/types/duchef';
import {
  computeServiceScheduleWindow,
  isIsoDateInPast,
  isValidTimeHHMM,
  scheduleWindowsOverlap,
  ServiceScheduleWindow,
} from '@/src/utils/dates';

let idSequence = 0;

/** Generate collision-free monotonic IDs even inside rapid batch creation or tests. */
export function generateUniqueId(prefix: string): string {
  idSequence += 1;
  const rand = Math.random().toString(36).slice(2, 7);
  return `${prefix}-${Date.now()}-${idSequence}-${rand}`;
}

/** Generate unique human-readable booking code without colliding. */
export function generateUniqueBookingCode(existingCodes: string[], baseDate: Date = new Date()): string {
  const year = baseDate.getFullYear();
  const used = new Set(existingCodes);
  let num = 900;
  while (used.has(`DC-${year}-${num}`)) {
    num += 1;
  }
  return `DC-${year}-${num}`;
}

/** Generate unique proposal code without colliding. */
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
  embalando: {
    label: 'Embalando pedido',
    shortDesc: 'Higienização, porcionamento e embalagem térmica',
    tone: 'info',
  },
  saiu_entrega: {
    label: 'Saiu para entrega',
    shortDesc: 'Pedido em rota com rastreamento DuChef Live',
    tone: 'primary',
  },
  entregue: {
    label: 'Entregue',
    shortDesc: 'Recebido com código de confirmação validado',
    tone: 'success',
  },
  a_caminho: {
    label: 'Chef a caminho',
    shortDesc: 'Deslocamento até o endereço informado',
    tone: 'primary',
  },
  chegou: {
    label: 'Chef chegou',
    shortDesc: 'Check-in validado no local de atendimento',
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
  aceito: ['pago_simulado', 'cancelado'],
  pago_simulado: ['preparo', 'cancelado'],
  preparo: ['a_caminho', 'embalando', 'cancelado'],
  embalando: ['saiu_entrega', 'cancelado'],
  saiu_entrega: ['entregue', 'cancelado'],
  entregue: ['concluido'],
  a_caminho: ['chegou', 'em_andamento', 'cancelado'],
  chegou: ['em_andamento', 'cancelado'],
  em_andamento: ['concluido'],
  concluido: [],
  cancelado: [],
};

export function canTransitionBookingStatus(from: BookingStatus, to: BookingStatus): boolean {
  if (from === to) return false;
  return VALID_BOOKING_TRANSITIONS[from]?.includes(to) ?? false;
}

/** Validate full state transition including mandatory simulated payment gate before preparation. */
export function validateStatusTransition(
  booking: Pick<Booking, 'status' | 'paymentStatus' | 'flowKind'>,
  nextStatus: BookingStatus
): { ok: true } | { ok: false; error: string } {
  if (!canTransitionBookingStatus(booking.status, nextStatus)) {
    return {
      ok: false,
      error: `Transição inválida de "${BOOKING_STATUS_META[booking.status].label}" para "${BOOKING_STATUS_META[nextStatus].label}".`,
    };
  }
  const executionStatuses: BookingStatus[] = [
    'preparo',
    'embalando',
    'saiu_entrega',
    'entregue',
    'a_caminho',
    'chegou',
    'em_andamento',
    'concluido',
  ];
  if (executionStatuses.includes(nextStatus) && booking.paymentStatus !== 'simulado_pago') {
    return {
      ok: false,
      error: 'Não é possível iniciar o preparo antes da confirmação do pagamento simulado.',
    };
  }
  if (booking.flowKind === 'entrega' && (nextStatus === 'a_caminho' || nextStatus === 'chegou')) {
    return {
      ok: false,
      error: 'Use as etapas de entrega (embalando -> saiu para entrega -> entregue).',
    };
  }
  if (booking.flowKind === 'presencial' && (nextStatus === 'embalando' || nextStatus === 'saiu_entrega' || nextStatus === 'entregue')) {
    return {
      ok: false,
      error: 'Use as etapas presenciais (preparo -> a caminho -> chegou -> em atendimento).',
    };
  }
  return { ok: true };
}

/**
 * Check whether a chef has any non-cancelled booking whose full service window
 * (prep + travel + duration + return travel) overlaps the requested date & startTime.
 */
export function hasScheduleConflict(
  chefId: string,
  dateIso: string,
  startTime: string,
  bookings: Booking[],
  opts?: {
    durationHours?: number;
    distanceKm?: number;
    ignoreBookingId?: string;
  }
): boolean {
  if (!isValidTimeHHMM(startTime)) return true;
  const candidate = computeServiceScheduleWindow({
    startTime,
    durationHours: opts?.durationHours ?? 4,
    distanceKm: opts?.distanceKm ?? 0,
  });

  return bookings.some((bk) => {
    if (bk.id === opts?.ignoreBookingId || bk.chefId !== chefId || bk.date !== dateIso) {
      return false;
    }
    if (bk.status === 'cancelado') return false;
    const existing = computeServiceScheduleWindow({
      startTime: bk.time,
      durationHours: bk.durationHours ?? 4,
      distanceKm: opts?.distanceKm ?? 0,
      prepMinutes: bk.prepMinutes ?? 60,
    });
    return scheduleWindowsOverlap(candidate, existing);
  });
}

/** Check whether the same client already submitted an overlapping active booking (duplicate guard). */
export function isDuplicateClientBooking(
  clientName: string,
  chefId: string,
  dateIso: string,
  startTime: string,
  bookings: Booking[],
  durationHours = 4,
  distanceKm = 0
): boolean {
  const normalizedClient = clientName.trim().toLowerCase();
  if (!isValidTimeHHMM(startTime)) return false;
  const candidate = computeServiceScheduleWindow({ startTime, durationHours, distanceKm });
  return bookings.some((bk) => {
    if (
      bk.clientName.trim().toLowerCase() !== normalizedClient ||
      bk.chefId !== chefId ||
      bk.date !== dateIso ||
      bk.status === 'cancelado'
    ) {
      return false;
    }
    const existing = computeServiceScheduleWindow({
      startTime: bk.time,
      durationHours: bk.durationHours ?? 4,
      distanceKm,
      prepMinutes: bk.prepMinutes ?? 60,
    });
    return scheduleWindowsOverlap(candidate, existing);
  });
}

export interface BookingDraftInput {
  chefId: string;
  clientName: string;
  serviceType: string;
  modalityId?: ServiceModalityId;
  flowKind?: BookingFlowKind;
  fulfillmentMode?: FulfillmentMode;
  recipientName?: string;
  deliveryInstructions?: string;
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
  recurrencePlanId?: string;
}

export type BookingValidationResult =
  | {
      ok: true;
      chef: Chef;
      menuTitle: string;
      modalityId: ServiceModalityId;
      flowKind: BookingFlowKind;
      fulfillmentMode: FulfillmentMode;
      pricing: PriceBreakdownResult;
      scheduleWindow: ServiceScheduleWindow;
      appliedCoupon?: Coupon;
      dietaryConfirmationRequired: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/** Compute whether a set of allergies requires explicit confirmation from the chef/menu. */
export function requiresDietaryConfirmation(
  allergies: string[],
  chef: Pick<Chef, 'verifiedDietaryTags'>,
  menuDietaryTags: string[] = []
): boolean {
  if (!allergies || allergies.length === 0) return false;
  return allergies.some(
    (tag) => !chef.verifiedDietaryTags.includes(tag) && !menuDietaryTags.includes(tag)
  );
}

/** Full pre-submission booking validation (clock time, integer guests, overlaps, capacity, coupon re-check, cents math). */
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
  if (!isValidIntegerGuests(input.guests)) {
    return { ok: false, error: 'O número de convidados deve ser um número inteiro positivo.' };
  }
  if (input.guests < menu.minGuests) {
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
  if (!isValidTimeHHMM(input.time)) {
    return { ok: false, error: 'Informe um horário real válido no formato HH:MM (00:00 a 23:59).' };
  }
  if (
    !isFiniteNonNegative(menu.pricePerGuest) ||
    !isFiniteNonNegative(chef.distanceKm) ||
    input.addons.some((a) => !isFiniteNonNegative(a.price))
  ) {
    return { ok: false, error: 'Foram detectados valores monetários inválidos no pedido.' };
  }
  if (
    isDuplicateClientBooking(
      input.clientName,
      chef.id,
      input.date,
      input.time,
      ctx.bookings,
      menu.durationHours,
      chef.distanceKm
    )
  ) {
    return {
      ok: false,
      error: `Você já possui uma reserva ativa com ${chef.name} em conflito com este horário.`,
    };
  }
  if (
    hasScheduleConflict(chef.id, input.date, input.time, ctx.bookings, {
      durationHours: menu.durationHours,
      distanceKm: chef.distanceKm,
    })
  ) {
    return {
      ok: false,
      error: `${chef.name} já possui outro evento sobreposto (considerando preparo e deslocamento).`,
    };
  }

  const modalityId =
    input.modalityId ?? inferModalityFromServiceText(input.serviceType, chef.categories);
  const modRule = getModalityRule(modalityId);
  const flowKind: BookingFlowKind = input.flowKind ?? modRule.flowKind;
  const fulfillmentMode: FulfillmentMode = input.fulfillmentMode ?? 'entrega_chef';

  const scheduleWindow = computeServiceScheduleWindow({
    startTime: input.time,
    durationHours: menu.durationHours,
    distanceKm: fulfillmentMode === 'retirada' ? 0 : chef.distanceKm,
    prepMinutes: modRule.prepMinutes,
  });

  const deliveryFee =
    flowKind === 'entrega' && fulfillmentMode !== 'retirada'
      ? fulfillmentMode === 'entrega_parceiro_demo'
        ? modRule.baseDeliveryFee + 10
        : modRule.baseDeliveryFee
      : 0;

  const basePricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests: input.guests,
    ingredientProvider: input.ingredientProvider,
    addons: input.addons,
    distanceKm: chef.distanceKm,
    travelFeeOverrideCents: flowKind === 'entrega' ? 0 : undefined,
    deliveryFee,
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
    travelFeeOverrideCents: flowKind === 'entrega' ? 0 : undefined,
    deliveryFee,
    coupon: appliedCoupon ?? null,
    commissionPercent: ctx.commissionPercent,
    clientServiceFeePercent: ctx.clientServiceFeePercent,
  });

  if (finalPricing.totalPriceCents <= 0) {
    return { ok: false, error: 'O valor final da reserva deve ser maior que zero.' };
  }

  const dietaryConfirmationRequired = requiresDietaryConfirmation(
    input.allergies,
    chef,
    menu.dietaryTags
  );

  return {
    ok: true,
    chef,
    menuTitle: menu.title,
    modalityId,
    flowKind,
    fulfillmentMode,
    pricing: finalPricing,
    scheduleWindow,
    appliedCoupon,
    dietaryConfirmationRequired,
  };
}

export type ProposalAcceptanceValidation =
  | {
      ok: true;
      chef: Chef;
      menuId: string;
      menuTitle: string;
      pricing: PriceBreakdownResult;
      scheduleWindow: ServiceScheduleWindow;
      dietaryConfirmationRequired: boolean;
    }
  | {
      ok: false;
      error: string;
    };

/**
 * Re-validate every booking precondition when converting a commercial proposal into an accepted booking,
 * preserving negotiated total, menu, guests, ingredient policy, addons and dietary restrictions.
 */
export function validateProposalAcceptance(
  proposal: QuoteProposal,
  ctx: {
    chefs: Chef[];
    bookings: Booking[];
    commissionPercent: number;
    clientServiceFeePercent: number;
    baseDate?: Date;
  }
): ProposalAcceptanceValidation {
  if (proposal.status === 'aceita') {
    return { ok: false, error: 'Esta proposta já foi aceita anteriormente.' };
  }
  if (proposal.status !== 'enviada') {
    return {
      ok: false,
      error: 'Aguarde o chef enviar a proposta antes de aceitá-la.',
    };
  }

  const chef = ctx.chefs.find((c) => c.id === proposal.chefId);
  if (!chef) {
    return { ok: false, error: 'O profissional desta proposta não está mais disponível.' };
  }
  if (chef.approvalStatus !== 'approved') {
    return { ok: false, error: `${chef.name} não está ativo para novos atendimentos.` };
  }
  if (!chef.menus || chef.menus.length === 0) {
    return { ok: false, error: `${chef.name} não possui cardápios disponíveis no momento.` };
  }

  const menu = proposal.menuId
    ? chef.menus.find((m) => m.id === proposal.menuId) ?? chef.menus[0]
    : chef.menus[0];

  if (!proposal.clientName.trim()) {
    return { ok: false, error: 'Nome do cliente ausente na proposta.' };
  }
  if (!proposal.address || proposal.address.trim().length < 6) {
    return { ok: false, error: 'Endereço completo obrigatório para aceitar a proposta.' };
  }
  if (!isValidIntegerGuests(proposal.guests)) {
    return { ok: false, error: 'Número de convidados inválido na proposta.' };
  }
  if (proposal.guests < menu.minGuests) {
    return { ok: false, error: `Mínimo de ${menu.minGuests} convidados para este cardápio.` };
  }
  if (proposal.guests > chef.maxGuests) {
    return { ok: false, error: `${chef.name} atende no máximo ${chef.maxGuests} convidados.` };
  }
  if (!proposal.date || isIsoDateInPast(proposal.date, ctx.baseDate)) {
    return { ok: false, error: 'A data desta proposta já expirou.' };
  }
  if (!chef.availableDates.includes(proposal.date)) {
    return { ok: false, error: `${chef.name} não está mais disponível na data ${proposal.date}.` };
  }
  if (!isValidTimeHHMM(proposal.time)) {
    return { ok: false, error: 'Horário inválido na proposta.' };
  }

  const negotiatedCents =
    typeof proposal.estimatedTotalCents === 'number' && Number.isFinite(proposal.estimatedTotalCents)
      ? Math.round(proposal.estimatedTotalCents)
      : toCents(proposal.estimatedTotal);
  if (!Number.isFinite(negotiatedCents) || negotiatedCents <= 0) {
    return { ok: false, error: 'Valor negociado inválido na proposta.' };
  }
  if (proposal.addons.some((a) => !isFiniteNonNegative(a.price))) {
    return { ok: false, error: 'Adicionais inválidos na proposta.' };
  }

  const durationHours = proposal.durationHours ?? menu.durationHours;
  if (
    hasScheduleConflict(chef.id, proposal.date, proposal.time, ctx.bookings, {
      durationHours,
      distanceKm: chef.distanceKm,
    })
  ) {
    return {
      ok: false,
      error: `${chef.name} já possui outro atendimento sobreposto neste dia e horário.`,
    };
  }

  const scheduleWindow = computeServiceScheduleWindow({
    startTime: proposal.time,
    durationHours,
    distanceKm: chef.distanceKm,
  });

  const pricing = buildNegotiatedProposalPricing({
    negotiatedTotalCents: negotiatedCents,
    guests: proposal.guests,
    ingredientProvider: proposal.ingredientProvider,
    addons: proposal.addons,
    distanceKm: chef.distanceKm,
    commissionPercent: ctx.commissionPercent,
    clientServiceFeePercent: ctx.clientServiceFeePercent,
  });

  const dietaryConfirmationRequired = requiresDietaryConfirmation(
    proposal.allergies,
    chef,
    menu.dietaryTags
  );

  return {
    ok: true,
    chef,
    menuId: proposal.menuId ?? menu.id,
    menuTitle: proposal.menuTitle ?? menu.title,
    pricing,
    scheduleWindow,
    dietaryConfirmationRequired,
  };
}

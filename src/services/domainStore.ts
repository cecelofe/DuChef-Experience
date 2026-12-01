import {
  BOOKING_STATUS_META,
  BookingDraftInput,
  generateUniqueBookingCode,
  generateUniqueId,
  validateBookingCreation,
  validateProposalAcceptance,
  validateStatusTransition,
} from '@/src/services/bookingRules';
import { fromCents, toCents } from '@/src/services/pricing';
import { ThemeMode } from '@/src/theme/tokens';
import {
  AdminClient,
  AdminDispute,
  AdminPayout,
  AdminReport,
  AppNotification,
  Booking,
  BookingStatus,
  Category,
  Chef,
  Conversation,
  Coupon,
  Dish,
  PlatformSettings,
  ProSettings,
  QuoteProposal,
  Review,
  SupportTicket,
  UserProfile,
  UserRole,
} from '@/src/types/duchef';
import { computeServiceScheduleWindow, formatDateIso, scheduleWindowsOverlap } from '@/src/utils/dates';

export interface PersistedState {
  themeMode: ThemeMode;
  role: UserRole;
  userProfile: UserProfile;
  favoriteChefIds: string[];
  compareChefIds: string[];
  chefs: Chef[];
  dishes: Dish[];
  categories: Category[];
  reviews: Review[];
  bookings: Booking[];
  proposals: QuoteProposal[];
  conversations: Conversation[];
  notifications: AppNotification[];
  coupons: Coupon[];
  adminClients: AdminClient[];
  payouts: AdminPayout[];
  supportTickets: SupportTicket[];
  reports: AdminReport[];
  disputes: AdminDispute[];
  proSettings: ProSettings;
  platformSettings: PlatformSettings;
}

export interface ActionFeedback {
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

export function applyCreateBooking(
  state: PersistedState,
  input: BookingDraftInput
): { state: PersistedState; ok: true; booking: Booking; feedback: ActionFeedback } | { state: PersistedState; ok: false; error: string; feedback: ActionFeedback } {
  const validation = validateBookingCreation(input, {
    chefs: state.chefs,
    bookings: state.bookings,
    coupons: state.coupons,
    commissionPercent: state.platformSettings.commissionPercent,
    clientServiceFeePercent: state.platformSettings.clientServiceFeePercent,
  });
  if (!validation.ok) {
    return {
      state,
      ok: false,
      error: validation.error,
      feedback: { title: 'Não foi possível enviar', message: validation.error, variant: 'error' },
    };
  }

  const { chef, menuTitle, pricing, scheduleWindow, appliedCoupon, dietaryConfirmationRequired } =
    validation;
  const newCode = generateUniqueBookingCode(state.bookings.map((b) => b.code));
  const newBooking: Booking = {
    id: generateUniqueId('bk'),
    code: newCode,
    chefId: chef.id,
    clientName: input.clientName.trim(),
    serviceType: input.serviceType,
    menuId: input.menuId,
    menuTitle,
    selectedDishIds: input.selectedDishIds,
    date: input.date,
    time: scheduleWindow.startTime,
    endTime: scheduleWindow.endTime,
    durationHours: scheduleWindow.durationHours,
    prepMinutes: scheduleWindow.prepMinutes,
    travelMinutes: scheduleWindow.travelMinutes,
    guests: input.guests,
    address: input.address.trim(),
    dietaryNotes: input.dietaryNotes.trim() || 'Sem observações adicionais.',
    allergies: [...input.allergies],
    dietaryConfirmationRequired,
    dietaryConfirmedByChef: !dietaryConfirmationRequired,
    ingredientProvider: input.ingredientProvider,
    addons: input.addons.map((a) => ({ ...a })),
    baseSubtotal: pricing.baseSubtotal,
    ingredientsCost: pricing.ingredientsCost,
    travelFee: pricing.travelFee,
    addonsTotal: pricing.addonsTotal,
    platformFee: pricing.platformFee,
    platformCommission: pricing.platformCommission,
    discountAmount: pricing.discountAmount,
    couponCode: pricing.discountAmountCents > 0 ? appliedCoupon?.code : undefined,
    totalPrice: pricing.totalPrice,
    chefNetPayout: pricing.chefNetPayout,
    baseSubtotalCents: pricing.baseSubtotalCents,
    ingredientsCostCents: pricing.ingredientsCostCents,
    travelFeeCents: pricing.travelFeeCents,
    addonsTotalCents: pricing.addonsTotalCents,
    platformFeeCents: pricing.platformFeeCents,
    platformCommissionCents: pricing.platformCommissionCents,
    discountAmountCents: pricing.discountAmountCents,
    totalPriceCents: pricing.totalPriceCents,
    chefNetPayoutCents: pricing.chefNetPayoutCents,
    paymentMethod: input.paymentMethod,
    paymentStatus: 'pendente',
    status: 'solicitado',
    createdAt: formatDateIso(new Date()),
    reviewed: false,
  };

  const nextCoupons = newBooking.couponCode
    ? state.coupons.map((c) =>
        c.code.toUpperCase() === newBooking.couponCode?.toUpperCase()
          ? { ...c, usageCount: c.usageCount + 1 }
          : c
      )
    : state.coupons;

  const nextState: PersistedState = {
    ...state,
    bookings: [newBooking, ...state.bookings],
    coupons: nextCoupons,
    notifications: [
      {
        id: generateUniqueId('not'),
        title: `Solicitação ${newBooking.code} enviada`,
        body: `${chef.name} recebeu seu pedido para ${newBooking.guests} pessoas (aguardando aprovação).`,
        time: 'Agora',
        read: false,
        audience: 'all',
        route: `/booking/${newBooking.id}`,
      },
      ...state.notifications,
    ],
  };

  return {
    state: nextState,
    ok: true,
    booking: newBooking,
    feedback: {
      title: 'Solicitação enviada ao chef!',
      message: `Código ${newBooking.code} aguardando aprovação antes do pagamento simulado.`,
      variant: 'info',
    },
  };
}

export function applyConfirmDietaryRestrictions(
  state: PersistedState,
  bookingId: string
): { state: PersistedState; ok: boolean; message: string; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) {
    return {
      state,
      ok: false,
      message: 'Reserva não encontrada.',
      feedback: { title: 'Erro', message: 'Reserva não encontrada.', variant: 'error' },
    };
  }
  if (target.status === 'cancelado') {
    const msg = 'Reserva cancelada não pode confirmar restrições.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Reserva cancelada', message: msg, variant: 'warning' },
    };
  }
  if (!target.dietaryConfirmationRequired || target.dietaryConfirmedByChef) {
    const msg = 'Restrições alimentares já confirmadas para este atendimento.';
    return {
      state,
      ok: true,
      message: msg,
      feedback: { title: 'Restrições confirmadas', message: msg, variant: 'info' },
    };
  }

  const nowIso = formatDateIso(new Date());
  const nextState: PersistedState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId ? { ...b, dietaryConfirmedByChef: true, dietaryConfirmedAt: nowIso } : b
    ),
  };
  const msg = `Chef confirmou segurança alimentar (${target.allergies.join(', ')}). Pagamento liberado.`;
  return {
    state: nextState,
    ok: true,
    message: msg,
    feedback: { title: 'Restrições confirmadas pelo chef!', message: msg, variant: 'success' },
  };
}

export function applyUpdateBookingStatus(
  state: PersistedState,
  bookingId: string,
  nextStatus: BookingStatus
): { state: PersistedState; ok: boolean; error?: string; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) {
    return {
      state,
      ok: false,
      error: 'Reserva não encontrada.',
      feedback: { title: 'Reserva não encontrada', variant: 'error' },
    };
  }
  if (target.status === nextStatus) {
    // Strictly idempotent when already in target state
    return {
      state,
      ok: true,
      feedback: {
        title: 'Status já atualizado',
        message: BOOKING_STATUS_META[nextStatus].label,
        variant: 'info',
      },
    };
  }

  const check = validateStatusTransition(target, nextStatus);
  if (!check.ok) {
    return {
      state,
      ok: false,
      error: check.error,
      feedback: { title: 'Transição bloqueada', message: check.error, variant: 'warning' },
    };
  }

  const updatedBookings = state.bookings.map((b) =>
    b.id === bookingId ? { ...b, status: nextStatus } : b
  );
  let proSettings = state.proSettings;
  let payouts = state.payouts;

  if (nextStatus === 'concluido') {
    const payoutRecord = state.payouts.find((p) => p.bookingCode === target.code);
    const shouldReleaseWallet =
      target.chefId === state.proSettings.activeChefId &&
      target.paymentStatus === 'simulado_pago' &&
      (!payoutRecord || payoutRecord.status !== 'pago');

    payouts = state.payouts.map((p) =>
      p.bookingCode === target.code ? { ...p, status: 'pago' } : p
    );

    if (shouldReleaseWallet) {
      const walletCents = toCents(state.proSettings.walletBalance) + target.chefNetPayoutCents;
      const pendingCents = Math.max(
        0,
        toCents(state.proSettings.pendingBalance) - target.chefNetPayoutCents
      );
      proSettings = {
        ...state.proSettings,
        walletBalance: fromCents(walletCents),
        pendingBalance: fromCents(pendingCents),
        transactions: state.proSettings.transactions.map((tx) =>
          tx.title.includes(target.code) && tx.type === 'credito'
            ? { ...tx, status: 'disponivel' }
            : tx
        ),
      };
    }
  }

  return {
    state: { ...state, bookings: updatedBookings, payouts, proSettings },
    ok: true,
    feedback: { title: 'Status atualizado', message: BOOKING_STATUS_META[nextStatus].label, variant: 'info' },
  };
}

export function applyConfirmSimulatedPayment(
  state: PersistedState,
  bookingId: string
): { state: PersistedState; ok: boolean; message: string; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) {
    const msg = 'Reserva não encontrada.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Erro', message: msg, variant: 'error' },
    };
  }
  if (target.paymentStatus === 'simulado_pago') {
    const msg = 'Pagamento simulado já foi confirmado para esta reserva.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Pagamento já confirmado', message: msg, variant: 'info' },
    };
  }
  if (target.status !== 'aceito') {
    const msg = 'O chef precisa aceitar a solicitação antes do pagamento simulado.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Aguardando aprovação', message: msg, variant: 'warning' },
    };
  }
  if (target.dietaryConfirmationRequired && !target.dietaryConfirmedByChef) {
    const msg = `O chef precisa confirmar as restrições (${target.allergies.join(', ')}) antes de liberar o pagamento.`;
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Confirmação alimentar pendente', message: msg, variant: 'warning' },
    };
  }

  const chef = state.chefs.find((c) => c.id === target.chefId);
  const grossCents =
    target.baseSubtotalCents +
    target.ingredientsCostCents +
    target.travelFeeCents +
    target.addonsTotalCents;

  const existingPayout = state.payouts.some((p) => p.bookingCode === target.code);
  const payouts: AdminPayout[] = existingPayout
    ? state.payouts
    : [
        {
          id: generateUniqueId('pay'),
          chefId: target.chefId,
          chefName: chef?.name ?? 'Chef',
          bookingCode: target.code,
          grossAmount: fromCents(grossCents),
          commissionAmount: target.platformCommission,
          netAmount: target.chefNetPayout,
          date: target.date,
          status: 'pendente',
        },
        ...state.payouts,
      ];

  const existingCreditTx = state.proSettings.transactions.some(
    (tx) => tx.title.includes(target.code) && tx.type === 'credito'
  );
  const isProChef = target.chefId === state.proSettings.activeChefId;
  const nextPendingCents =
    isProChef && !existingCreditTx
      ? toCents(state.proSettings.pendingBalance) + target.chefNetPayoutCents
      : toCents(state.proSettings.pendingBalance);

  const nextTransactions =
    isProChef && !existingCreditTx
      ? [
          {
            id: generateUniqueId('tx'),
            title: `Evento ${target.code} · ${target.clientName}`,
            date: new Date().toLocaleDateString('pt-BR'),
            amount: target.chefNetPayout,
            type: 'credito' as const,
            status: 'processando' as const,
          },
          ...state.proSettings.transactions,
        ]
      : state.proSettings.transactions;

  const nextState: PersistedState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId ? { ...b, status: 'pago_simulado', paymentStatus: 'simulado_pago' } : b
    ),
    payouts,
    proSettings: {
      ...state.proSettings,
      pendingBalance: fromCents(nextPendingCents),
      transactions: nextTransactions,
    },
  };

  const okMsg = `Pagamento demonstrativo de ${target.code} registrado sem cobrança real.`;
  return {
    state: nextState,
    ok: true,
    message: okMsg,
    feedback: { title: 'Pagamento simulado confirmado!', message: okMsg, variant: 'success' },
  };
}

export function applyCancelBooking(
  state: PersistedState,
  bookingId: string,
  reason = 'Cancelado pelo usuário (Demo)'
): { state: PersistedState; ok: boolean; message: string; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) {
    const msg = 'Reserva não encontrada.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Erro', message: msg, variant: 'error' },
    };
  }
  if (target.status === 'cancelado') {
    const msg = `Reserva ${target.code} já está cancelada.`;
    return {
      state,
      ok: true,
      message: msg,
      feedback: { title: 'Já cancelada', message: msg, variant: 'info' },
    };
  }
  const check = validateStatusTransition(target, 'cancelado');
  if (!check.ok) {
    return {
      state,
      ok: false,
      message: check.error,
      feedback: { title: 'Não cancelável', message: check.error, variant: 'warning' },
    };
  }

  const wasPaid = target.paymentStatus === 'simulado_pago';
  const isProChef = target.chefId === state.proSettings.activeChefId;
  let nextPendingCents = toCents(state.proSettings.pendingBalance);
  let nextWalletCents = toCents(state.proSettings.walletBalance);
  let nextTransactions = state.proSettings.transactions;

  if (wasPaid && isProChef) {
    const payout = state.payouts.find((p) => p.bookingCode === target.code);
    if (payout?.status === 'pago') {
      nextWalletCents = Math.max(0, nextWalletCents - target.chefNetPayoutCents);
    } else {
      nextPendingCents = Math.max(0, nextPendingCents - target.chefNetPayoutCents);
    }
    const alreadyRefundedTx = nextTransactions.some(
      (tx) => tx.title.includes(target.code) && tx.type === 'estorno'
    );
    if (!alreadyRefundedTx) {
      nextTransactions = [
        {
          id: generateUniqueId('tx'),
          title: `Estorno demo ${target.code} · ${target.clientName}`,
          date: new Date().toLocaleDateString('pt-BR'),
          amount: -target.chefNetPayout,
          type: 'estorno',
          status: 'concluido',
        },
        ...nextTransactions,
      ];
    }
  }

  const nextState: PersistedState = {
    ...state,
    bookings: state.bookings.map((b) =>
      b.id === bookingId
        ? {
            ...b,
            status: 'cancelado',
            paymentStatus: wasPaid ? 'reembolsado_demo' : b.paymentStatus,
            cancelReason: reason,
          }
        : b
    ),
    payouts: state.payouts.filter((p) => p.bookingCode !== target.code),
    proSettings: {
      ...state.proSettings,
      walletBalance: fromCents(nextWalletCents),
      pendingBalance: fromCents(nextPendingCents),
      transactions: nextTransactions,
    },
  };

  const msg = wasPaid
    ? `Reserva ${target.code} cancelada com estorno demonstrativo.`
    : `Reserva ${target.code} cancelada.`;
  return {
    state: nextState,
    ok: true,
    message: msg,
    feedback: { title: 'Reserva cancelada', message: msg, variant: 'info' },
  };
}

export function applyUpdateProposalStatus(
  state: PersistedState,
  proposalId: string,
  nextStatus: QuoteProposal['status']
): { state: PersistedState; ok: boolean; error?: string; feedback: ActionFeedback } {
  const prop = state.proposals.find((p) => p.id === proposalId);
  if (!prop) {
    return {
      state,
      ok: false,
      error: 'Proposta não encontrada.',
      feedback: { title: 'Erro', message: 'Proposta não encontrada.', variant: 'error' },
    };
  }
  if (prop.status === 'aceita') {
    const err = 'Proposta aceita não pode ter status ou condições alteradas.';
    return {
      state,
      ok: false,
      error: err,
      feedback: { title: 'Proposta bloqueada', message: err, variant: 'warning' },
    };
  }
  if (prop.status === nextStatus) {
    return {
      state,
      ok: true,
      feedback: { title: 'Orçamento atualizado', message: `Status: ${nextStatus}.`, variant: 'info' },
    };
  }
  const nextState: PersistedState = {
    ...state,
    proposals: state.proposals.map((p) =>
      p.id === proposalId ? { ...p, status: nextStatus } : p
    ),
  };
  return {
    state: nextState,
    ok: true,
    feedback: { title: 'Orçamento atualizado', message: `Status: ${nextStatus}.`, variant: 'info' },
  };
}

export function applyAcceptProposal(
  state: PersistedState,
  proposalId: string
): { state: PersistedState; ok: boolean; message: string; booking?: Booking; feedback: ActionFeedback } {
  const prop = state.proposals.find((p) => p.id === proposalId);
  if (!prop) {
    const msg = 'Proposta não encontrada.';
    return {
      state,
      ok: false,
      message: msg,
      feedback: { title: 'Erro', message: msg, variant: 'error' },
    };
  }

  // Strictly idempotent: if already accepted & linked booking exists, return that existing booking
  if (prop.status === 'aceita') {
    const existingBooking = state.bookings.find(
      (b) => b.id === prop.acceptedBookingId || b.proposalId === prop.id
    );
    const msg = 'Esta proposta já foi aceita e convertida em reserva.';
    return {
      state,
      ok: false,
      message: msg,
      booking: existingBooking,
      feedback: { title: 'Proposta já aceita', message: msg, variant: 'info' },
    };
  }

  const check = validateProposalAcceptance(prop, {
    chefs: state.chefs,
    bookings: state.bookings,
    commissionPercent: state.platformSettings.commissionPercent,
    clientServiceFeePercent: state.platformSettings.clientServiceFeePercent,
  });

  if (!check.ok) {
    return {
      state,
      ok: false,
      message: check.error,
      feedback: { title: 'Não foi possível aceitar', message: check.error, variant: 'error' },
    };
  }

  const { chef, menuId, menuTitle, pricing, scheduleWindow, dietaryConfirmationRequired } = check;
  const nowIso = formatDateIso(new Date());
  const booking: Booking = {
    id: generateUniqueId('bk'),
    code: generateUniqueBookingCode(state.bookings.map((b) => b.code)),
    chefId: chef.id,
    clientName: prop.clientName.trim(),
    serviceType: prop.serviceType,
    menuId,
    menuTitle,
    selectedDishIds: [],
    date: prop.date,
    time: scheduleWindow.startTime,
    endTime: scheduleWindow.endTime,
    durationHours: scheduleWindow.durationHours,
    prepMinutes: scheduleWindow.prepMinutes,
    travelMinutes: scheduleWindow.travelMinutes,
    guests: prop.guests,
    address: prop.address.trim(),
    dietaryNotes: prop.dietaryNotes,
    allergies: [...prop.allergies],
    dietaryConfirmationRequired,
    dietaryConfirmedByChef: !dietaryConfirmationRequired,
    proposalId: prop.id,
    ingredientProvider: prop.ingredientProvider,
    addons: prop.addons.map((a) => ({ ...a })),
    baseSubtotal: pricing.baseSubtotal,
    ingredientsCost: pricing.ingredientsCost,
    travelFee: pricing.travelFee,
    addonsTotal: pricing.addonsTotal,
    platformFee: pricing.platformFee,
    platformCommission: pricing.platformCommission,
    discountAmount: pricing.discountAmount,
    totalPrice: pricing.totalPrice,
    chefNetPayout: pricing.chefNetPayout,
    baseSubtotalCents: pricing.baseSubtotalCents,
    ingredientsCostCents: pricing.ingredientsCostCents,
    travelFeeCents: pricing.travelFeeCents,
    addonsTotalCents: pricing.addonsTotalCents,
    platformFeeCents: pricing.platformFeeCents,
    platformCommissionCents: pricing.platformCommissionCents,
    discountAmountCents: pricing.discountAmountCents,
    totalPriceCents: pricing.totalPriceCents,
    chefNetPayoutCents: pricing.chefNetPayoutCents,
    paymentMethod: 'cartao_simulado',
    paymentStatus: 'pendente',
    status: 'aceito',
    createdAt: nowIso,
    reviewed: false,
  };

  const nextState: PersistedState = {
    ...state,
    proposals: state.proposals.map((p) =>
      p.id === proposalId
        ? { ...p, status: 'aceita', acceptedBookingId: booking.id, acceptedAt: nowIso }
        : p
    ),
    bookings: [booking, ...state.bookings],
    conversations: state.conversations.map((conv) => ({
      ...conv,
      messages: conv.messages.map((m) =>
        m.proposalData?.proposalId === proposalId && m.proposalData
          ? { ...m, proposalData: { ...m.proposalData, status: 'aceita' } }
          : m
      ),
    })),
  };

  const msg = dietaryConfirmationRequired
    ? `Reserva ${booking.code} criada; confirme as restrições antes do pagamento.`
    : `Reserva ${booking.code} liberada para pagamento simulado em Reservas.`;
  return {
    state: nextState,
    ok: true,
    message: msg,
    booking,
    feedback: { title: 'Proposta aceita!', message: msg, variant: 'success' },
  };
}

export function applySimulatedWithdrawal(
  state: PersistedState,
  amount: number,
  bankLabel: string
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const amountCents = toCents(amount);
  const balanceCents = toCents(state.proSettings.walletBalance);
  if (!Number.isFinite(amount) || amountCents <= 0 || amountCents > balanceCents) {
    return {
      state,
      ok: false,
      feedback: {
        title: 'Saldo insuficiente ou valor inválido',
        message: 'Informe um valor positivo até o saldo disponível.',
        variant: 'error',
      },
    };
  }
  const cleanAmount = fromCents(amountCents);
  const nextState: PersistedState = {
    ...state,
    proSettings: {
      ...state.proSettings,
      walletBalance: fromCents(balanceCents - amountCents),
      transactions: [
        {
          id: generateUniqueId('tx'),
          title: `Saque simulado · ${bankLabel}`,
          date: new Date().toLocaleDateString('pt-BR'),
          amount: -cleanAmount,
          type: 'saque',
          status: 'processando',
        },
        ...state.proSettings.transactions,
      ],
    },
  };
  return {
    state: nextState,
    ok: true,
    feedback: {
      title: 'Saque simulado solicitado!',
      message: 'Nenhuma transferência real foi feita.',
      variant: 'success',
    },
  };
}

export function applyMarkPayoutPaid(
  state: PersistedState,
  payoutId: string
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const payout = state.payouts.find((p) => p.id === payoutId);
  if (!payout || payout.status === 'pago') {
    return {
      state,
      ok: false,
      feedback: { title: 'Repasse já liquidado', variant: 'info' },
    };
  }

  let proSettings = state.proSettings;
  if (payout.chefId === state.proSettings.activeChefId) {
    const payoutCents = toCents(payout.netAmount);
    const nextWalletCents = toCents(state.proSettings.walletBalance) + payoutCents;
    const nextPendingCents = Math.max(0, toCents(state.proSettings.pendingBalance) - payoutCents);
    proSettings = {
      ...state.proSettings,
      walletBalance: fromCents(nextWalletCents),
      pendingBalance: fromCents(nextPendingCents),
      transactions: state.proSettings.transactions.map((tx) =>
        tx.title.includes(payout.bookingCode) && tx.type === 'credito'
          ? { ...tx, status: 'disponivel' }
          : tx
      ),
    };
  }

  const nextState: PersistedState = {
    ...state,
    payouts: state.payouts.map((p) => (p.id === payoutId ? { ...p, status: 'pago' } : p)),
    proSettings,
  };
  return {
    state: nextState,
    ok: true,
    feedback: { title: 'Repasse demonstrativo marcado como pago', variant: 'info' },
  };
}

/** Invariant verification across bookings, proposals, payouts, wallet and agenda overlaps. */
export function verifyLedgerConsistency(state: PersistedState): { ok: boolean; errors: string[] } {
  const errors: string[] = [];

  if (state.proSettings.walletBalance < 0) errors.push('Carteira profissional negativa.');
  if (state.proSettings.pendingBalance < 0) errors.push('Saldo a liberar negativo.');

  const bookingCodes = new Set<string>();
  const activeByChefDate = new Map<string, Booking[]>();

  for (const bk of state.bookings) {
    if (bookingCodes.has(bk.code)) errors.push(`Código de reserva duplicado: ${bk.code}`);
    bookingCodes.add(bk.code);

    const grossCents =
      bk.baseSubtotalCents + bk.ingredientsCostCents + bk.travelFeeCents + bk.addonsTotalCents;
    if (bk.totalPriceCents < 0 || bk.chefNetPayoutCents < 0) {
      errors.push(`Valores negativos na reserva ${bk.code}`);
    }
    if (bk.platformCommissionCents + bk.chefNetPayoutCents !== grossCents) {
      errors.push(`Descasamento comissão + líquido vs bruto em ${bk.code}`);
    }
    if (
      (bk.status === 'preparo' ||
        bk.status === 'a_caminho' ||
        bk.status === 'em_andamento' ||
        bk.status === 'concluido') &&
      bk.paymentStatus !== 'simulado_pago'
    ) {
      errors.push(`Reserva ${bk.code} em ${bk.status} sem pagamento simulado confirmado.`);
    }

    if (bk.status !== 'cancelado') {
      const key = `${bk.chefId}|${bk.date}`;
      const list = activeByChefDate.get(key) ?? [];
      const chef = state.chefs.find((c) => c.id === bk.chefId);
      const winA = computeServiceScheduleWindow({
        startTime: bk.time,
        durationHours: bk.durationHours,
        distanceKm: chef?.distanceKm ?? 0,
        prepMinutes: bk.prepMinutes,
      });
      for (const other of list) {
        const winB = computeServiceScheduleWindow({
          startTime: other.time,
          durationHours: other.durationHours,
          distanceKm: chef?.distanceKm ?? 0,
          prepMinutes: other.prepMinutes,
        });
        if (scheduleWindowsOverlap(winA, winB)) {
          errors.push(`Sobreposição de agenda detectada entre ${bk.code} e ${other.code}`);
        }
      }
      list.push(bk);
      activeByChefDate.set(key, list);
    }
  }

  for (const prop of state.proposals) {
    if (prop.status === 'aceita' && prop.acceptedBookingId) {
      const bk = state.bookings.find((b) => b.id === prop.acceptedBookingId);
      if (!bk) {
        errors.push(`Proposta aceita ${prop.code} sem reserva vinculada.`);
      } else if (bk.totalPriceCents !== prop.estimatedTotalCents) {
        errors.push(`Proposta ${prop.code} teve valor alterado na reserva ${bk.code}.`);
      }
    }
  }

  for (const pay of state.payouts) {
    const bk = state.bookings.find((b) => b.code === pay.bookingCode);
    if (!bk) errors.push(`Repasse ${pay.id} aponta para reserva inexistente ${pay.bookingCode}.`);
    else if (bk.status === 'cancelado') {
      errors.push(`Repasse ${pay.id} ainda ativo para reserva cancelada ${bk.code}.`);
    } else if (toCents(pay.netAmount) !== bk.chefNetPayoutCents) {
      errors.push(`Repasse ${pay.id} diverge do líquido da reserva ${bk.code}.`);
    }
  }

  return { ok: errors.length === 0, errors };
}

import { generateUniqueId } from '@/src/services/bookingRules';
import type { ActionFeedback, PersistedState } from '@/src/services/domainStore';
import {
  advanceDemoLiveSession,
  createLiveSessionForBooking,
  stopLiveTrackingSession,
  updateLiveSessionWithRealCoordinate,
} from '@/src/services/live/liveSession';
import { createAuditLogEntry } from '@/src/services/privacyAndAudit';
import { fromCents, isFiniteNonNegative, toCents } from '@/src/services/pricing';
import { buildRecurringPlan } from '@/src/services/recurrence';
import {
  buildTrustedContactSummary,
  verifyConfirmationCode,
} from '@/src/services/safetyAndDelivery';
import {
  Booking,
  ExtraExpenseRequest,
  LiveCoordinate,
  LiveTrackingMode,
  ProfessionalVerificationProfile,
  RecurrenceFrequency,
  SafetyIncident,
  ServiceModalityId,
  SupportTicket,
} from '@/src/types/duchef';
import { formatDateIso } from '@/src/utils/dates';

export function applyStartLiveSession(
  state: PersistedState,
  bookingId: string,
  mode: LiveTrackingMode,
  nowMs: number = Date.now()
): { state: PersistedState; ok: boolean; message: string; sessionId?: string; feedback: ActionFeedback } {
  const booking = state.bookings.find((b) => b.id === bookingId);
  if (!booking) {
    return {
      state,
      ok: false,
      message: 'Contratação não encontrada.',
      feedback: { title: 'Erro', message: 'Contratação não encontrada.', variant: 'error' },
    };
  }

  const existing = state.liveSessions.find((s) => s.bookingId === bookingId && s.status === 'ativa');
  if (existing) {
    return {
      state,
      ok: true,
      message: 'Sessão DuChef Live já ativa.',
      sessionId: existing.id,
      feedback: { title: 'DuChef Live ativo', message: 'Rastreamento em andamento.', variant: 'info' },
    };
  }

  const chef = state.chefs.find((c) => c.id === booking.chefId);
  const created = createLiveSessionForBooking({ booking, chef, mode, nowMs });
  if (!created.ok) {
    return {
      state,
      ok: false,
      message: created.error,
      feedback: { title: 'Rastreamento não autorizado', message: created.error, variant: 'warning' },
    };
  }

  const audit = createAuditLogEntry({
    actorRole: 'pro',
    action: 'LIVE_SESSION_STARTED',
    entityType: 'booking',
    entityId: booking.code,
    summary: `Sessão DuChef Live (${mode}) autorizada para ${booking.code}.`,
  });

  return {
    state: {
      ...state,
      liveSessions: [created.session, ...state.liveSessions],
      auditLogs: [audit, ...state.auditLogs].slice(0, 80),
      notifications: state.notificationPrefs.liveTracking
        ? [
            {
              id: generateUniqueId('not'),
              title: `${chef?.name ?? 'Profissional'} iniciou deslocamento`,
              body: `Acompanhe ao vivo no DuChef Live (${booking.code}).`,
              time: 'Agora',
              read: false,
              audience: 'client',
              route: `/live/${booking.id}`,
            },
            ...state.notifications,
          ]
        : state.notifications,
    },
    ok: true,
    sessionId: created.session.id,
    message: 'Compartilhamento de localização iniciado.',
    feedback: { title: 'DuChef Live iniciado', message: 'Acompanhamento ativo.', variant: 'success' },
  };
}

export function applyAdvanceDemoLive(
  state: PersistedState,
  sessionId: string,
  stepDelta = 0.2,
  nowMs: number = Date.now()
): { state: PersistedState; ok: boolean } {
  const target = state.liveSessions.find((s) => s.id === sessionId && s.status === 'ativa');
  if (!target) return { state, ok: false };
  const updated = advanceDemoLiveSession(target, stepDelta, nowMs);
  return {
    state: {
      ...state,
      liveSessions: state.liveSessions.map((s) => (s.id === sessionId ? updated : s)),
    },
    ok: true,
  };
}

export function applyUpdateLiveRealCoordinate(
  state: PersistedState,
  sessionId: string,
  coord: LiveCoordinate
): { state: PersistedState; ok: boolean } {
  const target = state.liveSessions.find((s) => s.id === sessionId && s.status === 'ativa');
  if (!target) return { state, ok: false };
  const updated = updateLiveSessionWithRealCoordinate(target, coord);
  return {
    state: {
      ...state,
      liveSessions: state.liveSessions.map((s) => (s.id === sessionId ? updated : s)),
    },
    ok: true,
  };
}

export function applyReportLiveDelay(
  state: PersistedState,
  sessionId: string,
  delayMinutes: number,
  reason: string
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.liveSessions.find((s) => s.id === sessionId && s.status === 'ativa');
  if (!target || !Number.isFinite(delayMinutes) || delayMinutes <= 0) {
    return {
      state,
      ok: false,
      feedback: { title: 'Não foi possível informar atraso', variant: 'warning' },
    };
  }
  const safeMins = Math.min(180, Math.round(delayMinutes));
  return {
    state: {
      ...state,
      liveSessions: state.liveSessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              delayMinutes: safeMins,
              delayReason: reason.trim() || 'Trânsito intenso no trajeto.',
              etaMinutes: s.etaMinutes + safeMins,
            }
          : s
      ),
      notifications: state.notificationPrefs.delays
        ? [
            {
              id: generateUniqueId('not'),
              title: `Aviso de atraso (+${safeMins} min) — ${target.bookingCode}`,
              body: reason.trim() || 'Profissional informou pequena alteração no tempo de chegada.',
              time: 'Agora',
              read: false,
              audience: 'client',
              route: `/live/${target.bookingId}`,
            },
            ...state.notifications,
          ]
        : state.notifications,
    },
    ok: true,
    feedback: { title: 'Atraso comunicado ao cliente', message: `+${safeMins} min adicionados à estimativa.`, variant: 'info' },
  };
}

export function applyStopLiveSession(
  state: PersistedState,
  sessionId: string,
  reason: 'arrived' | 'delivered' | 'cancelled' | 'manual_stop' = 'manual_stop'
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.liveSessions.find((s) => s.id === sessionId);
  if (!target || target.status === 'encerrada') {
    return {
      state,
      ok: true,
      feedback: { title: 'Compartilhamento já encerrado', variant: 'info' },
    };
  }
  return {
    state: {
      ...state,
      liveSessions: state.liveSessions.map((s) =>
        s.id === sessionId ? stopLiveTrackingSession(s, reason) : s
      ),
    },
    ok: true,
    feedback: { title: 'Compartilhamento encerrado', message: 'Localização protegida e parada.', variant: 'info' },
  };
}

export function applyVerifyBookingConfirmationCode(
  state: PersistedState,
  bookingId: string,
  purpose: 'chegada' | 'entrega',
  submittedCode: string,
  nowMs: number = Date.now()
): { state: PersistedState; ok: boolean; message: string; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target) {
    return {
      state,
      ok: false,
      message: 'Reserva não encontrada.',
      feedback: { title: 'Erro', variant: 'error' },
    };
  }
  const currentRecord = purpose === 'chegada' ? target.arrivalCode : target.deliveryCode;
  const verified = verifyConfirmationCode(currentRecord, submittedCode, nowMs);
  if (!verified.ok) {
    const nextBookings = verified.updated
      ? state.bookings.map((b) =>
          b.id === bookingId
            ? {
                ...b,
                ...(purpose === 'chegada'
                  ? { arrivalCode: verified.updated }
                  : { deliveryCode: verified.updated }),
              }
            : b
        )
      : state.bookings;
    return {
      state: { ...state, bookings: nextBookings },
      ok: false,
      message: verified.error,
      feedback: { title: 'Código não validado', message: verified.error, variant: 'warning' },
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const nextStatus = purpose === 'chegada' ? 'chegou' : 'entregue';
  const shouldAdvance =
    (purpose === 'chegada' && target.status === 'a_caminho') ||
    (purpose === 'entrega' && target.status === 'saiu_entrega');

  const nextBookings = state.bookings.map((b) => {
    if (b.id !== bookingId) return b;
    return {
      ...b,
      ...(purpose === 'chegada'
        ? {
            arrivalCode: verified.updated,
            checkInOut: { ...b.checkInOut, checkedInAt: b.checkInOut?.checkedInAt ?? nowIso },
          }
        : {
            deliveryCode: verified.updated,
            deliveryDetails: b.deliveryDetails
              ? {
                  ...b.deliveryDetails,
                  proofNote: `Entrega validada via código às ${new Date(nowMs).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}.`,
                  attempts: [
                    ...b.deliveryDetails.attempts,
                    {
                      id: generateUniqueId('att'),
                      timestamp: nowIso,
                      outcome: 'entregue' as const,
                      note: 'Código de confirmação validado no ato da entrega.',
                    },
                  ],
                }
              : undefined,
          }),
      status: shouldAdvance ? (nextStatus as Booking['status']) : b.status,
    };
  });

  const nextLiveSessions =
    purpose === 'entrega'
      ? state.liveSessions.map((s) =>
          s.bookingId === bookingId && s.status === 'ativa'
            ? stopLiveTrackingSession(s, 'delivered', nowIso)
            : s
        )
      : state.liveSessions;

  return {
    state: { ...state, bookings: nextBookings, liveSessions: nextLiveSessions },
    ok: true,
    message: purpose === 'chegada' ? 'Chegada e check-in confirmados.' : 'Entrega confirmada com código.',
    feedback: {
      title: purpose === 'chegada' ? 'Check-in validado!' : 'Entrega confirmada!',
      variant: 'success',
    },
  };
}

export function applyLogDeliveryAttempt(
  state: PersistedState,
  bookingId: string,
  outcome: 'destinatario_ausente' | 'reagendado',
  note: string,
  absentAction?: 'aguardar_15_min' | 'deixar_portaria' | 'reagendar'
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target?.deliveryDetails) {
    return {
      state,
      ok: false,
      feedback: { title: 'Reserva não é do fluxo de entrega', variant: 'warning' },
    };
  }
  const nowIso = new Date().toISOString();
  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId && b.deliveryDetails
      ? {
          ...b,
          deliveryDetails: {
            ...b.deliveryDetails,
            absentAction: absentAction ?? b.deliveryDetails.absentAction,
            attempts: [
              ...b.deliveryDetails.attempts,
              {
                id: generateUniqueId('att'),
                timestamp: nowIso,
                outcome,
                note: note.trim() || 'Destinatário ausente na tentativa.',
              },
            ],
          },
        }
      : b
  );
  return {
    state: { ...state, bookings: nextBookings },
    ok: true,
    feedback: {
      title: 'Tentativa registrada',
      message: note.trim() || 'Histórico logístico atualizado.',
      variant: 'info',
    },
  };
}

export function applyShareTrustedContact(
  state: PersistedState,
  bookingId: string,
  contactName: string,
  contactPhone: string
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target || !contactName.trim() || !contactPhone.trim()) {
    return {
      state,
      ok: false,
      feedback: { title: 'Informe nome e telefone do contato de confiança', variant: 'warning' },
    };
  }
  const chef = state.chefs.find((c) => c.id === target.chefId);
  const summaryText = buildTrustedContactSummary(target, chef);
  return {
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId
          ? {
              ...b,
              trustedContact: {
                contactName: contactName.trim(),
                contactPhone: contactPhone.trim(),
                sharedAt: new Date().toISOString(),
                summaryText,
              },
            }
          : b
      ),
    },
    ok: true,
    feedback: {
      title: 'Resumo de segurança compartilhado (Demo)',
      message: `Enviado voluntariamente para ${contactName.trim()}.`,
      variant: 'success',
    },
  };
}

export function applyRequestExtraExpense(
  state: PersistedState,
  bookingId: string,
  input: { description: string; amount: number; receiptLabel?: string }
): { state: PersistedState; ok: boolean; expense?: ExtraExpenseRequest; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target || target.status === 'cancelado') {
    return {
      state,
      ok: false,
      feedback: { title: 'Contratação inválida para despesa extra', variant: 'warning' },
    };
  }
  if (!input.description.trim() || !isFiniteNonNegative(input.amount) || input.amount <= 0) {
    return {
      state,
      ok: false,
      feedback: { title: 'Informe descrição e valor finito positivo', variant: 'warning' },
    };
  }
  const amountCents = toCents(input.amount);
  const expense: ExtraExpenseRequest = {
    id: generateUniqueId('exp'),
    description: input.description.trim(),
    amount: fromCents(amountCents),
    amountCents,
    receiptLabel: input.receiptLabel?.trim() || 'Comprovante demonstrativo anexado',
    status: 'pendente',
    requestedAt: new Date().toISOString(),
  };

  // Never alters booking totalPriceCents silently while status === 'pendente'!
  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId ? { ...b, extraExpenses: [...(b.extraExpenses ?? []), expense] } : b
  );
  return {
    state: { ...state, bookings: nextBookings },
    ok: true,
    expense,
    feedback: {
      title: 'Despesa extra enviada para aprovação',
      message: 'O valor só é somado se o cliente aprovar explicitamente.',
      variant: 'info',
    },
  };
}

export function applyDecideExtraExpense(
  state: PersistedState,
  bookingId: string,
  expenseId: string,
  decision: 'aprovada' | 'recusada'
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  const expense = target?.extraExpenses?.find((e) => e.id === expenseId);
  if (!target || !expense) {
    return {
      state,
      ok: false,
      feedback: { title: 'Despesa não encontrada', variant: 'error' },
    };
  }
  // Idempotent guard: cannot re-apply once decided
  if (expense.status !== 'pendente') {
    return {
      state,
      ok: false,
      feedback: { title: 'Despesa já analisada', message: `Status: ${expense.status}.`, variant: 'info' },
    };
  }

  const addCents = decision === 'aprovada' ? expense.amountCents : 0;
  const nextExtraCents = (target.extraExpensesTotalCents ?? 0) + addCents;
  const nextTotalCents = target.totalPriceCents + addCents;
  const nextChefNetCents = target.chefNetPayoutCents + addCents;
  const nowIso = new Date().toISOString();

  const nextBookings = state.bookings.map((b) =>
    b.id === bookingId
      ? {
          ...b,
          extraExpensesTotalCents: nextExtraCents,
          extraExpensesTotal: fromCents(nextExtraCents),
          totalPriceCents: nextTotalCents,
          totalPrice: fromCents(nextTotalCents),
          chefNetPayoutCents: nextChefNetCents,
          chefNetPayout: fromCents(nextChefNetCents),
          extraExpenses: (b.extraExpenses ?? []).map((e) =>
            e.id === expenseId ? { ...e, status: decision, decidedAt: nowIso } : e
          ),
        }
      : b
  );

  let nextPro = state.proSettings;
  let nextPayouts = state.payouts;
  if (decision === 'aprovada' && target.paymentStatus === 'simulado_pago') {
    nextPayouts = state.payouts.map((p) =>
      p.bookingCode === target.code
        ? {
            ...p,
            grossAmount: fromCents(toCents(p.grossAmount) + addCents),
            netAmount: fromCents(nextChefNetCents),
          }
        : p
    );
    if (target.chefId === state.proSettings.activeChefId) {
      const payout = state.payouts.find((p) => p.bookingCode === target.code);
      const releaseDirectly = payout?.status === 'pago' || target.status === 'concluido';
      nextPro = {
        ...state.proSettings,
        walletBalance: releaseDirectly
          ? fromCents(toCents(state.proSettings.walletBalance) + addCents)
          : state.proSettings.walletBalance,
        pendingBalance: !releaseDirectly
          ? fromCents(toCents(state.proSettings.pendingBalance) + addCents)
          : state.proSettings.pendingBalance,
        transactions: [
          {
            id: generateUniqueId('tx'),
            title: `Insumo extra aprovado ${target.code}`,
            date: new Date().toLocaleDateString('pt-BR'),
            amount: fromCents(addCents),
            type: 'despesa_extra',
            status: releaseDirectly ? 'disponivel' : 'processando',
          },
          ...state.proSettings.transactions,
        ],
      };
    }
  }

  return {
    state: { ...state, bookings: nextBookings, payouts: nextPayouts, proSettings: nextPro },
    ok: true,
    feedback: {
      title: decision === 'aprovada' ? 'Despesa extra aprovada' : 'Despesa extra recusada',
      variant: decision === 'aprovada' ? 'success' : 'info',
    },
  };
}

export function applyAddOptionalTip(
  state: PersistedState,
  bookingId: string,
  tipAmount: number
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.bookings.find((b) => b.id === bookingId);
  if (!target || target.status !== 'concluido' || target.paymentStatus !== 'simulado_pago') {
    return {
      state,
      ok: false,
      feedback: { title: 'Gorjeta disponível após conclusão e pagamento simulado', variant: 'warning' },
    };
  }
  if ((target.tipAmountCents ?? 0) > 0) {
    return {
      state,
      ok: false,
      feedback: { title: 'Gorjeta já registrada para esta reserva', variant: 'info' },
    };
  }
  if (!isFiniteNonNegative(tipAmount) || tipAmount <= 0 || tipAmount > 2000) {
    return {
      state,
      ok: false,
      feedback: { title: 'Valor de gorjeta inválido', variant: 'warning' },
    };
  }
  const tipCents = toCents(tipAmount);
  const nextPro =
    target.chefId === state.proSettings.activeChefId
      ? {
          ...state.proSettings,
          walletBalance: fromCents(toCents(state.proSettings.walletBalance) + tipCents),
          transactions: [
            {
              id: generateUniqueId('tx'),
              title: `Gorjeta demo ${target.code}`,
              date: new Date().toLocaleDateString('pt-BR'),
              amount: fromCents(tipCents),
              type: 'gorjeta' as const,
              status: 'disponivel' as const,
            },
            ...state.proSettings.transactions,
          ],
        }
      : state.proSettings;

  return {
    state: {
      ...state,
      bookings: state.bookings.map((b) =>
        b.id === bookingId ? { ...b, tipAmountCents: tipCents, tipAmount: fromCents(tipCents) } : b
      ),
      proSettings: nextPro,
    },
    ok: true,
    feedback: {
      title: 'Gorjeta demonstrativa enviada!',
      message: '100% repassado ao profissional (simulação).',
      variant: 'success',
    },
  };
}

export function applyCreateRecurringPlan(
  state: PersistedState,
  input: {
    chefId: string;
    modalityId: ServiceModalityId;
    frequency: RecurrenceFrequency;
    startDateIso: string;
    time: string;
    guests: number;
    estimatedPerOccurrence: number;
  }
): { state: PersistedState; ok: boolean; error?: string; feedback: ActionFeedback } {
  const chef = state.chefs.find((c) => c.id === input.chefId);
  if (!chef) {
    return {
      state,
      ok: false,
      error: 'Profissional não encontrado.',
      feedback: { title: 'Erro', variant: 'error' },
    };
  }
  const res = buildRecurringPlan({
    chef,
    clientName: state.userProfile.name,
    modalityId: input.modalityId,
    menuTitle: chef.menus[0]?.title ?? chef.specialty,
    frequency: input.frequency,
    startDateIso: input.startDateIso,
    time: input.time,
    guests: input.guests,
    estimatedPerOccurrence: input.estimatedPerOccurrence,
    existingBookings: state.bookings,
    existingPlanCodes: state.recurringPlans.map((r) => r.code),
  });
  if (!res.ok) {
    return {
      state,
      ok: false,
      error: res.error,
      feedback: { title: 'Recorrência inválida', message: res.error, variant: 'warning' },
    };
  }
  return {
    state: {
      ...state,
      recurringPlans: [res.plan, ...state.recurringPlans],
    },
    ok: true,
    feedback: {
      title: `Recorrência ${res.plan.code} criada (Demo)!`,
      message: 'Nenhuma cobrança automática real será gerada.',
      variant: 'success',
    },
  };
}

export function applyUpdateRecurringPlanStatus(
  state: PersistedState,
  planId: string,
  status: 'ativa' | 'pausada' | 'cancelada'
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const target = state.recurringPlans.find((r) => r.id === planId);
  if (!target || target.status === 'cancelada') {
    return {
      state,
      ok: false,
      feedback: { title: 'Plano recorrente indisponível', variant: 'warning' },
    };
  }
  return {
    state: {
      ...state,
      recurringPlans: state.recurringPlans.map((r) =>
        r.id === planId
          ? {
              ...r,
              status,
              occurrences:
                status === 'cancelada'
                  ? r.occurrences.map((o) => ({ ...o, status: 'cancelada' }))
                  : r.occurrences,
            }
          : r
      ),
    },
    ok: true,
    feedback: { title: `Recorrência marcada como ${status}`, variant: 'info' },
  };
}

export function applyCreateSafetyIncident(
  state: PersistedState,
  input: Omit<SafetyIncident, 'id' | 'status' | 'createdAt'>
): { state: PersistedState; ok: boolean; ticket: SupportTicket; feedback: ActionFeedback } {
  const incident: SafetyIncident = {
    ...input,
    id: generateUniqueId('inc'),
    status: 'aberto',
    createdAt: formatDateIso(new Date()),
  };
  const ticket: SupportTicket = {
    id: generateUniqueId('sup'),
    requester: input.reporterName,
    role: input.reporterRole === 'pro' ? 'Chef' : 'Cliente',
    subject: `[${input.bookingCode}] ${input.category}: ${input.description}`,
    priority: input.category === 'alergia_alimentar' || input.category === 'conduta' ? 'alta' : 'media',
    date: incident.createdAt,
    status: 'aberto',
  };
  const audit = createAuditLogEntry({
    actorRole: input.reporterRole,
    action: 'INCIDENT_REPORTED',
    entityType: 'booking',
    entityId: input.bookingCode,
    summary: `Incidente (${input.category}) registrado para ${input.bookingCode}.`,
  });
  return {
    state: {
      ...state,
      safetyIncidents: [incident, ...state.safetyIncidents],
      supportTickets: [ticket, ...state.supportTickets],
      auditLogs: [audit, ...state.auditLogs].slice(0, 80),
    },
    ok: true,
    ticket,
    feedback: {
      title: 'Chamado registrado na Central de Ajuda',
      message: `Protocolo ${ticket.id} aberto para acompanhamento.`,
      variant: 'success',
    },
  };
}

export function applyUpsertVerificationProfile(
  state: PersistedState,
  profile: ProfessionalVerificationProfile
): { state: PersistedState; ok: boolean; feedback: ActionFeedback } {
  const exists = state.verificationProfiles.some((p) => p.chefId === profile.chefId);
  const nextProfiles = exists
    ? state.verificationProfiles.map((p) => (p.chefId === profile.chefId ? profile : p))
    : [profile, ...state.verificationProfiles];
  return {
    state: {
      ...state,
      verificationProfiles: nextProfiles,
      auditLogs: [
        createAuditLogEntry({
          actorRole: 'pro',
          action: 'VERIFICATION_SUBMITTED_DEMO',
          entityType: 'chef',
          entityId: profile.chefId,
          summary: `Dados demonstrativos de verificação enviados por ${profile.legalName}.`,
        }),
        ...state.auditLogs,
      ].slice(0, 80),
    },
    ok: true,
    feedback: {
      title: 'Documentação demonstrativa salva',
      message: 'Aprovação administrativa permanece exclusivamente demonstrativa.',
      variant: 'success',
    },
  };
}

/**
 * Privacy retention sweep for DuChef Live sessions. Coordinates are scrubbed once
 * the retention window elapses; old ended sessions are pruned without touching
 * bookings or financial records.
 */
export function purgeExpiredLiveSessions(
  state: PersistedState,
  nowMs: number = Date.now()
): PersistedState {
  let changed = false;
  const scrubbed = state.liveSessions.map((session) => {
    const expiresAt = new Date(session.retentionExpiresAt).getTime();
    if (!Number.isFinite(expiresAt) || expiresAt >= nowMs || session.retentionScrubbed) {
      return session;
    }
    changed = true;
    const emptyCoordinate = {
      latitude: 0,
      longitude: 0,
      timestamp: 0,
      source: session.mode,
    };
    return {
      ...session,
      status: 'encerrada' as const,
      connectionState: 'offline' as const,
      retentionScrubbed: true,
      gpsAwaitingFirstFix: false,
      origin: emptyCoordinate,
      destination: emptyCoordinate,
      currentPosition: emptyCoordinate,
      routeWaypoints: [],
      destinationLabel: 'Dados de localização removidos por retenção (demo).',
    };
  });
  const active = scrubbed.filter((s) => s.status === 'ativa');
  const ended = scrubbed
    .filter((s) => s.status !== 'ativa')
    .sort((a, b) => (b.endedAt ?? '').localeCompare(a.endedAt ?? ''))
    .slice(0, 20);
  const liveSessions = [...active, ...ended];
  if (!changed && liveSessions.length === state.liveSessions.length) return state;
  return { ...state, liveSessions };
}

export function applyAnonymizeUserAccount(
  state: PersistedState
): { state: PersistedState; feedback: ActionFeedback } {
  const nowIso = new Date().toISOString();
  return {
    state: {
      ...state,
      userProfile: {
        name: 'Usuário Anonimizado (LGPD)',
        email: 'anonimizado@duchef.demo',
        phone: '(00) 00000-0000',
        city: state.userProfile.city,
        neighborhood: 'Região preservada',
        address: 'Endereço removido a pedido do titular (Demo)',
        preferences: [],
      },
      favoriteAddresses: [],
      liveSessions: state.liveSessions.map((s) =>
        s.status === 'ativa' ? stopLiveTrackingSession(s, 'manual_stop', nowIso) : s
      ),
      consents: state.consents.map((c) => ({ ...c, granted: false, recordedAt: nowIso })),
      auditLogs: [
        createAuditLogEntry({
          actorRole: 'client',
          action: 'ACCOUNT_ANONYMIZED_LOCAL',
          entityType: 'user',
          entityId: 'active-client',
          summary: 'Dados pessoais locais removidos/anonimizados (simulação LGPD).',
        }),
        ...state.auditLogs,
      ].slice(0, 80),
    },
    feedback: {
      title: 'Dados pessoais removidos (Demo)',
      message: 'Perfil local anonimizado e sessões ativas encerradas.',
      variant: 'info',
    },
  };
}

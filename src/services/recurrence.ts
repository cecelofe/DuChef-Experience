import { generateUniqueId, hasScheduleConflict } from '@/src/services/bookingRules';
import { getModalityRule } from '@/src/services/modalities';
import {
  Booking,
  Chef,
  RecurrenceFrequency,
  RecurrenceOccurrence,
  RecurringPlan,
  ServiceModalityId,
} from '@/src/types/duchef';
import { formatDateIso, isValidTimeHHMM } from '@/src/utils/dates';

const FREQUENCY_STEP_DAYS: Record<RecurrenceFrequency, number> = {
  semanal: 7,
  refeicoes_semana: 7,
  entregas_recorrentes: 7,
  quinzenal: 14,
  mensal: 30,
  evento_repetido: 30,
};

export function addDaysToIso(isoDate: string, days: number): string {
  const parsed = new Date(`${isoDate}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return isoDate;
  parsed.setDate(parsed.getDate() + days);
  return formatDateIso(parsed);
}

/**
 * Create a recurring plan validating EACH occurrence individually against chef schedule
 * conflicts and valid clock times without creating any real automated billing.
 */
export function buildRecurringPlan(input: {
  chef: Chef;
  clientName: string;
  modalityId: ServiceModalityId;
  menuTitle: string;
  frequency: RecurrenceFrequency;
  startDateIso: string;
  time: string;
  guests: number;
  estimatedPerOccurrence: number;
  occurrencesCount?: number;
  existingBookings: Booking[];
  existingPlanCodes: string[];
}): { ok: true; plan: RecurringPlan } | { ok: false; error: string } {
  if (!isValidTimeHHMM(input.time)) {
    return { ok: false, error: 'Horário inválido para plano recorrente. Use HH:MM real (00:00–23:59).' };
  }
  if (!Number.isInteger(input.guests) || input.guests < 1 || input.guests > input.chef.maxGuests) {
    return {
      ok: false,
      error: `Quantidade de convidados fora da capacidade do chef (1–${input.chef.maxGuests}).`,
    };
  }
  const modRule = getModalityRule(input.modalityId);
  if (!modRule.supportsRecurrence) {
    return { ok: false, error: `A modalidade "${modRule.label}" não suporta plano recorrente.` };
  }

  const count = Math.min(8, Math.max(2, input.occurrencesCount ?? 4));
  const stepDays = FREQUENCY_STEP_DAYS[input.frequency] ?? 7;
  const occurrences: RecurrenceOccurrence[] = [];

  for (let i = 0; i < count; i++) {
    const occDate = addDaysToIso(input.startDateIso, i * stepDays);
    const hasConflict = hasScheduleConflict(input.chef.id, occDate, input.time, input.existingBookings, {
      durationHours: modRule.defaultDurationHours,
      distanceKm: input.chef.distanceKm,
    });
    occurrences.push({
      id: generateUniqueId('occ'),
      date: occDate,
      time: input.time,
      status: hasConflict ? 'pausada' : 'agendada',
      conflictReason: hasConflict ? 'Conflito na agenda do chef nesta ocorrência — ajustável.' : undefined,
    });
  }

  const year = new Date().getFullYear();
  let seq = 100 + input.existingPlanCodes.length;
  let code = `REC-${year}-${seq}`;
  while (input.existingPlanCodes.includes(code)) {
    seq += 1;
    code = `REC-${year}-${seq}`;
  }

  return {
    ok: true,
    plan: {
      id: generateUniqueId('rec'),
      code,
      chefId: input.chef.id,
      clientName: input.clientName.trim() || 'Cliente Demo',
      modalityId: input.modalityId,
      menuTitle: input.menuTitle,
      frequency: input.frequency,
      time: input.time,
      guests: input.guests,
      estimatedPerOccurrence: Number.isFinite(input.estimatedPerOccurrence)
        ? Math.max(0, input.estimatedPerOccurrence)
        : 0,
      status: 'ativa',
      occurrences,
      createdAt: formatDateIso(new Date()),
    },
  };
}

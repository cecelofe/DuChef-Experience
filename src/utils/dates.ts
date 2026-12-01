const MONTHS_SHORT_PT = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
];

function normalizeLocalDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Format a local Date into YYYY-MM-DD without UTC timezone drift. */
export function formatDateIso(d: Date): string {
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/** Return an ISO date relative to today (or an explicit baseDate). */
export function getRelativeIsoDate(offsetDays: number, baseDate: Date = new Date()): string {
  const d = normalizeLocalDay(baseDate);
  d.setDate(d.getDate() + offsetDays);
  return formatDateIso(d);
}

/**
 * Return the next occurrence (>= tomorrow if same day, or >= today when allowToday is true)
 * of a weekday (0 = Sunday .. 6 = Saturday).
 */
export function getNextWeekdayIsoDate(
  targetWeekday: number,
  baseDate: Date = new Date(),
  allowToday = false
): string {
  const d = normalizeLocalDay(baseDate);
  const current = d.getDay();
  let diff = (targetWeekday - current + 7) % 7;
  if (diff === 0 && !allowToday) diff = 7;
  d.setDate(d.getDate() + diff);
  return formatDateIso(d);
}

/** Generate upcoming calendar dates starting tomorrow relative to baseDate. */
export function getUpcomingCalendarDates(
  count: number,
  baseDate: Date = new Date(),
  startOffsetDays = 1
): string[] {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(getRelativeIsoDate(startOffsetDays + i, baseDate));
  }
  return out;
}

/** Return true if the ISO YYYY-MM-DD date is strictly before today's local date. */
export function isIsoDateInPast(isoDate: string, baseDate: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return true;
  const todayIso = formatDateIso(normalizeLocalDay(baseDate));
  return isoDate < todayIso;
}

/** Extract short Portuguese month name from an ISO date (e.g. "Dez"). */
export function formatMonthShortBR(isoDate: string): string {
  const parts = isoDate.split('-');
  if (parts.length !== 3) return '';
  const idx = parseInt(parts[1], 10) - 1;
  return MONTHS_SHORT_PT[idx] ?? '';
}

/** Parse a Portuguese natural-language day preference into an upcoming relative ISO date. */
export function parseDatePreferenceToIso(
  preference: string,
  baseDate: Date = new Date()
): { isoDate: string; label: string } {
  const lower = preference.toLowerCase().trim();
  const explicitIso = lower.match(/\b(\d{4}-\d{2}-\d{2})\b/);
  if (explicitIso) {
    return { isoDate: explicitIso[1], label: explicitIso[1] };
  }
  const brMatch = lower.match(/\b(\d{2})\/(\d{2})\/(\d{4})\b/);
  if (brMatch) {
    const iso = `${brMatch[3]}-${brMatch[2]}-${brMatch[1]}`;
    return { isoDate: iso, label: `${brMatch[1]}/${brMatch[2]}/${brMatch[3]}` };
  }
  if (lower.includes('amanh')) {
    return { isoDate: getRelativeIsoDate(1, baseDate), label: 'Amanhã' };
  }
  if (lower.includes('hoje')) {
    return { isoDate: getRelativeIsoDate(0, baseDate), label: 'Hoje' };
  }
  if (lower.includes('domingo')) {
    return { isoDate: getNextWeekdayIsoDate(0, baseDate), label: 'Domingo' };
  }
  if (lower.includes('segunda')) {
    return { isoDate: getNextWeekdayIsoDate(1, baseDate), label: 'Segunda-feira' };
  }
  if (lower.includes('terça') || lower.includes('terca')) {
    return { isoDate: getNextWeekdayIsoDate(2, baseDate), label: 'Terça-feira' };
  }
  if (lower.includes('quarta')) {
    return { isoDate: getNextWeekdayIsoDate(3, baseDate), label: 'Quarta-feira' };
  }
  if (lower.includes('quinta')) {
    return { isoDate: getNextWeekdayIsoDate(4, baseDate), label: 'Quinta-feira' };
  }
  if (lower.includes('sexta')) {
    return { isoDate: getNextWeekdayIsoDate(5, baseDate), label: 'Sexta-feira' };
  }
  if (lower.includes('sábado') || lower.includes('sabado')) {
    return { isoDate: getNextWeekdayIsoDate(6, baseDate), label: 'Sábado' };
  }
  return { isoDate: getNextWeekdayIsoDate(6, baseDate), label: 'Próximo sábado' };
}

/** Validate real 24-hour HH:MM clock string (00:00 through 23:59). */
export function isValidTimeHHMM(time: string): boolean {
  if (typeof time !== 'string') return false;
  const match = time.trim().match(/^(\d{2}):(\d{2})$/);
  if (!match) return false;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return Number.isInteger(hours) && Number.isInteger(minutes) && hours >= 0 && hours <= 23 && minutes >= 0 && minutes <= 59;
}

/** Parse HH:MM into minutes since midnight (returns -1 if invalid). */
export function parseTimeToMinutes(time: string): number {
  if (!isValidTimeHHMM(time)) return -1;
  const [h, m] = time.trim().split(':').map(Number);
  return h * 60 + m;
}

/** Format minutes since midnight (wrapping modulo 24h cleanly for display) to HH:MM. */
export function formatMinutesToTime(totalMinutes: number): string {
  const safe = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(safe / 60);
  const m = safe % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Estimate one-way travel buffer minutes from distance in km. */
export function computeTravelMinutes(distanceKm = 0): number {
  const safeDist = Number.isFinite(distanceKm) ? Math.max(0, distanceKm) : 0;
  if (safeDist <= 2) return 20;
  if (safeDist <= 5) return 30;
  if (safeDist <= 10) return 45;
  return 60;
}

export interface ServiceScheduleWindow {
  startTime: string;
  endTime: string;
  durationHours: number;
  durationMinutes: number;
  prepMinutes: number;
  travelMinutes: number;
  startMin: number;
  endMin: number;
  /** Full agenda block start (service start minus prep & outbound travel). */
  blockedStartMin: number;
  /** Full agenda block end (service end plus return travel). */
  blockedEndMin: number;
}

/** Compute service window and full chef agenda lock window (prep + travel + service + return). */
export function computeServiceScheduleWindow(params: {
  startTime: string;
  durationHours: number;
  distanceKm?: number;
  prepMinutes?: number;
}): ServiceScheduleWindow {
  const startMin = parseTimeToMinutes(params.startTime);
  const safeStartMin = startMin >= 0 ? startMin : 20 * 60;
  const safeDurationHours = Number.isFinite(params.durationHours)
    ? Math.max(1, Math.min(12, params.durationHours))
    : 4;
  const durationMinutes = Math.round(safeDurationHours * 60);
  const prepMinutes = Number.isFinite(params.prepMinutes)
    ? Math.max(0, Math.round(params.prepMinutes!))
    : 60;
  const travelMinutes = computeTravelMinutes(params.distanceKm ?? 0);
  const endMin = safeStartMin + durationMinutes;

  return {
    startTime: formatMinutesToTime(safeStartMin),
    endTime: formatMinutesToTime(endMin),
    durationHours: safeDurationHours,
    durationMinutes,
    prepMinutes,
    travelMinutes,
    startMin: safeStartMin,
    endMin,
    blockedStartMin: safeStartMin - prepMinutes - travelMinutes,
    blockedEndMin: endMin + travelMinutes,
  };
}

/** Return true if two schedule windows overlap at any point (open-interval overlap). */
export function scheduleWindowsOverlap(
  a: Pick<ServiceScheduleWindow, 'blockedStartMin' | 'blockedEndMin'>,
  b: Pick<ServiceScheduleWindow, 'blockedStartMin' | 'blockedEndMin'>
): boolean {
  return a.blockedStartMin < b.blockedEndMin && b.blockedStartMin < a.blockedEndMin;
}

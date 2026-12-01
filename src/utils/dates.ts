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

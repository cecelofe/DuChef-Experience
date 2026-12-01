import { hasScheduleConflict } from '@/src/services/bookingRules';
import {
  calculateBookingPrice,
  calculateChefMargin,
  PriceBreakdownResult,
  toCents,
} from '@/src/services/pricing';
import { formatBRL, formatDateBR } from '@/src/theme/tokens';
import { Booking, Chef, Experience, IngredientProvider, QuoteProposal } from '@/src/types/duchef';
import { isValidTimeHHMM, parseDatePreferenceToIso } from '@/src/utils/dates';

export interface FindChefRequest {
  query?: string;
  city?: string;
  specialtyCategory?: string;
  guests?: number;
  budget?: number;
  datePreference?: string;
  dateIso?: string;
  timeSlot?: string;
  ingredientProvider?: IngredientProvider;
  restrictions?: string[];
  bookings?: Booking[];
  commissionPercent?: number;
  clientServiceFeePercent?: number;
  baseDate?: Date;
}

export type DietaryCheckStatus = 'not_applicable' | 'verified' | 'needs_confirmation';

export interface MatchedChefItem {
  chef: Chef;
  matchScore: number;
  exactMatch: boolean;
  estimatedGroupTotal: number;
  estimatedGroupTotalCents: number;
  priceBreakdown: PriceBreakdownResult;
  withinBudget: boolean;
  isAvailableOnDateTime: boolean;
  matchesCity: boolean;
  matchesCapacity: boolean;
  matchesSpecialty: boolean;
  dietaryStatus: DietaryCheckStatus;
  unverifiedRestrictions: string[];
  mismatchReasons: string[];
  reason: string;
}

export interface FindChefResult {
  parsedSummary: string;
  guests: number;
  budget: number;
  budgetCents: number;
  cuisineLabel: string;
  categoryId: string;
  dateIso: string;
  dateLabel: string;
  timeSlot: string;
  restrictions: string[];
  exactMatches: MatchedChefItem[];
  alternativeSuggestions: MatchedChefItem[];
  matches: MatchedChefItem[];
  hasNoCompatibleChefs: boolean;
  emptyReason?: string;
  recommendedExperiences: Experience[];
}

const NUMBER_WORDS: Record<string, number> = {
  dois: 2,
  duas: 2,
  tres: 3,
  três: 3,
  quatro: 4,
  cinco: 5,
  seis: 6,
  sete: 7,
  oito: 8,
  nove: 9,
  dez: 10,
  doze: 12,
  quinze: 15,
  vinte: 20,
  trinta: 30,
};

function parseGuests(text: string): number {
  const lower = text.toLowerCase();
  const numMatch = lower.match(/(\d+)\s*(pessoas|convidados|lugares|adultos)/);
  if (numMatch) return Math.min(60, Math.max(1, parseInt(numMatch[1], 10)));
  for (const [word, val] of Object.entries(NUMBER_WORDS)) {
    if (lower.includes(`${word} pessoas`) || lower.includes(`${word} convidados`)) return val;
  }
  if (lower.includes('casal') || lower.includes('a dois') || lower.includes('romântic')) return 2;
  return 6;
}

function parseBudget(text: string, guests: number): number {
  const match = text.match(/r\$\s*([\d.,]+)/i) || text.match(/orçamento\s*(?:de)?\s*([\d.,]+)/i);
  if (match) {
    const cleaned = match[1].replace(/\./g, '').replace(',', '.');
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed) && parsed > 0) return Math.round(parsed * 100) / 100;
  }
  return guests * 210;
}

function detectCategory(text: string): { categoryId: string; label: string } {
  const l = text.toLowerCase();
  if (l.includes('churrasq') || l.includes('churrasc') || l.includes('parrilla') || l.includes('picanha') || l.includes('brasa')) {
    return { categoryId: 'churrasqueiro', label: 'Churrasqueiro' };
  }
  if (l.includes('italian') || l.includes('massa') || l.includes('risoto') || l.includes('pizza')) {
    return { categoryId: 'gastronomia-italiana', label: 'Cozinha Italiana' };
  }
  if (l.includes('japon') || l.includes('sushi') || l.includes('omakase') || l.includes('ramen')) {
    return { categoryId: 'gastronomia-japonesa', label: 'Cozinha Japonesa' };
  }
  if (l.includes('franc') || l.includes('bistr')) {
    return { categoryId: 'gastronomia-francesa', label: 'Cozinha Francesa' };
  }
  if (l.includes('romântic') || l.includes('romantic') || l.includes('casal')) {
    return { categoryId: 'jantar-romantico', label: 'Jantar Romântico' };
  }
  if (l.includes('marmita') || l.includes('semana')) {
    return { categoryId: 'refeicoes-da-semana', label: 'Refeições da Semana' };
  }
  if (l.includes('festa') || l.includes('evento') || l.includes('anivers')) {
    return { categoryId: 'festas-e-eventos', label: 'Festas e Eventos' };
  }
  if (l.includes('doce') || l.includes('bolo') || l.includes('brunch') || l.includes('confeitaria')) {
    return { categoryId: 'confeitaria', label: 'Confeitaria' };
  }
  if (l.includes('saudáv') || l.includes('saudav') || l.includes('vegano') || l.includes('plant')) {
    return { categoryId: 'alimentacao-saudavel', label: 'Alimentação Saudável' };
  }
  if (l.includes('brasileir') || l.includes('moqueca') || l.includes('feijoada')) {
    return { categoryId: 'gastronomia-brasileira', label: 'Cozinha Brasileira' };
  }
  return { categoryId: 'chef-em-casa', label: 'Chef em casa' };
}

function detectRestrictions(text: string): string[] {
  const l = text.toLowerCase();
  const out: string[] = [];
  if (l.includes('sem glúten') || l.includes('sem gluten') || l.includes('celíac') || l.includes('celiac')) {
    out.push('Sem Glúten');
  }
  if (l.includes('sem lactose')) out.push('Sem Lactose');
  if (l.includes('vegetari')) out.push('Vegetariano');
  if (l.includes('vegan')) out.push('Vegano');
  if (l.includes('frutos do mar')) out.push('Alergia a Frutos do Mar');
  if (l.includes('amendoim')) out.push('Amendoim');
  if (l.includes('castanha') || l.includes('noz')) out.push('Castanhas e Nozes');
  return out;
}

export function matchChefsForRequest(
  req: FindChefRequest,
  chefs: Chef[],
  experiences: Experience[]
): FindChefResult {
  const text = req.query ?? '';
  const approved = chefs.filter((c) => c.approvalStatus === 'approved' && c.menus.length > 0);
  const baseDate = req.baseDate ?? new Date();

  const rawGuests = req.guests ?? parseGuests(text);
  const guests = Number.isFinite(rawGuests) ? Math.max(1, Math.round(rawGuests)) : 6;
  const rawBudget = req.budget ?? parseBudget(text, guests);
  const budget = Number.isFinite(rawBudget) ? Math.max(0, rawBudget) : 0;
  const budgetCents = toCents(budget);
  const detected = req.specialtyCategory
    ? { categoryId: req.specialtyCategory, label: req.specialtyCategory }
    : detectCategory(text);
  const restrictions =
    req.restrictions && req.restrictions.length > 0 ? req.restrictions : detectRestrictions(text);

  const parsedDate = req.dateIso
    ? { isoDate: req.dateIso, label: formatDateBR(req.dateIso) }
    : parseDatePreferenceToIso(req.datePreference || text, baseDate);
  const timeSlot = req.timeSlot && isValidTimeHHMM(req.timeSlot) ? req.timeSlot : '20:00';
  const ingredientProvider = req.ingredientProvider ?? 'chef';
  const activeBookings = req.bookings ?? [];

  if (approved.length === 0) {
    return {
      parsedSummary: `${detected.label} · ${guests} pessoas · ${parsedDate.label} · Orçamento ${formatBRL(budget)}`,
      guests,
      budget,
      budgetCents,
      cuisineLabel: detected.label,
      categoryId: detected.categoryId,
      dateIso: parsedDate.isoDate,
      dateLabel: `${parsedDate.label} (${formatDateBR(parsedDate.isoDate)})`,
      timeSlot,
      restrictions,
      exactMatches: [],
      alternativeSuggestions: [],
      matches: [],
      hasNoCompatibleChefs: true,
      emptyReason:
        'Nenhum chef aprovado com cardápios ativos está disponível na base para os critérios solicitados.',
      recommendedExperiences: [],
    };
  }

  const evaluated: MatchedChefItem[] = approved.map((chef) => {
    const baseMenu = chef.menus[0];
    const priceBreakdown = calculateBookingPrice({
      pricePerGuest: baseMenu.pricePerGuest,
      guests,
      ingredientProvider,
      addons: [],
      distanceKm: chef.distanceKm,
      commissionPercent: req.commissionPercent ?? 10,
      clientServiceFeePercent: req.clientServiceFeePercent ?? 5,
    });

    // Strict comparison in integer cents (no hidden 15% inflation)
    const withinBudget = priceBreakdown.totalPriceCents <= budgetCents;

    const dateFree = chef.availableDates.includes(parsedDate.isoDate);
    const conflict = hasScheduleConflict(chef.id, parsedDate.isoDate, timeSlot, activeBookings, {
      durationHours: baseMenu.durationHours,
      distanceKm: chef.distanceKm,
    });
    const isAvailableOnDateTime = dateFree && !conflict;

    const matchesCity =
      !req.city || chef.city.toLowerCase() === req.city.trim().toLowerCase();
    const matchesCapacity = guests >= baseMenu.minGuests && guests <= chef.maxGuests;
    const matchesSpecialty =
      chef.categories.includes(detected.categoryId) ||
      detected.categoryId === 'chef-em-casa';

    // Never assume allergy/dietary compatibility: require explicit verified tags
    const unverifiedRestrictions = restrictions.filter(
      (r) => !chef.verifiedDietaryTags.includes(r) && !baseMenu.dietaryTags.includes(r)
    );
    const dietaryStatus: DietaryCheckStatus =
      restrictions.length === 0
        ? 'not_applicable'
        : unverifiedRestrictions.length === 0
          ? 'verified'
          : 'needs_confirmation';

    const mismatchReasons: string[] = [];
    if (!matchesCity) mismatchReasons.push(`Atende em ${chef.city}`);
    if (!matchesSpecialty) mismatchReasons.push('Outra especialidade principal');
    if (!matchesCapacity) {
      mismatchReasons.push(
        guests < baseMenu.minGuests
          ? `Mínimo ${baseMenu.minGuests} convidados`
          : `Capacidade máxima ${chef.maxGuests} convidados`
      );
    }
    if (!dateFree) mismatchReasons.push(`Agenda fechada em ${formatDateBR(parsedDate.isoDate)}`);
    if (conflict) mismatchReasons.push(`Horário ${timeSlot} já ocupado`);
    if (!withinBudget) {
      mismatchReasons.push(
        `Acima do orçamento (${formatBRL(priceBreakdown.totalPrice)} > ${formatBRL(budget)})`
      );
    }
    if (dietaryStatus === 'needs_confirmation') {
      mismatchReasons.push(
        `Confirmar restrições com o chef: ${unverifiedRestrictions.join(', ')}`
      );
    }

    const exactMatch =
      matchesCity &&
      matchesSpecialty &&
      matchesCapacity &&
      isAvailableOnDateTime &&
      withinBudget &&
      dietaryStatus !== 'needs_confirmation';

    let score = 45;
    if (matchesSpecialty) score += 20;
    if (matchesCity) score += 12;
    if (matchesCapacity) score += 8;
    if (isAvailableOnDateTime) score += 10;
    if (withinBudget) score += 10;
    if (dietaryStatus === 'verified') score += 5;
    if (dietaryStatus === 'needs_confirmation') score -= 8;
    if (!withinBudget) score -= 18;
    if (!matchesCapacity) score -= 22;
    if (!matchesCity) score -= 25;
    score = Math.max(10, Math.min(99, score - Math.round(chef.distanceKm / 2)));

    const reasonParts: string[] = [];
    if (matchesSpecialty) reasonParts.push(chef.specialty.split('&')[0].trim());
    reasonParts.push(`${chef.distanceKm} km · ${chef.city}`);
    reasonParts.push(`Total checkout: ${formatBRL(priceBreakdown.totalPrice)}`);
    if (dietaryStatus === 'needs_confirmation') {
      reasonParts.push('Requer confirmação alimentar');
    }

    return {
      chef,
      matchScore: score,
      exactMatch,
      estimatedGroupTotal: priceBreakdown.totalPrice,
      estimatedGroupTotalCents: priceBreakdown.totalPriceCents,
      priceBreakdown,
      withinBudget,
      isAvailableOnDateTime,
      matchesCity,
      matchesCapacity,
      matchesSpecialty,
      dietaryStatus,
      unverifiedRestrictions,
      mismatchReasons,
      reason: reasonParts.join(' · '),
    };
  });

  const sorted = evaluated.sort((a, b) => {
    if (a.exactMatch !== b.exactMatch) return a.exactMatch ? -1 : 1;
    if (a.withinBudget !== b.withinBudget) return a.withinBudget ? -1 : 1;
    return b.matchScore - a.matchScore;
  });

  const exactMatches = sorted.filter((m) => m.exactMatch).slice(0, 6);
  const viableAlternatives = sorted
    .filter((m) => !m.exactMatch && m.matchesCity && m.matchesCapacity)
    .slice(0, 4);

  const combined = [...exactMatches, ...viableAlternatives].slice(0, 6);
  const hasNoCompatibleChefs = exactMatches.length === 0 && viableAlternatives.length === 0;

  let emptyReason: string | undefined;
  if (hasNoCompatibleChefs) {
    emptyReason = req.city
      ? `Não encontramos profissionais em ${req.city} com capacidade para ${guests} convidados.`
      : `Não encontramos profissionais com capacidade para ${guests} convidados.`;
  } else if (exactMatches.length === 0) {
    emptyReason = `Nenhum chef atende exatamente todos os critérios (orçamento ${formatBRL(budget)}, data ${formatDateBR(parsedDate.isoDate)} ou restrições). Veja as alternativas abaixo com os ajustes indicados.`;
  }

  const relatedExps = experiences
    .filter((e) => e.categoryId === detected.categoryId || combined.some((m) => m.chef.id === e.chefId))
    .slice(0, 2);

  return {
    parsedSummary: `${detected.label} · ${guests} pessoas · ${parsedDate.label} (${formatDateBR(parsedDate.isoDate)}) · Orçamento ${formatBRL(budget)}`,
    guests,
    budget,
    budgetCents,
    cuisineLabel: detected.label,
    categoryId: detected.categoryId,
    dateIso: parsedDate.isoDate,
    dateLabel: `${parsedDate.label} (${formatDateBR(parsedDate.isoDate)})`,
    timeSlot,
    restrictions,
    exactMatches,
    alternativeSuggestions: viableAlternatives,
    matches: combined,
    hasNoCompatibleChefs,
    emptyReason,
    recommendedExperiences: relatedExps,
  };
}

export interface ProAIReply {
  id: string;
  role: 'assistant';
  timestamp: string;
  category: 'menu' | 'margin' | 'event' | 'proposal' | 'shopping' | 'reply';
  title: string;
  summary: string;
  sections: { heading: string; bullets: string[] }[];
  copyableText?: string;
  marginData?: ReturnType<typeof calculateChefMargin>;
}

export function generateProAIResponse(prompt: string, chefName: string): ProAIReply {
  const lower = prompt.toLowerCase();
  const timestamp = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const guests = parseGuests(prompt);

  if (lower.includes('margem') || lower.includes('custo') || lower.includes('lucro')) {
    const pricePerGuest = 165;
    const margin = calculateChefMargin({
      guests,
      pricePerGuest,
      ingredientCostPerGuest: 46,
      commissionPercent: 9,
      transportAndAuxCost: guests >= 10 ? 200 : 90,
    });
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'margin',
      title: `Análise de Custos & Margem (${guests} pessoas)`,
      summary: `Margem líquida estimada de ${margin.marginPercent}% (${formatBRL(margin.netProfit)} líquidos).`,
      marginData: margin,
      sections: [
        {
          heading: 'Recomendações',
          bullets: [
            `Ticket sugerido para manter margem >55%: ${formatBRL(margin.suggestedPricePerGuest)}/pessoa.`,
            'Combine lista conjunta se quiser reduzir desembolso inicial de mercado.',
          ],
        },
      ],
    };
  }

  if (lower.includes('proposta') || lower.includes('orçamento')) {
    const total = guests * 145;
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'proposal',
      title: 'Proposta comercial pronta',
      summary: 'Texto direto e claro para enviar ao cliente pelo chat.',
      sections: [
        {
          heading: 'Pontos incluídos',
          bullets: [`Atendimento para ${guests} convidados`, 'Organização completa da cozinha'],
        },
      ],
      copyableText: `Olá! Sou ${chefName}. Preparei uma proposta para o seu evento de ${guests} pessoas com menu completo em 3 tempos e organização da cozinha. Valor estimado: ${formatBRL(total)}. Posso reservar a data para você?`,
    };
  }

  if (lower.includes('compra') || lower.includes('ingrediente')) {
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'shopping',
      title: `Lista de compras (${guests} pessoas)`,
      summary: 'Insumos organizados por setor com margem de segurança de 10%.',
      sections: [
        {
          heading: 'Mercado & Hortifruti',
          bullets: [
            `Proteína principal: ${(guests * 0.28).toFixed(1)} kg`,
            `Queijos e laticínios: ${guests * 60} g`,
            `Hortifruti e ervas frescas: ${guests * 180} g`,
          ],
        },
      ],
    };
  }

  return {
    id: `proai-${Date.now()}`,
    role: 'assistant',
    timestamp,
    category: 'menu',
    title: `Sugestão de cardápio (${guests} pessoas)`,
    summary: `Menu equilibrado para ${chefName} com preparo ágil em cozinha residencial.`,
    sections: [
      {
        heading: 'Sequência sugerida',
        bullets: [
          'Entrada: Burrata cremosa com tomates assados e pão tostado.',
          'Principal: Massa artesanal fresca na manteiga de ervas ou corte grelhado.',
          'Sobremesa: Tiramisù clássico ou fruta caramelizada com sorvete.',
        ],
      },
    ],
  };
}

/** Identify missing information in a booking/recommendation request without inventing defaults. */
export function detectMissingBookingRequirements(req: FindChefRequest): string[] {
  const missing: string[] = [];
  if (!req.city?.trim()) missing.push('Cidade/região do atendimento');
  if (!req.guests || !Number.isInteger(req.guests) || req.guests < 1) {
    missing.push('Número inteiro de convidados');
  }
  if (!req.dateIso && !req.datePreference) missing.push('Data pretendida do evento');
  if (!req.timeSlot) missing.push('Horário estimado de início');
  if (!req.budget || req.budget <= 0) missing.push('Faixa de orçamento máximo');
  return missing;
}

/** Transparent side-by-side comparison of commercial proposals using exact negotiated values. */
export function compareCommercialProposals(proposals: QuoteProposal[]): {
  lowestTotalCode?: string;
  items: {
    code: string;
    menuTitle: string;
    guests: number;
    totalPrice: number;
    perGuest: number;
    allergiesLabel: string;
  }[];
} {
  const active = proposals.filter((p) => p.status !== 'recusada');
  const items = active.map((p) => ({
    code: p.code,
    menuTitle: p.menuTitle ?? p.serviceType,
    guests: p.guests,
    totalPrice: p.estimatedTotal,
    perGuest: Number((p.estimatedTotal / Math.max(1, p.guests)).toFixed(2)),
    allergiesLabel: p.allergies.length > 0 ? p.allergies.join(', ') : 'Sem restrições informadas',
  }));
  const sorted = [...items].sort((a, b) => a.totalPrice - b.totalPrice);
  return {
    lowestTotalCode: sorted[0]?.code,
    items,
  };
}

/** Weekly meal-prep planning helper transparent about demo estimates and chef dietary confirmation. */
export function generateWeeklyMealPlanSuggestion(
  chef: Chef,
  guests: number,
  restrictions: string[]
): { title: string; days: string[]; dietaryNote: string } {
  const menuBase = chef.menus[0]?.title ?? chef.specialty;
  const needsConfirm = restrictions.some((r) => !chef.verifiedDietaryTags.includes(r));
  return {
    title: `Planejamento semanal (${guests} porções/dia) — ${chef.name}`,
    days: [
      `Segunda: Base ${menuBase} com porções equilibradas`,
      'Terça: Proteína leve + legumes assados e grãos integrais',
      'Quarta: Massa artesanal / preparo rápido refrigerado',
      'Quinta: Prato brasileiro contemporâneo com congelamento opcional',
      'Sexta: Refeição fresca finalizada com validade até domingo',
    ],
    dietaryNote:
      restrictions.length === 0
        ? 'Sem restrições alimentares declaradas; não inventa valores nutricionais clínicos.'
        : needsConfirm
          ? `Restrições (${restrictions.join(', ')}) requerem confirmação explícita de ${chef.name} (sem alegação nutricional médica).`
          : `Chef declara preparo compatível com ${restrictions.join(', ')} (validar insumos finais no chat).`,
  };
}

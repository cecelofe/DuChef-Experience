import { Chef, Experience } from '@/src/types/duchef';
import { formatBRL } from '@/src/theme/tokens';
import { calculateChefMargin } from './pricing';

export interface FindChefRequest {
  query?: string;
  city?: string;
  specialtyCategory?: string;
  guests?: number;
  budget?: number;
  datePreference?: string;
  restrictions?: string[];
}

export interface MatchedChefItem {
  chef: Chef;
  matchScore: number;
  estimatedGroupTotal: number;
  withinBudget: boolean;
  reason: string;
}

export interface FindChefResult {
  parsedSummary: string;
  guests: number;
  budget: number;
  cuisineLabel: string;
  dateLabel: string;
  restrictions: string[];
  matches: MatchedChefItem[];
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
};

function parseGuests(text: string): number {
  const lower = text.toLowerCase();
  const numMatch = lower.match(/(\d+)\s*(pessoas|convidados|lugares|adultos)/);
  if (numMatch) return Math.min(60, Math.max(2, parseInt(numMatch[1], 10)));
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
    if (!Number.isNaN(parsed) && parsed >= 150) return Math.round(parsed);
  }
  return guests * 145;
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
  if (l.includes('sem glúten') || l.includes('sem gluten')) out.push('Sem Glúten');
  if (l.includes('sem lactose')) out.push('Sem Lactose');
  if (l.includes('vegetari')) out.push('Vegetariano');
  if (l.includes('vegan')) out.push('Vegano');
  return out;
}

export function matchChefsForRequest(
  req: FindChefRequest,
  chefs: Chef[],
  experiences: Experience[]
): FindChefResult {
  const text = req.query ?? '';
  const approved = chefs.filter((c) => c.approvalStatus === 'approved');

  const guests = req.guests ?? parseGuests(text);
  const budget = req.budget ?? parseBudget(text, guests);
  const detected = req.specialtyCategory
    ? { categoryId: req.specialtyCategory, label: req.specialtyCategory }
    : detectCategory(text);
  const restrictions =
    req.restrictions && req.restrictions.length > 0 ? req.restrictions : detectRestrictions(text);

  const lower = text.toLowerCase();
  const dateLabel =
    req.datePreference ||
    (lower.includes('domingo')
      ? 'Domingo'
      : lower.includes('sábado') || lower.includes('sabado')
        ? 'Sábado'
        : 'Próximo fim de semana');

  const scored: MatchedChefItem[] = approved
    .map((chef) => {
      let score = 60;
      if (chef.categories.includes(detected.categoryId)) score += 26;
      if (req.city && chef.city.toLowerCase() === req.city.toLowerCase()) score += 6;
      if (chef.availableToday || chef.availableDates.length >= 6) score += 4;
      const estimatedGroupTotal = Math.round(chef.startingPrice * guests);
      const withinBudget = estimatedGroupTotal <= budget * 1.15;
      if (withinBudget) score += 4;
      score = Math.min(99, score - Math.round(chef.distanceKm));

      const reasonParts: string[] = [];
      if (chef.categories.includes(detected.categoryId)) {
        reasonParts.push(`Especialista em ${chef.specialty.split('&')[0].trim()}`);
      }
      reasonParts.push(`${chef.distanceKm} km de você`);
      reasonParts.push(`Estimativa ${formatBRL(estimatedGroupTotal)} p/ ${guests}`);

      return {
        chef,
        matchScore: score,
        estimatedGroupTotal,
        withinBudget,
        reason: reasonParts.join(' · '),
      };
    })
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 4);

  const relatedExps = experiences
    .filter((e) => e.categoryId === detected.categoryId || scored.some((m) => m.chef.id === e.chefId))
    .slice(0, 2);

  return {
    parsedSummary: `${detected.label} · ${guests} pessoas · ${dateLabel} · Orçamento alvo ${formatBRL(budget)}`,
    guests,
    budget,
    cuisineLabel: detected.label,
    dateLabel,
    restrictions,
    matches: scored,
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

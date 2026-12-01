import { Chef, Experience } from '@/src/types/duchef';
import { formatBRL } from '@/src/theme/tokens';
import { calculateChefMargin } from './pricing';

export interface ClientAIReply {
  id: string;
  role: 'assistant';
  timestamp: string;
  summary: string;
  interpretation: {
    cuisineLabel: string;
    guests: number;
    budget: number;
    occasion: string;
    restrictions: string[];
  };
  suggestedChefs: Chef[];
  suggestedMenu: {
    title: string;
    courses: { course: string; dish: string }[];
  };
  budgetEstimate: {
    chefHonorarium: number;
    ingredientsEstimate: number;
    platformFee: number;
    total: number;
    withinBudget: boolean;
    tip: string;
  };
  ingredientsList: string[];
  dietaryAdaptations: string[];
  eventChecklist: string[];
  comparisonRows?: {
    chefName: string;
    priceForGroup: number;
    rating: number;
    highlight: string;
  }[];
  recommendedExperiences: Experience[];
}

export interface ProAIReply {
  id: string;
  role: 'assistant';
  timestamp: string;
  category:
    | 'menu'
    | 'margin'
    | 'event'
    | 'proposal'
    | 'shopping'
    | 'reply'
    | 'mealplan';
  title: string;
  summary: string;
  sections: { heading: string; bullets: string[] }[];
  copyableText?: string;
  marginData?: ReturnType<typeof calculateChefMargin>;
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
    if (lower.includes(`${word} pessoas`) || lower.includes(`${word} convidados`) || lower.includes(`de ${word}`)) {
      return val;
    }
  }
  if (lower.includes('casal') || lower.includes('a dois') || lower.includes('romântic') || lower.includes('romantic')) {
    return 2;
  }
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

function detectCuisine(text: string): { categoryId: string; label: string } {
  const l = text.toLowerCase();
  if (l.includes('italian') || l.includes('massa') || l.includes('risoto') || l.includes('pizza')) {
    return { categoryId: 'gastronomia-italiana', label: 'Gastronomia Italiana' };
  }
  if (l.includes('churrasc') || l.includes('parrilla') || l.includes('picanha') || l.includes('wagyu')) {
    return { categoryId: 'churrasqueiro', label: 'Churrasco & Parrilla' };
  }
  if (l.includes('japon') || l.includes('sushi') || l.includes('omakase') || l.includes('ramen')) {
    return { categoryId: 'gastronomia-japonesa', label: 'Gastronomia Japonesa' };
  }
  if (l.includes('franc') || l.includes('bistrô') || l.includes('bistro') || l.includes('pato')) {
    return { categoryId: 'gastronomia-francesa', label: 'Gastronomia Francesa' };
  }
  if (l.includes('romântic') || l.includes('romantic') || l.includes('namor') || l.includes('casal')) {
    return { categoryId: 'jantar-romantico', label: 'Jantar Romântico' };
  }
  if (l.includes('saudáv') || l.includes('saudav') || l.includes('vegano') || l.includes('fit') || l.includes('low carb')) {
    return { categoryId: 'alimentacao-saudavel', label: 'Alimentação Saudável' };
  }
  if (l.includes('marmita') || l.includes('semana')) {
    return { categoryId: 'marmitas-personalizadas', label: 'Marmitas Personalizadas' };
  }
  if (l.includes('doce') || l.includes('bolo') || l.includes('brunch') || l.includes('confeitaria')) {
    return { categoryId: 'confeitaria', label: 'Confeitaria & Brunch' };
  }
  if (l.includes('brasileir') || l.includes('moqueca') || l.includes('feijoada') || l.includes('nordest')) {
    return { categoryId: 'gastronomia-brasileira', label: 'Gastronomia Brasileira' };
  }
  return { categoryId: 'chef-particular', label: 'Chef Particular Contemporâneo' };
}

function detectRestrictions(text: string): string[] {
  const l = text.toLowerCase();
  const list: string[] = [];
  if (l.includes('sem glúten') || l.includes('sem gluten') || l.includes('celíac')) list.push('Sem Glúten');
  if (l.includes('sem lactose') || l.includes('intolerante à lactose')) list.push('Sem Lactose');
  if (l.includes('vegetari')) list.push('Vegetariano');
  if (l.includes('vegan')) list.push('Vegano');
  if (l.includes('sem nozes') || l.includes('alergia')) list.push('Atenção a Alérgenos');
  return list;
}

export function generateClientAIResponse(
  prompt: string,
  chefs: Chef[],
  experiences: Experience[]
): ClientAIReply {
  const approved = chefs.filter((c) => c.approvalStatus === 'approved');
  const guests = parseGuests(prompt);
  const budget = parseBudget(prompt, guests);
  const { categoryId, label } = detectCuisine(prompt);
  const restrictions = detectRestrictions(prompt);

  const lower = prompt.toLowerCase();
  const occasion = lower.includes('sábado') || lower.includes('sabado')
    ? 'Jantar de Sábado'
    : lower.includes('aniversário') || lower.includes('aniversario')
      ? 'Celebração de Aniversário'
      : lower.includes('romântic') || lower.includes('romantic')
        ? 'Noite Romântica a Dois'
        : lower.includes('evento') || lower.includes('corporativ')
          ? 'Recepção Privada'
          : 'Experiência Privada em Casa';

  let matching = approved.filter((c) => c.categories.includes(categoryId));
  if (matching.length < 2) {
    matching = [...matching, ...approved.filter((c) => !matching.includes(c))].slice(0, 3);
  }
  matching = matching
    .sort((a, b) => Math.abs(a.startingPrice * guests - budget) - Math.abs(b.startingPrice * guests - budget))
    .slice(0, 3);

  const primaryChef = matching[0] ?? approved[0];
  const baseHonorarium = Math.min(
    Math.round(primaryChef.startingPrice * guests),
    Math.round(budget * 0.78)
  );
  const ingredientsEstimate = Math.round(guests * 28);
  const platformFee = Math.round((baseHonorarium + ingredientsEstimate) * 0.08);
  const rawTotal = baseHonorarium + ingredientsEstimate + platformFee;
  const withinBudget = rawTotal <= budget * 1.12;

  const menuByCuisine: Record<string, { title: string; courses: { course: string; dish: string }[]; ingredients: string[] }> = {
    'gastronomia-italiana': {
      title: `Menu Trattoria Curado para ${guests} Convidados`,
      courses: [
        { course: 'Antipasto', dish: 'Focaccia morna de alecrim, burrata cremosa e tomates cereja confit no azeite extra virgem' },
        { course: 'Primo Piatto', dish: 'Tagliolini fresco artesanal na manteiga de sálvia com cogumelos salteados e Grana Padano' },
        { course: 'Dolce', dish: 'Tiramisù clássico com mascarpone italiano e café espresso arábica' },
      ],
      ingredients: [
        '500g farinha italiana tipo 00 + 6 ovos caipiras',
        '3 burratas frescas + 500g tomates sweet grape',
        '350g cogumelos frescos (paris e porcini)',
        '250g Grana Padano + 500g mascarpone + café espresso',
        'Azeite extra virgem, sálvia fresca e manjericão',
      ],
    },
    churrasqueiro: {
      title: `Parrilla Privada para ${guests} Convidados`,
      courses: [
        { course: 'Entrada na Brasa', dish: 'Provoleta tostada com orégano fresco, chimichurri da casa e pão de alho fermentado' },
        { course: 'Cortes Nobres', dish: 'Picanha maturada, bife ancho Angus e linguiça artesanal de pernil' },
        { course: 'Guarnições & Final', dish: 'Legumes na brasa, farofa de manteiga de garrafa e abacaxi caramelizado com sorvete' },
      ],
      ingredients: [
        `${(guests * 0.35).toFixed(1)}kg cortes nobres (picanha e ancho)`,
        '2 peças de provolone artesanal + ervas frescas',
        'Carvão de eucalipto + lenha frutífera de macieira',
        'Pimentões, abobrinha, cebola roxa e farinha biju',
        'Abacaxi pérola, canela e sorvete de creme',
      ],
    },
    'gastronomia-japonesa': {
      title: `Omakase & Izakaya Privado (${guests} pessoas)`,
      courses: [
        { course: 'Zensai', dish: 'Sunomono de pepino japonês com polvo e gergelim tostado' },
        { course: 'Principal', dish: 'Seleção de sashimis frescos + 10 niguiris autorais moldados na hora' },
        { course: 'Finalização', dish: 'Missoshiru artesanal e sorvete de matchá com gergelim negro' },
      ],
      ingredients: [
        'Salmão, robalo e atum fresco grau sashimi',
        'Arroz japonês koshihikari + vinagre de arroz',
        'Wasabi fresco, gengibre em conserva e shoyu tamari',
        'Pasta de missô branco, tofu macio e cebolinha',
      ],
    },
  };

  const chosenMenu = menuByCuisine[categoryId] ?? {
    title: `Menu Autoral ${label} (${guests} pessoas)`,
    courses: [
      { course: 'Entrada', dish: primaryChef.menus[0]?.courses[0] ?? 'Entrada sazonal preparada na hora' },
      { course: 'Principal', dish: primaryChef.menus[0]?.courses[1] ?? 'Prato principal autoral do chef' },
      { course: 'Sobremesa', dish: primaryChef.menus[0]?.courses[2] ?? 'Sobremesa artesanal empratada' },
    ],
    ingredients: [
      'Proteína principal fresca selecionada no dia',
      'Hortifruti orgânico e ervas aromáticas frescas',
      'Azeite extra virgem, manteiga francesa e flor de sal',
      'Insumos frescos de sobremesa e finalização',
    ],
  };

  const dietaryAdaptations =
    restrictions.length > 0
      ? restrictions.map(
          (r) =>
            `Adaptação ${r}: todos os tempos ajustados com ingredientes substitutos equivalentes e utensílios dedicados.`
        )
      : [
          'Opção sem glúten ou sem lactose disponível sem custo extra informando na etapa de contratação.',
          'Versão vegetariana para convidados individuais preparada em paralelo pelo chef.',
        ];

  const eventChecklist = [
    'T-24h: Confirmar número final de convidados e alergias no chat do DuChef.',
    'T-2h: Liberar bancada da cozinha e 2 prateleiras da geladeira para o chef.',
    'T-1h30: Chegada do chef para mise en place e organização.',
    'T-0h: Serviço dos tempos com ritmo personalizado e harmonização.',
    'Pós-evento: Chef entrega cozinha limpa e organizada.',
  ];

  const comparisonRows = matching.map((c) => ({
    chefName: c.name.replace('Chef ', ''),
    priceForGroup: c.startingPrice * guests,
    rating: c.rating,
    highlight: c.specialties[0] ?? c.title,
  }));

  const relatedExp = experiences
    .filter((e) => e.categoryId === categoryId || matching.some((m) => m.id === e.chefId))
    .slice(0, 2);

  const summary = `Interpretei seu pedido para ${occasion.toLowerCase()} de ${label.toLowerCase()} para ${guests} pessoas com orçamento alvo de ${formatBRL(budget)}. Selecionei ${matching.length} profissionais compatíveis — destacando ${primaryChef.name} (${primaryChef.neighborhood}) — e montei um cardápio completo com estimativa de custos e lista de ingredientes.`;

  return {
    id: `ai-${Date.now()}`,
    role: 'assistant',
    timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    summary,
    interpretation: {
      cuisineLabel: label,
      guests,
      budget,
      occasion,
      restrictions,
    },
    suggestedChefs: matching,
    suggestedMenu: {
      title: chosenMenu.title,
      courses: chosenMenu.courses,
    },
    budgetEstimate: {
      chefHonorarium: baseHonorarium,
      ingredientsEstimate,
      platformFee,
      total: rawTotal,
      withinBudget,
      tip: withinBudget
        ? `Excelente encaixe! Com o cupom demonstrativo DUCHEF15 (15% OFF) você reduz para cerca de ${formatBRL(Math.round(rawTotal * 0.85))}.`
        : `Para ficar dentro de ${formatBRL(budget)}, escolha "Cliente fornece ingredientes" ou aplique o cupom DUCHEF15 no checkout.`,
    },
    ingredientsList: chosenMenu.ingredients,
    dietaryAdaptations,
    eventChecklist,
    comparisonRows,
    recommendedExperiences: relatedExp.length > 0 ? relatedExp : experiences.slice(0, 2),
  };
}

export function generateProAIResponse(prompt: string, chefName: string): ProAIReply {
  const lower = prompt.toLowerCase();
  const timestamp = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
  const guests = parseGuests(prompt);

  if (lower.includes('margem') || lower.includes('custo') || lower.includes('lucro') || lower.includes('preço')) {
    const pricePerGuest = lower.includes('240') ? 240 : lower.includes('180') ? 180 : 145;
    const margin = calculateChefMargin({
      guests,
      pricePerGuest,
      ingredientCostPerGuest: Math.round(pricePerGuest * 0.28),
      commissionPercent: 9,
      transportAndAuxCost: guests >= 8 ? 220 : 85,
    });
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'margin',
      title: `Análise de Custos & Margem (${guests} convidados)`,
      summary: `Com base no seu plano Signature (comissão de 9%) e preço de ${formatBRL(pricePerGuest)}/pessoa, sua margem líquida estimada é de ${margin.marginPercent}% (${formatBRL(margin.netProfit)} líquidos).`,
      marginData: margin,
      sections: [
        {
          heading: 'Recomendações de Precificação',
          bullets: [
            `Ticket sugerido para manter margem acima de 55%: ${formatBRL(margin.suggestedPricePerGuest)} por convidado.`,
            'Ofereça o adicional de Harmonização (+R$ 140) para elevar o lucro líquido sem aumentar o tempo de fogão.',
            'Para eventos acima de 10 pessoas, inclua auxiliar de cozinha (R$ 180) no orçamento.',
          ],
        },
      ],
    };
  }

  if (lower.includes('proposta') || lower.includes('comercial') || lower.includes('orçamento')) {
    const total = guests * 145;
    const proposalText = `Olá! Sou ${chefName}. É um prazer preparar uma proposta exclusiva para o seu evento de ${guests} convidados.\n\n• Menu Completo em 3 Tempos (Entrada, Principal Artesanal e Sobremesa)\n• Serviço de preparo na sua residência + finalização e organização completa da cozinha\n• Investimento estimado: ${formatBRL(total)} (condição especial DuChef)\n\nPodemos personalizar qualquer prato para alergias ou restrições alimentares. Posso reservar a data para você?`;
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'proposal',
      title: 'Proposta Comercial Pronta para Envio',
      summary: 'Estruturei uma proposta persuasiva, elegante e clara para aumentar sua taxa de conversão no chat.',
      sections: [
        {
          heading: 'Destaques da Proposta',
          bullets: [
            `Escopo claro para ${guests} convidados com percepção de alto valor.`,
            'Inclui gatilho de exclusividade de data e flexibilidade para restrições.',
          ],
        },
      ],
      copyableText: proposalText,
    };
  }

  if (lower.includes('compra') || lower.includes('ingrediente') || lower.includes('mercado')) {
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'shopping',
      title: `Lista de Compras Otimizada (${guests} convidados)`,
      summary: 'Agrupei os insumos por setor de mercado com margem de segurança de 10% para zero imprevistos.',
      sections: [
        {
          heading: 'Proteínas & Laticínios',
          bullets: [
            `Burrata artesanal: ${Math.ceil(guests / 2)} unidades`,
            `Queijo parmesão maturado 24m: ${guests * 45}g`,
            `Manteiga sem sal de alta gordura: ${Math.max(250, guests * 35)}g`,
          ],
        },
        {
          heading: 'Hortifruti & Mercearia',
          bullets: [
            `Cogumelos frescos variados: ${guests * 70}g`,
            `Tomates sweet grape orgânicos: ${guests * 80}g`,
            `Farinha tipo 00: ${guests >= 8 ? '1,5 kg' : '1 kg'} + ervas frescas (sálvia e manjericão)`,
          ],
        },
      ],
    };
  }

  if (lower.includes('responder') || lower.includes('cliente') || lower.includes('mensagem')) {
    const replyText = `Olá! Obrigado pela mensagem e pelo interesse no meu trabalho. Tenho disponibilidade na data solicitada e posso adaptar o cardápio perfeitamente para as restrições dos seus convidados. Se preferir, já posso enviar duas opções de menu com valores fechados aqui mesmo pelo chat. Qual estilo vocês preferem?`;
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'reply',
      title: 'Resposta Sugerida para Cliente',
      summary: 'Tom cordial, consultivo e focado em conduzir o cliente para a confirmação da reserva.',
      sections: [
        {
          heading: 'Por que funciona',
          bullets: [
            'Responde rápido confirmando disponibilidade e flexibilidade.',
            'Termina com pergunta aberta que mantém a conversa ativa.',
          ],
        },
      ],
      copyableText: replyText,
    };
  }

  if (lower.includes('evento') || lower.includes('cronograma') || lower.includes('organizar')) {
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'event',
      title: `Cronograma de Execução & Mise en Place (${guests} pessoas)`,
      summary: 'Roteiro operacional passo a passo para servir todos os tempos no ponto exato.',
      sections: [
        {
          heading: 'Pré-evento (Dia anterior)',
          bullets: [
            'Compras de mercearia, laticínios e produção de caldos/bases.',
            'Checklist de facas, panelas especiais, termômetro e aventais.',
          ],
        },
        {
          heading: 'No dia do evento',
          bullets: [
            '18h00 · Chegada, higienização de bancada e início do pré-preparo.',
            '19h45 · Finalização das entradas e aquecimento dos pratos.',
            '20h15 · Serviço da entrada; 20h55 · Prato principal; 21h45 · Sobremesa.',
            '22h15 · Limpeza completa da cozinha e despedida dos anfitriões.',
          ],
        },
      ],
    };
  }

  if (lower.includes('marmita') || lower.includes('semanal') || lower.includes('planejar refei')) {
    return {
      id: `proai-${Date.now()}`,
      role: 'assistant',
      timestamp,
      category: 'mealplan',
      title: 'Planejamento Semanal de Refeições (14 Porções)',
      summary: 'Cardápio equilibrado com excelente aproveitamento de insumos e preparo em lote de 3h30.',
      sections: [
        {
          heading: 'Almoços & Jantares Sugeridos',
          bullets: [
            'Seg/Qua: Salmão em crosta de ervas, purê de mandioquinha e brócolis tostado.',
            'Ter/Qui: Peito de frango orgânico ao limão siciliano com arroz negro e legumes.',
            'Sex: Picadinho leve de patinho com abóbora cabotiá assada e couve crocante.',
            'Extra: 4 potes de caldo detox de abóbora com gengibre para noites leves.',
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
    title: `Criação de Cardápio Autoral (${guests} convidados)`,
    summary: `Desenvolvi uma proposta exclusiva com a assinatura de ${chefName}, equilibrando custo de insumos (CMV ~27%) e alto impacto visual.`,
    sections: [
      {
        heading: 'Sequência Sugerida (4 Tempos)',
        bullets: [
          'Amuse-bouche: Crostini de pão sourdough com creme de queijo de cabra e figo.',
          'Entrada: Crudo de peixe branco cítrico ou Burrata artesanal com tomates confit.',
          'Principal: Tagliolini fresco na manteiga de trufas negras e cogumelos salteados.',
          'Sobremesa: Panna cotta de baunilha de Madagascar com compota de frutas vermelhas.',
        ],
      },
      {
        heading: 'Indicadores do Cardápio',
        bullets: [
          'CMV estimado: R$ 42/convidado · Preço sugerido: R$ 155/convidado.',
          'Tempo de execução na casa do cliente: 3h30 com 1 fogão residencial.',
        ],
      },
    ],
  };
}

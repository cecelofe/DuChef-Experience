import { calculateBookingPrice, fromCents } from '@/src/services/pricing';
import { formatDateBR } from '@/src/theme/tokens';
import {
  AdminClient,
  AdminDispute,
  AdminPayout,
  AdminReport,
  AppNotification,
  Booking,
  BookingStatus,
  Conversation,
  Coupon,
  PaymentStatus,
  PlatformSettings,
  ProPlan,
  ProSettings,
  QuoteProposal,
  SupportTicket,
  UserProfile,
} from '@/src/types/duchef';
import { computeServiceScheduleWindow, getRelativeIsoDate } from '@/src/utils/dates';
import { CHEFS } from './chefs';
import {
  GENERATED_ADMIN_CLIENTS,
  GENERATED_BOOKINGS,
  GENERATED_CONVERSATIONS,
  GENERATED_COUPONS,
  GENERATED_DISPUTES,
  GENERATED_PAYOUTS,
  GENERATED_PROPOSALS,
  GENERATED_RECURRING_PLANS,
  GENERATED_SUPPORT_TICKETS,
} from './generated';
import { CHEF_PORTRAITS, FOOD_PHOTOS } from './photos';

export const INITIAL_USER_PROFILE: UserProfile = {
  name: 'Camila Duarte',
  email: 'camila.duarte@exemplo.com.br',
  phone: '(11) 98765-4321',
  city: 'São Paulo',
  neighborhood: 'Jardins',
  address: 'Alameda Lorena, 1420 · Apto 92 · Jardins, São Paulo',
  preferences: ['chef-em-casa', 'churrasqueiro', 'jantar-romantico'],
};

export const DEMO_LOCATIONS = [
  { city: 'São Paulo', neighborhood: 'Jardins', address: 'Alameda Lorena, 1420 · Apto 92 · Jardins, São Paulo' },
  { city: 'São Paulo', neighborhood: 'Itaim Bibi', address: 'Rua Joaquim Floriano, 840 · Itaim Bibi, São Paulo' },
  { city: 'São Paulo', neighborhood: 'Pinheiros', address: 'Rua dos Pinheiros, 615 · Pinheiros, São Paulo' },
  { city: 'Rio de Janeiro', neighborhood: 'Leblon', address: 'Av. Ataulfo de Paiva, 980 · Leblon, Rio de Janeiro' },
  { city: 'Belo Horizonte', neighborhood: 'Savassi', address: 'Rua Fernandes Tourinho, 410 · Savassi, Belo Horizonte' },
  { city: 'Curitiba', neighborhood: 'Batel', address: 'Rua Bispo Dom José, 2240 · Batel, Curitiba' },
];

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  commissionPercent: 10,
  clientServiceFeePercent: 5,
  autoApproveDemo: false,
  maintenanceMode: false,
  discountFundingRule: 'platform',
  activeAdminRole: 'super_admin',
};

export const INITIAL_COUPONS: Coupon[] = [
  { code: 'DUCHEF15', description: '15% de desconto demonstrativo', discountType: 'percent', value: 15, minOrder: 400, active: true, usageCount: 142 },
  { code: 'BEMVINDO', description: '10% OFF na primeira contratação', discountType: 'percent', value: 10, minOrder: 300, active: true, usageCount: 289 },
  { code: 'VIP100', description: 'R$ 100 OFF acima de R$ 700', discountType: 'fixed', value: 100, minOrder: 700, active: true, usageCount: 64 },
  { code: 'ROMANTICO20', description: '20% OFF em jantares a dois', discountType: 'percent', value: 20, minOrder: 500, active: true, usageCount: 47 },
  { code: 'CHURRAS50', description: 'R$ 50 OFF em churrasqueiros', discountType: 'fixed', value: 50, minOrder: 600, active: true, usageCount: 83 },
  { code: 'BLACKCHEF', description: 'Cupom sazonal encerrado', discountType: 'percent', value: 25, minOrder: 1000, active: false, usageCount: 120 },
  ...GENERATED_COUPONS,
];

const STATUS_CYCLE: BookingStatus[] = [
  'aceito',
  'solicitado',
  'concluido',
  'proposta_recebida',
  'preparo',
  'pago_simulado',
  'a_caminho',
  'concluido',
  'concluido',
  'concluido',
  'em_andamento',
  'aceito',
  'solicitado',
  'concluido',
  'concluido',
  'concluido',
  'aceito',
  'concluido',
  'cancelado',
  'concluido',
  'solicitado',
];

const CLIENT_NAMES = [
  'Camila Duarte',
  'Camila Duarte',
  'Camila Duarte',
  'Henrique Bastos',
  'Mariana Costa',
  'Beatriz Salles',
  'Andréa Soares',
  'Thiago Ribeiro',
  'Isabella Moura',
  'Eduardo Almeida',
  'Patrícia Gomes',
  'Leonardo Dias',
  'Renato Machado',
  'Cláudia Pires',
  'Bruno Nogueira',
  'Vanessa Lima',
  'Gabriela Pinto',
  'Fábio Rezende',
  'Tatiana Ribeiro',
  'Rodrigo Campos',
  'Camila Duarte',
];

function paymentStatusForBooking(status: BookingStatus): PaymentStatus {
  if (status === 'cancelado') return 'reembolsado_demo';
  if (
    status === 'pago_simulado' ||
    status === 'preparo' ||
    status === 'a_caminho' ||
    status === 'em_andamento' ||
    status === 'concluido'
  ) {
    return 'simulado_pago';
  }
  return 'pendente';
}

const YEAR_NOW = new Date().getFullYear();

const SEED_BOOKINGS_BUILDER = (): Booking[] => {
  const usedSlots = new Set<string>();
  return CLIENT_NAMES.map((clientName, i) => {
    const chef = i < 5 ? CHEFS[i % 2] : CHEFS[i % 20];
    const menu = chef.menus[0];
    const guests = Math.max(menu.minGuests, 2 + ((i * 2) % 10));
    const ingredientProvider = i % 3 === 0 ? 'cliente' : 'chef';
    const addons = i % 4 === 0 ? [{ id: 'addon-wine', label: 'Harmonização de Vinhos', price: 140 }] : [];
    const coupon = i === 0 ? INITIAL_COUPONS[0] : null;
    const pricing = calculateBookingPrice({
      pricePerGuest: menu.pricePerGuest,
      guests,
      ingredientProvider,
      addons,
      distanceKm: chef.distanceKm,
      coupon,
      commissionPercent: INITIAL_PLATFORM_SETTINGS.commissionPercent,
      clientServiceFeePercent: INITIAL_PLATFORM_SETTINGS.clientServiceFeePercent,
    });

    const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
    let date =
      status === 'concluido'
        ? getRelativeIsoDate(-(5 + i))
        : status === 'cancelado'
          ? getRelativeIsoDate(-(2 + (i % 4)))
          : chef.availableDates[Math.min(chef.availableDates.length - 1, 2 + (i % 5))] ??
            getRelativeIsoDate(7 + i);

    const time = i % 2 === 0 ? '20:30' : '13:30';
    // Guarantee zero schedule overlaps in initial seed
    while (usedSlots.has(`${chef.id}|${date}`)) {
      date = getRelativeIsoDate(20 + i);
    }
    if (status !== 'cancelado') {
      usedSlots.add(`${chef.id}|${date}`);
    }

    const sched = computeServiceScheduleWindow({
      startTime: time,
      durationHours: menu.durationHours,
      distanceKm: chef.distanceKm,
    });
    const dietaryConfirmationRequired =
      i % 3 === 0 && !chef.verifiedDietaryTags.includes('Sem Lactose');

    return {
      id: `bk-${String(i + 1).padStart(2, '0')}`,
      code: `DC-${YEAR_NOW}-${840 + i}`,
      chefId: chef.id,
      clientName,
      serviceType: chef.services[0],
      menuId: menu.id,
      menuTitle: menu.title,
      selectedDishIds: [],
      date,
      time: sched.startTime,
      endTime: sched.endTime,
      durationHours: sched.durationHours,
      prepMinutes: sched.prepMinutes,
      travelMinutes: sched.travelMinutes,
      guests,
      address:
        clientName === 'Camila Duarte'
          ? INITIAL_USER_PROFILE.address
          : `Rua Exemplo, ${210 + i * 15} · ${chef.neighborhood}, ${chef.city}`,
      dietaryNotes: i % 3 === 0 ? '1 convidado sem lactose.' : 'Sem restrições informadas.',
      allergies: i % 3 === 0 ? ['Sem Lactose'] : [],
      dietaryConfirmationRequired,
      dietaryConfirmedByChef:
        status === 'solicitado' ? !dietaryConfirmationRequired : true,
      dietaryConfirmedAt:
        status === 'solicitado' ? undefined : getRelativeIsoDate(-4),
      ingredientProvider,
      addons,
      baseSubtotal: pricing.baseSubtotal,
      ingredientsCost: pricing.ingredientsCost,
      travelFee: pricing.travelFee,
      addonsTotal: pricing.addonsTotal,
      platformFee: pricing.platformFee,
      platformCommission: pricing.platformCommission,
      discountAmount: pricing.discountAmount,
      couponCode: pricing.discountAmountCents > 0 ? coupon?.code : undefined,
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
      paymentMethod: i % 2 === 0 ? 'cartao_simulado' : 'pix_simulado',
      paymentStatus: paymentStatusForBooking(status),
      status,
      cancelReason: status === 'cancelado' ? 'Reagendamento familiar (Demonstração)' : undefined,
      createdAt: getRelativeIsoDate(-6),
      reviewed: status === 'concluido' && i !== 2,
    };
  });
};

/**
 * Two extra curated bookings for the demo client so DuChef Live scenarios can
 * be opened from the client perspective under the same participant rules used
 * by real sessions. They deliberately sit far from the seeded agenda.
 */
function buildLiveDemoBooking(kind: 'presencial' | 'entrega'): Booking {
  const isDelivery = kind === 'entrega';
  const chef = isDelivery ? CHEFS[1] : CHEFS[0];
  const menu = chef.menus[0];
  const guests = isDelivery ? 4 : 6;
  const date = getRelativeIsoDate(isDelivery ? 35 : 33);
  const time = isDelivery ? '12:30' : '19:30';
  const flowKind = isDelivery ? ('entrega' as const) : ('presencial' as const);
  const deliveryFee = isDelivery ? 18 : 0;
  const schedule = computeServiceScheduleWindow({
    startTime: time,
    durationHours: menu.durationHours,
    distanceKm: isDelivery ? 0 : chef.distanceKm,
    prepMinutes: isDelivery ? 45 : 60,
  });
  const pricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests,
    ingredientProvider: 'chef',
    addons: [],
    distanceKm: chef.distanceKm,
    travelFeeOverrideCents: isDelivery ? 0 : undefined,
    deliveryFee,
    commissionPercent: INITIAL_PLATFORM_SETTINGS.commissionPercent,
    clientServiceFeePercent: INITIAL_PLATFORM_SETTINGS.clientServiceFeePercent,
  });
  const status: Booking['status'] = isDelivery ? 'saiu_entrega' : 'a_caminho';
  return {
    id: isDelivery ? 'bk-live-entrega' : 'bk-live-presencial',
    code: `DC-${new Date().getFullYear()}-${isDelivery ? 971 : 970}`,
    chefId: chef.id,
    clientName: INITIAL_USER_PROFILE.name,
    serviceType: chef.services[0],
    modalityId: isDelivery ? 'entregas_gastronomicas' : 'chef_em_casa',
    flowKind,
    menuId: menu.id,
    menuTitle: menu.title,
    selectedDishIds: [],
    date,
    time: schedule.startTime,
    endTime: schedule.endTime,
    durationHours: schedule.durationHours,
    prepMinutes: schedule.prepMinutes,
    travelMinutes: schedule.travelMinutes,
    guests,
    address: INITIAL_USER_PROFILE.address,
    dietaryNotes: 'Reserva demonstrativa para acompanhamento ao vivo.',
    allergies: [],
    dietaryConfirmationRequired: false,
    dietaryConfirmedByChef: true,
    ingredientProvider: 'chef',
    addons: [],
    extraExpenses: [],
    deliveryDetails: isDelivery
      ? {
          fulfillmentMode: 'entrega_chef',
          recipientName: INITIAL_USER_PROFILE.name,
          instructions: 'Entregar na portaria do endereço demonstrativo.',
          deliveryFeeCents: pricing.deliveryFeeCents,
          radiusKm: 8,
          attempts: [],
        }
      : undefined,
    deliveryCode: isDelivery
      ? {
          code: '2468',
          purpose: 'entrega',
          expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
          attempts: 0,
          maxAttempts: 3,
        }
      : undefined,
    arrivalCode: !isDelivery
      ? {
          code: '1357',
          purpose: 'chegada',
          expiresAt: new Date(Date.now() + 24 * 3600_000).toISOString(),
          attempts: 0,
          maxAttempts: 3,
        }
      : undefined,
    baseSubtotal: pricing.baseSubtotal,
    ingredientsCost: pricing.ingredientsCost,
    travelFee: pricing.travelFee,
    deliveryFee: pricing.deliveryFee,
    addonsTotal: pricing.addonsTotal,
    extraExpensesTotal: 0,
    tipAmount: 0,
    platformFee: pricing.platformFee,
    platformCommission: pricing.platformCommission,
    discountAmount: pricing.discountAmount,
    totalPrice: pricing.totalPrice,
    chefNetPayout: pricing.chefNetPayout,
    baseSubtotalCents: pricing.baseSubtotalCents,
    ingredientsCostCents: pricing.ingredientsCostCents,
    travelFeeCents: pricing.travelFeeCents,
    deliveryFeeCents: pricing.deliveryFeeCents,
    addonsTotalCents: pricing.addonsTotalCents,
    extraExpensesTotalCents: 0,
    tipAmountCents: 0,
    platformFeeCents: pricing.platformFeeCents,
    platformCommissionCents: pricing.platformCommissionCents,
    discountAmountCents: pricing.discountAmountCents,
    totalPriceCents: pricing.totalPriceCents,
    chefNetPayoutCents: pricing.chefNetPayoutCents,
    paymentMethod: 'pix_simulado',
    paymentStatus: 'simulado_pago',
    status,
    createdAt: getRelativeIsoDate(-1),
    reviewed: false,
    checkInOut: undefined,
    trustedContact: undefined,
  };
}

const LIVE_DEMO_BOOKINGS: Booking[] = [
  buildLiveDemoBooking('presencial'),
  buildLiveDemoBooking('entrega'),
];

// 21 curated + 2 live-demo bookings + 280 synthetic bookings (303 total)
export const INITIAL_BOOKINGS: Booking[] = [
  ...SEED_BOOKINGS_BUILDER(),
  ...LIVE_DEMO_BOOKINGS,
  ...GENERATED_BOOKINGS,
];

// 12 curated proposals + 138 synthetic proposals (150 total)
const BASE_PROPOSALS: QuoteProposal[] = Array.from({ length: 12 }, (_, i) => {
  const chef = CHEFS[(i + 1) % 10]; // index 0 uses chef-2 whose availableDates[0] is free
  const menu = chef.menus[0];
  const guests = Math.max(menu.minGuests, 6 + (i % 8));
  const status: QuoteProposal['status'] =
    i < 4 ? 'enviada' : i < 9 ? 'solicitado' : 'recusada';
  const addons = i % 3 === 0 ? [{ id: 'addon-wine', label: 'Curadoria de Harmonização de Vinhos', price: 140 }] : [];
  const allergies = i % 2 === 0 ? ['Sem Glúten'] : [];
  const estPricing = calculateBookingPrice({
    pricePerGuest: menu.pricePerGuest,
    guests,
    ingredientProvider: 'chef',
    addons,
    distanceKm: chef.distanceKm,
    commissionPercent: INITIAL_PLATFORM_SETTINGS.commissionPercent,
    clientServiceFeePercent: INITIAL_PLATFORM_SETTINGS.clientServiceFeePercent,
  });
  return {
    id: `prop-${String(i + 1).padStart(2, '0')}`,
    code: `ORC-${YEAR_NOW}-${310 + i}`,
    chefId: chef.id,
    clientName: i < 4 ? 'Camila Duarte' : CLIENT_NAMES[3 + i],
    serviceType: chef.services[0],
    menuId: menu.id,
    menuTitle: menu.title,
    durationHours: menu.durationHours,
    date: chef.availableDates[i % 2] ?? getRelativeIsoDate(4 + i),
    time: i === 0 ? '19:30' : i % 2 === 0 ? '20:00' : '12:30',
    guests,
    address: INITIAL_USER_PROFILE.address,
    dietaryNotes: i % 2 === 0 ? '1 convidado com restrição ao glúten.' : 'Sem restrições.',
    allergies,
    ingredientProvider: 'chef',
    addons,
    estimatedTotal: estPricing.totalPrice,
    estimatedTotalCents: estPricing.totalPriceCents,
    chefNote: `Proposta personalizada com menu "${menu.title}" e serviço completo na cozinha.`,
    status,
    createdAt: getRelativeIsoDate(-2),
  };
});

export const INITIAL_PROPOSALS: QuoteProposal[] = [...BASE_PROPOSALS, ...GENERATED_PROPOSALS];

// 15 curated conversations + 85 synthetic conversations (100 total)
const BASE_CONVERSATIONS: Conversation[] = Array.from({ length: 15 }, (_, i) => {
  const chef = CHEFS[i];
  const clientName = i < 4 ? 'Camila Duarte' : CLIENT_NAMES[3 + i];
  const menu = chef.menus[0];
  const prop1 = INITIAL_PROPOSALS[0];
  return {
    id: `conv-${String(i + 1).padStart(2, '0')}`,
    chefId: chef.id,
    clientName,
    clientAvatar: CHEF_PORTRAITS[(i + 5) % CHEF_PORTRAITS.length],
    bookingCode: INITIAL_BOOKINGS[i]?.code,
    unreadCount: i < 2 ? 1 : 0,
    lastUpdated: i === 0 ? '19:42' : i === 1 ? '18:10' : 'Ontem',
    messages: [
      {
        id: `m-${i}-1`,
        sender: 'client',
        kind: 'text',
        text: `Olá ${chef.name.split(' ')[0]}! Gostaria de confirmar os detalhes para o nosso evento.`,
        timestamp: '19:15',
        read: true,
      },
      {
        id: `m-${i}-2`,
        sender: 'pro',
        kind: 'text',
        text: `Olá ${clientName.split(' ')[0]}! Já deixei a data separada e os ingredientes planejados.`,
        timestamp: '19:22',
        read: true,
      },
      ...(i === 0
        ? [
            {
              id: 'm-0-menu',
              sender: 'pro' as const,
              kind: 'menu' as const,
              text: 'Cardápio selecionado para sua noite:',
              timestamp: '19:28',
              read: true,
              menuData: {
                title: menu.title,
                pricePerGuest: menu.pricePerGuest,
                courses: menu.courses,
              },
            },
            {
              id: 'm-0-img',
              sender: 'pro' as const,
              kind: 'image' as const,
              text: 'Referência da apresentação do prato principal:',
              timestamp: '19:42',
              read: false,
              imageUrl: FOOD_PHOTOS.trufflePasta,
            },
          ]
        : i === 1
          ? [
              {
                id: 'm-1-prop',
                sender: 'pro' as const,
                kind: 'proposal' as const,
                text: 'Enviei um orçamento para sua análise:',
                timestamp: '18:10',
                read: false,
                proposalData: {
                  proposalId: prop1.id,
                  title: menu.title,
                  date: `${formatDateBR(prop1.date)} · ${prop1.time}`,
                  guests: prop1.guests,
                  totalPrice: prop1.estimatedTotal,
                  status: 'enviada' as const,
                },
              },
            ]
          : []),
    ],
  };
});

export const INITIAL_CONVERSATIONS: Conversation[] = [
  ...BASE_CONVERSATIONS,
  ...GENERATED_CONVERSATIONS,
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  {
    id: 'not-01',
    title: `Reserva ${INITIAL_BOOKINGS[0].code} aceita`,
    body: `Lorenzo Bellini aceitou seu jantar para ${formatDateBR(INITIAL_BOOKINGS[0].date)} às ${INITIAL_BOOKINGS[0].time}.`,
    time: 'Há 18 min',
    read: false,
    audience: 'client',
    route: '/booking/bk-01',
  },
  {
    id: 'not-02',
    title: 'Orçamento recebido de Rafael Dornelles',
    body: 'Confira os valores da Parrilla Porteña na aba Reservas.',
    time: 'Há 40 min',
    read: false,
    audience: 'client',
    route: '/client/bookings',
  },
  {
    id: 'not-03',
    title: 'Avalie seu último evento',
    body: 'Conte como foi a experiência concluída na aba Reservas.',
    time: 'Ontem',
    read: false,
    audience: 'client',
    route: '/booking/bk-03',
  },
  {
    id: 'not-04',
    title: 'Nova solicitação de contratação',
    body: 'Rafael Dornelles recebeu uma solicitação para análise.',
    time: 'Há 12 min',
    read: false,
    audience: 'pro',
  },
  {
    id: 'not-05',
    title: 'Repasse liberado na carteira',
    body: 'Valores das reservas concluídas disponíveis para saque demonstrativo.',
    time: 'Há 2h',
    read: true,
    audience: 'pro',
  },
];

export const PRO_PLANS: ProPlan[] = [
  {
    id: 'plan-essencial',
    name: 'DuChef Essencial',
    tagline: 'Para iniciar atendimentos particulares sem mensalidade',
    monthlyPrice: 0,
    commissionRate: 14,
    features: ['Perfil completo no catálogo', 'Até 3 cardápios ativos', 'Agenda e chat integrados', 'Comissão de 14% por reserva'],
  },
  {
    id: 'plan-pro',
    name: 'DuChef Pro',
    tagline: 'Comissão reduzida e ferramentas de gestão completas',
    monthlyPrice: 149,
    commissionRate: 10,
    badge: 'Recomendado',
    features: ['Cardápios e fotos ilimitados', 'Lista de compras e cálculo de margem', 'Assistente gastronômico demonstrativo', 'Comissão de 10% alinhada ao checkout'],
  },
  {
    id: 'plan-studio',
    name: 'DuChef Studio',
    tagline: 'Para eventos de grande porte e equipe auxiliar',
    monthlyPrice: 329,
    commissionRate: 6,
    badge: 'Eventos',
    features: ['Comissão exclusiva de 6%', 'Repasse expresso na carteira demo', 'Gestão de equipe e múltiplos eventos', 'Destaque nas buscas de eventos'],
  },
];

const BASE_ADMIN_CLIENTS: AdminClient[] = CLIENT_NAMES.slice(0, 15).map((name, i) => ({
  id: `cli-${String(i + 1).padStart(2, '0')}`,
  name: i === 0 ? 'Camila Duarte' : name === 'Camila Duarte' ? `Luciana Prado ${i}` : name,
  email: `cliente${i + 1}@exemplo.com.br`,
  city: i % 4 === 0 ? 'Rio de Janeiro' : 'São Paulo',
  joinedAt: getRelativeIsoDate(-(25 + i * 7)),
  bookingsCount: 1 + (i % 6),
  totalSpent: 950 + i * 620,
  status: i === 13 ? 'inativo' : 'ativo',
}));

export const INITIAL_ADMIN_CLIENTS: AdminClient[] = [
  ...BASE_ADMIN_CLIENTS,
  ...GENERATED_ADMIN_CLIENTS,
];

// Reconciled payouts derived directly from paid/concluded INITIAL_BOOKINGS in integer centavos
const BASE_PAYOUTS: AdminPayout[] = INITIAL_BOOKINGS.filter(
  (b) => b.paymentStatus === 'simulado_pago'
)
  .slice(0, 8)
  .map((bk, idx) => {
    const chef = CHEFS.find((c) => c.id === bk.chefId);
    const grossCents =
      bk.baseSubtotalCents + bk.ingredientsCostCents + bk.travelFeeCents + bk.addonsTotalCents;
    return {
      id: `pay-${String(idx + 1).padStart(2, '0')}`,
      chefId: bk.chefId,
      chefName: chef?.name ?? 'Chef',
      bookingCode: bk.code,
      grossAmount: fromCents(grossCents),
      commissionAmount: bk.platformCommission,
      netAmount: bk.chefNetPayout,
      date: bk.date,
      status: bk.status === 'concluido' ? 'pago' : 'pendente',
    };
  });

export const INITIAL_PAYOUTS: AdminPayout[] = [...BASE_PAYOUTS, ...GENERATED_PAYOUTS];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  { id: 'sup-01', requester: 'Camila Duarte', role: 'Cliente', subject: `Dúvida sobre troca de horário da reserva ${INITIAL_BOOKINGS[0].code}`, priority: 'media', date: getRelativeIsoDate(-1), status: 'aberto' },
  { id: 'sup-02', requester: 'Lorenzo Bellini', role: 'Chef', subject: 'Atualização de dados bancários demonstrativos', priority: 'baixa', date: getRelativeIsoDate(-2), status: 'respondido' },
  { id: 'sup-03', requester: 'Henrique Bastos', role: 'Cliente', subject: 'Inclusão de convidado celíaco de última hora', priority: 'alta', date: getRelativeIsoDate(-3), status: 'aberto' },
  { id: 'sup-04', requester: 'Rafael Dornelles', role: 'Chef', subject: 'Solicitação de aumento de raio de atendimento para 12 km', priority: 'baixa', date: getRelativeIsoDate(-6), status: 'fechado' },
  { id: 'sup-05', requester: 'Mariana Costa', role: 'Cliente', subject: 'Comprovante de reserva para reembolso corporativo', priority: 'media', date: getRelativeIsoDate(-7), status: 'respondido' },
  ...GENERATED_SUPPORT_TICKETS,
];

export const INITIAL_REPORTS: AdminReport[] = [
  { id: 'rep-01', reporter: 'Marcelo Tavares', target: 'Avaliação #rev-29', reason: 'Revisão de comentário duplicado', severity: 'baixa', date: getRelativeIsoDate(-2), status: 'aberto' },
  { id: 'rep-02', reporter: 'Tiago Mendes', target: `Reserva ${INITIAL_BOOKINGS[3].code}`, reason: 'Alteração de endereço sem aviso prévio', severity: 'media', date: getRelativeIsoDate(-5), status: 'em_analise' },
  { id: 'rep-03', reporter: 'Sistema Demo', target: 'Cadastro #994', reason: 'Documento sanitário ilegível enviado no cadastro', severity: 'alta', date: getRelativeIsoDate(-6), status: 'aberto' },
  { id: 'rep-04', reporter: 'Fernanda Lemos', target: 'Chat #conv-07', reason: 'Dúvida sobre política de cancelamento', severity: 'baixa', date: getRelativeIsoDate(-12), status: 'resolvido' },
];

export const INITIAL_DISPUTES: AdminDispute[] = [
  { id: 'disp-01', bookingCode: INITIAL_BOOKINGS[10].code, clientName: 'Vitor Hugo', chefName: 'Rodrigo Lopes', amount: 340, reason: 'Divergência sobre taxa de deslocamento para condomínio afastado', date: getRelativeIsoDate(-4), status: 'aberta' },
  { id: 'disp-02', bookingCode: INITIAL_BOOKINGS[11].code, clientName: 'Daniela Azevedo', chefName: 'Beatriz Nogueira', amount: 180, reason: 'Reagendamento de brunch com menos de 24h', date: getRelativeIsoDate(-9), status: 'mediacao' },
  { id: 'disp-03', bookingCode: INITIAL_BOOKINGS[12].code, clientName: 'Roberto Silveira', chefName: 'Antônio Figueiredo', amount: 120, reason: 'Ajuste de insumos comprados em duplicidade', date: getRelativeIsoDate(-18), status: 'resolvida' },
  ...GENERATED_DISPUTES,
];

const CHEF1_CONCLUDED_CENTS = INITIAL_BOOKINGS.filter(
  (b) => b.chefId === 'chef-1' && b.status === 'concluido'
).reduce((acc, b) => acc + b.chefNetPayoutCents, 0);

const CHEF1_PENDING_CENTS = INITIAL_BOOKINGS.filter(
  (b) =>
    b.chefId === 'chef-1' &&
    b.status !== 'concluido' &&
    b.status !== 'cancelado' &&
    b.status !== 'solicitado'
).reduce((acc, b) => acc + b.chefNetPayoutCents, 0);

export const INITIAL_PRO_SETTINGS: ProSettings = {
  activeChefId: 'chef-1',
  activePlanId: 'plan-pro',
  walletBalance: fromCents(CHEF1_CONCLUDED_CENTS),
  pendingBalance: fromCents(CHEF1_PENDING_CENTS),
  acceptanceRate: 96,
  transactions: INITIAL_BOOKINGS.filter(
    (b) => b.chefId === 'chef-1' && b.paymentStatus === 'simulado_pago'
  ).map((b, idx) => ({
    id: `tx-seed-${idx + 1}`,
    title: `Evento ${b.code} · ${b.clientName}`,
    date: formatDateBR(b.date),
    amount: b.chefNetPayout,
    type: 'credito' as const,
    status: b.status === 'concluido' ? ('disponivel' as const) : ('processando' as const),
  })),
  shoppingList: [
    { id: 'shop-01', name: 'Farinha Italiana Tipo 00', quantity: '1 kg', category: 'Mercearia', estimatedCost: 34, checked: true, bookingCode: INITIAL_BOOKINGS[0].code },
    { id: 'shop-02', name: 'Burrata Fresca Artesanal', quantity: '3 unidades', category: 'Laticínios', estimatedCost: 108, checked: false, bookingCode: INITIAL_BOOKINGS[0].code },
    { id: 'shop-03', name: 'Cogumelos Porcini', quantity: '400 g', category: 'Hortifruti', estimatedCost: 96, checked: false, bookingCode: INITIAL_BOOKINGS[0].code },
    { id: 'shop-04', name: 'Queijo Mascarpone', quantity: '500 g', category: 'Laticínios', estimatedCost: 68, checked: true, bookingCode: INITIAL_BOOKINGS[0].code },
    { id: 'shop-05', name: 'Tomates Sweet Grape Orgânicos', quantity: '600 g', category: 'Hortifruti', estimatedCost: 24, checked: false, bookingCode: INITIAL_BOOKINGS[0].code },
    { id: 'shop-06', name: 'Grana Padano 24 meses', quantity: '350 g', category: 'Laticínios', estimatedCost: 89, checked: false, bookingCode: INITIAL_BOOKINGS[0].code },
  ],
};

export const BOOKING_ADDONS = [
  { id: 'addon-wine', label: 'Curadoria de Harmonização de Vinhos', price: 140, description: 'Sugestão de rótulos e serviço em taças.' },
  { id: 'addon-table', label: 'Mesa Posta & Louças', price: 180, description: 'Guardanapos, sousplats e menu impresso.' },
  { id: 'addon-waiter', label: 'Garçom Auxiliar (4h)', price: 220, description: 'Apoio dedicado para grupos maiores.' },
];

export const ALLERGY_OPTIONS = [
  'Sem Glúten',
  'Sem Lactose',
  'Vegetariano',
  'Vegano',
  'Alergia a Frutos do Mar',
  'Castanhas e Nozes',
  'Amendoim',
];

export const INITIAL_FAVORITE_ADDRESSES = [
  {
    id: 'addr-01',
    label: 'Casa (Jardins)',
    street: 'Alameda Lorena, 1420 · Apto 92',
    neighborhood: 'Jardins',
    city: 'São Paulo',
    instructions: 'Portaria 24h · interfonar 92 · elevador de serviço disponível.',
  },
  {
    id: 'addr-02',
    label: 'Espaço Gourmet (Itaim)',
    street: 'Rua Joaquim Floriano, 840 · Cobertura',
    neighborhood: 'Itaim Bibi',
    city: 'São Paulo',
    instructions: 'Estacionamento para carga/descarga no subsolo 1.',
  },
];

export const INITIAL_NOTIFICATION_PREFS = {
  bookings: true,
  proposals: true,
  payments: true,
  liveTracking: true,
  delays: true,
  support: true,
};

export const INITIAL_CONSENTS = [
  { key: 'termos_uso' as const, granted: true, version: 'v3.0-demo', recordedAt: getRelativeIsoDate(-5) },
  { key: 'politica_privacidade' as const, granted: true, version: 'v3.0-demo', recordedAt: getRelativeIsoDate(-5) },
  { key: 'localizacao_foreground' as const, granted: false, version: 'v3.0-demo', recordedAt: getRelativeIsoDate(-5) },
  { key: 'notificacoes' as const, granted: true, version: 'v3.0-demo', recordedAt: getRelativeIsoDate(-5) },
];

export const INITIAL_VERIFICATION_PROFILES = CHEFS.slice(0, 6).map((c, idx) => ({
  chefId: c.id,
  legalName: `${c.name} Gastronomia Ltda (Demo)`,
  documentType: idx % 2 === 0 ? ('CNPJ_DEMO' as const) : ('CPF_DEMO' as const),
  documentMasked: idx % 2 === 0 ? `••.•••.${120 + idx}/0001-••` : `•••.•••.${410 + idx}-••`,
  training: c.credentials[0] ?? 'Formação Gastronômica Demonstrativa',
  certifications: ['Boas Práticas de Manipulação (Demo)', ...c.verifiedDietaryTags],
  sanitaryDocStatus:
    c.approvalStatus === 'approved' ? ('revisado_demo' as const) : ('pendente_demo' as const),
  bankInfoMasked: `Banco 001 (Demo) · Ag •••1 · Conta •••${80 + idx}-${idx % 9}`,
  serviceAreaKm: 18,
  termsAcceptedAt: getRelativeIsoDate(-12),
  reviewerNote:
    c.approvalStatus === 'approved'
      ? 'Documentação demonstrativa conferida pela curadoria interna.'
      : 'Aguardando conferência documental demonstrativa.',
  reviewedBy: c.approvalStatus === 'approved' ? 'Admin Operações (Demo)' : undefined,
  reviewedAt: c.approvalStatus === 'approved' ? getRelativeIsoDate(-10) : undefined,
}));

const BASE_RECURRING_PLANS = [
  {
    id: 'rec-01',
    code: 'REC-2026-100',
    chefId: 'chef-1',
    clientName: 'Camila Duarte',
    modalityId: 'contratacao_recorrente' as const,
    menuTitle: CHEFS[0].menus[0].title,
    frequency: 'semanal' as const,
    time: '12:30',
    guests: 4,
    estimatedPerOccurrence: 740,
    status: 'ativa' as const,
    occurrences: [
      { id: 'occ-1', date: getRelativeIsoDate(7), time: '12:30', status: 'agendada' as const },
      { id: 'occ-2', date: getRelativeIsoDate(14), time: '12:30', status: 'agendada' as const },
      { id: 'occ-3', date: getRelativeIsoDate(21), time: '12:30', status: 'agendada' as const },
      { id: 'occ-4', date: getRelativeIsoDate(28), time: '12:30', status: 'agendada' as const },
    ],
    createdAt: getRelativeIsoDate(-3),
  },
];

export const INITIAL_RECURRING_PLANS = [...BASE_RECURRING_PLANS, ...GENERATED_RECURRING_PLANS];

export const INITIAL_WASTE_LOGS = [
  {
    id: 'waste-01',
    bookingCode: INITIAL_BOOKINGS[0].code,
    item: 'Ervas frescas e tomate confit',
    wastedQty: '120 g',
    estimatedLoss: 14.5,
    reason: 'Excedente natural de guarnição — aproveitado em caldo base.',
    date: getRelativeIsoDate(-2),
  },
];

export const INITIAL_AUDIT_LOGS = [
  {
    id: 'aud-01',
    timestamp: new Date().toISOString(),
    actorRole: 'admin' as const,
    adminRole: 'super_admin' as const,
    action: 'PLATFORM_BOOT',
    entityType: 'system',
    entityId: 'duchef-v3',
    summary: 'Ambiente demonstrativo DuChef V3 inicializado com travas financeiras e LGPD.',
  },
];

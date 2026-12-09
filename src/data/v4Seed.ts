import { INITIAL_PLATFORM_SETTINGS, INITIAL_USER_PROFILE } from '@/src/data/seed';
import {
  SYNTHETIC_COMPANIES,
  SYNTHETIC_EVENTS,
  SYNTHETIC_TEAMS,
} from '@/src/data/generated';
import { CHEFS } from '@/src/data/chefs';
import { getRelativeIsoDate } from '@/src/utils/dates';
import {
  AdminActionRecord,
  CompanyRecord,
  CourierRecord,
  DemoEventRecord,
  DemoStoreState,
  EventTeamRecord,
  GiftCardRecord,
  InventoryItemRecord,
  LoyaltyAccountRecord,
  MarketingCampaignRecord,
  RecipeRecord,
  SettingsVersionRecord,
  TicketMessageRecord,
  V4CartOrderRecord,
} from '@/src/types/v4';

const nowIso = new Date().toISOString();

const companies: CompanyRecord[] = SYNTHETIC_COMPANIES.map((company, index) => ({
  id: `company-v4-${index + 1}`,
  name: company.name,
  legalName: `${company.name} — CNPJ DEMO`,
  city: company.city,
  segment: ['Tecnologia', 'Financeiro', 'Saúde', 'Educação', 'Indústria'][index % 5],
  responsibleName: company.approver,
  email: `empresa${index + 1}@exemplo.com.br`,
  status: index % 11 === 0 ? 'em_analise' : index % 17 === 0 ? 'suspensa' : 'ativa',
  approvalRequired: index % 2 === 0,
  costCenters: [
    {
      id: `cc-v4-${index + 1}`,
      label: company.costCenters[0],
      monthlyLimitCents: (8000 + index * 750) * 100,
      usedCents: (1200 + index * 180) * 100,
    },
  ],
  users: [
    {
      id: `usr-v4-${index + 1}-1`,
      name: company.approver,
      email: `aprovador${index + 1}@exemplo.com.br`,
      role: 'aprovador',
    },
    {
      id: `usr-v4-${index + 1}-2`,
      name: `Solicitante Demo ${index + 1}`,
      email: `solicitante${index + 1}@exemplo.com.br`,
      role: 'solicitante',
    },
  ],
  branches: [`Unidade ${company.city}`, index % 3 === 0 ? 'Filial Centro' : 'Filial Zona Sul'],
  createdAt: getRelativeIsoDate(-(30 + index)),
  updatedAt: getRelativeIsoDate(-(index % 7)),
}));

const events: DemoEventRecord[] = SYNTHETIC_EVENTS.map((event, index) => ({
  id: `event-v4-${index + 1}`,
  code: `EVT-2026-${String(index + 1).padStart(3, '0')}`,
  kind: event.kind,
  title: `${event.kind === 'corporativo' ? 'Evento corporativo' : 'Celebração'} ${index + 1}`,
  clientName:
    index % 4 === 0
      ? INITIAL_USER_PROFILE.name
      : `Cliente Evento ${String(index + 1).padStart(2, '0')}`,
  companyId: event.kind === 'corporativo' ? companies[index % companies.length].id : undefined,
  city: event.city,
  date: getRelativeIsoDate(3 + (index % 40)),
  time: index % 2 === 0 ? '19:00' : '12:00',
  guests: event.guests,
  budgetCents: (2400 + index * 175) * 100,
  status: event.status,
  teamId: `team-v4-${(index % 30) + 1}`,
  notes: 'Evento sintético da base V4. Nenhum contrato real é gerado.',
  createdAt: getRelativeIsoDate(-(10 + (index % 20))),
  updatedAt: nowIso,
}));

const teams: EventTeamRecord[] = SYNTHETIC_TEAMS.map((team, index) => {
  const lead = CHEFS[index % CHEFS.length];
  return {
    id: `team-v4-${index + 1}`,
    eventId: `event-v4-${(index % events.length) + 1}`,
    leadChefId: lead.id,
    roles: [
      { id: `role-v4-${index}-chef`, role: 'Chef', professionalId: lead.id, professionalName: lead.name, status: 'confirmado', feeCents: lead.startingPrice * 100 },
      { id: `role-v4-${index}-garcom`, role: 'Garçom', professionalName: `Equipe de salão ${index + 1}`, status: index % 4 === 0 ? 'pendente' : 'confirmado', feeCents: 28000 },
      { id: `role-v4-${index}-aux`, role: 'Auxiliar', professionalName: `Auxiliar demo ${index + 1}`, status: 'confirmado', feeCents: 22000 },
      ...(team.roles.includes('bartender')
        ? [{ id: `role-v4-${index}-bar`, role: 'Bartender', professionalName: `Bartender demo ${index + 1}`, status: 'confirmado' as const, feeCents: 34000 }]
        : []),
    ],
    status: index % 13 === 0 ? 'formacao' : index % 17 === 0 ? 'cancelada' : 'confirmada',
    createdAt: getRelativeIsoDate(-(10 + index)),
    updatedAt: nowIso,
  };
});

const campaigns: MarketingCampaignRecord[] = [
  {
    id: 'campaign-v4-1',
    title: 'Semana do Chef em Casa',
    subtitle: 'Menus autorais com 10% OFF demonstrativo em São Paulo.',
    type: 'banner',
    status: 'ativa',
    startDate: getRelativeIsoDate(-2),
    endDate: getRelativeIsoDate(12),
    segmentCity: 'São Paulo',
    ctaLabel: 'Explorar chefs',
    route: '/client/explore',
    priority: 1,
    createdAt: getRelativeIsoDate(-4),
    updatedAt: nowIso,
  },
  {
    id: 'campaign-v4-2',
    title: 'Confraternizações corporativas',
    subtitle: 'Equipes completas para eventos de fim de ano.',
    type: 'banner',
    status: 'ativa',
    startDate: getRelativeIsoDate(-5),
    endDate: getRelativeIsoDate(20),
    segmentCity: 'Todas',
    ctaLabel: 'Montar evento',
    route: '/events?mode=company',
    priority: 2,
    createdAt: getRelativeIsoDate(-6),
    updatedAt: nowIso,
  },
  {
    id: 'campaign-v4-3',
    title: 'Churrasco de domingo',
    subtitle: 'Parrilla e acompanhamentos com preço fechado.',
    type: 'offer',
    status: 'ativa',
    startDate: getRelativeIsoDate(-1),
    endDate: getRelativeIsoDate(7),
    segmentCity: 'Rio de Janeiro',
    ctaLabel: 'Ver ofertas',
    route: '/client/explore',
    priority: 3,
    createdAt: getRelativeIsoDate(-2),
    updatedAt: nowIso,
  },
  {
    id: 'campaign-v4-4',
    title: 'Chef fixo com benefícios',
    subtitle: 'Planejamento semanal e refeições recorrentes.',
    type: 'featured',
    status: 'pausada',
    startDate: getRelativeIsoDate(-8),
    endDate: getRelativeIsoDate(14),
    segmentCity: 'Todas',
    ctaLabel: 'Conhecer planos',
    route: '/family',
    priority: 4,
    createdAt: getRelativeIsoDate(-9),
    updatedAt: nowIso,
  },
  {
    id: 'campaign-v4-5',
    title: 'Mantenha os dados seguros',
    subtitle: 'Aviso demonstrativo sobre o ambiente offline.',
    type: 'notice',
    status: 'ativa',
    startDate: getRelativeIsoDate(-10),
    endDate: getRelativeIsoDate(30),
    segmentCity: 'Todas',
    ctaLabel: 'Ver privacidade',
    route: '/client/profile',
    priority: 5,
    createdAt: getRelativeIsoDate(-10),
    updatedAt: nowIso,
  },
];

const giftCards: GiftCardRecord[] = [
  {
    id: 'gift-v4-1',
    code: 'VALE-DEMO-100',
    amountCents: 10000,
    balanceCents: 10000,
    recipientName: 'Camila Duarte',
    recipientEmail: 'camila.duarte@exemplo.com.br',
    status: 'ativo',
    expiresAt: getRelativeIsoDate(120),
    createdAt: getRelativeIsoDate(-15),
    history: [{ id: 'gh-1', date: getRelativeIsoDate(-15), description: 'Emissão demo', amountCents: 10000 }],
  },
  {
    id: 'gift-v4-2',
    code: 'VALE-DEMO-250',
    amountCents: 25000,
    balanceCents: 15000,
    recipientName: 'Mariana Costa',
    recipientEmail: 'mariana@exemplo.com.br',
    status: 'ativo',
    expiresAt: getRelativeIsoDate(90),
    createdAt: getRelativeIsoDate(-30),
    history: [
      { id: 'gh-2', date: getRelativeIsoDate(-30), description: 'Emissão demo', amountCents: 25000 },
      { id: 'gh-3', date: getRelativeIsoDate(-8), description: 'Resgate parcial', amountCents: -10000 },
    ],
  },
];

const loyalty: LoyaltyAccountRecord[] = [
  {
    id: 'loyalty-v4-1',
    ownerName: INITIAL_USER_PROFILE.name,
    points: 101,
    level: 'Prata',
    entries: [
      { id: 'le-1', date: getRelativeIsoDate(-40), points: 101, type: 'credito', reason: 'Evento concluído', reference: 'DC-2026-842' },
    ],
    updatedAt: nowIso,
  },
  {
    id: 'loyalty-v4-2',
    ownerName: 'Mariana Costa',
    points: 85,
    level: 'Prata',
    entries: [{ id: 'le-3', date: getRelativeIsoDate(-22), points: 85, type: 'credito', reason: 'Pedido concluído', reference: 'DC-2026-844' }],
    updatedAt: nowIso,
  },
];

const inventory: InventoryItemRecord[] = [
  { id: 'inv-v4-1', chefId: 'chef-1', name: 'Farinha Tipo 00', category: 'Mercearia', unit: 'kg', quantity: 8, minQuantity: 2, unitCostCents: 3400, lot: 'LOTE-DEMO-01', expiresAt: getRelativeIsoDate(60), supplier: 'Fornecedor Demo', updatedAt: nowIso },
  { id: 'inv-v4-2', chefId: 'chef-1', name: 'Burrata fresca', category: 'Laticínios', unit: 'un', quantity: 3, minQuantity: 4, unitCostCents: 3600, expiresAt: getRelativeIsoDate(4), supplier: 'Laticínios Demo', updatedAt: nowIso },
  { id: 'inv-v4-3', chefId: 'chef-1', name: 'Tomate Sweet Grape', category: 'Hortifruti', unit: 'kg', quantity: 5, minQuantity: 2, unitCostCents: 1800, expiresAt: getRelativeIsoDate(3), updatedAt: nowIso },
  { id: 'inv-v4-4', chefId: 'chef-2', name: 'Picanha maturada', category: 'Proteínas', unit: 'kg', quantity: 6, minQuantity: 3, unitCostCents: 8900, expiresAt: getRelativeIsoDate(10), updatedAt: nowIso },
  { id: 'inv-v4-5', chefId: 'chef-2', name: 'Carvão vegetal', category: 'Mercearia', unit: 'kg', quantity: 12, minQuantity: 5, unitCostCents: 2200, updatedAt: nowIso },
  { id: 'inv-v4-6', chefId: 'chef-3', name: 'Arroz para sushi', category: 'Mercearia', unit: 'kg', quantity: 4, minQuantity: 2, unitCostCents: 2900, updatedAt: nowIso },
  { id: 'inv-v4-7', chefId: 'chef-3', name: 'Salmão fresco', category: 'Proteínas', unit: 'kg', quantity: 2, minQuantity: 3, unitCostCents: 12900, expiresAt: getRelativeIsoDate(2), updatedAt: nowIso },
  { id: 'inv-v4-8', chefId: 'chef-4', name: 'Chocolate 70%', category: 'Mercearia', unit: 'kg', quantity: 3, minQuantity: 1, unitCostCents: 6700, updatedAt: nowIso },
];

const recipes: RecipeRecord[] = [
  {
    id: 'recipe-v4-1',
    chefId: 'chef-1',
    menuId: 'menu-chef-1-a',
    name: 'Tagliolini na manteiga de sálvia',
    yieldPortions: 6,
    prepMinutes: 35,
    ingredients: [
      { id: 'ri-1', name: 'Farinha Tipo 00', quantity: '500 g', unitCostCents: 1700, allergens: ['Glúten'] },
      { id: 'ri-2', name: 'Manteiga', quantity: '120 g', unitCostCents: 1400, allergens: ['Lactose'] },
      { id: 'ri-3', name: 'Sálvia fresca', quantity: '20 g', unitCostCents: 600, allergens: [] },
    ],
    steps: ['Preparar a massa fresca', 'Abrir e cortar o tagliolini', ' emulsionar na manteiga de sálvia', 'Finalizar com grana padano'],
    allergens: ['Glúten', 'Lactose'],
    notes: 'Ficha técnica demonstrativa.',
    updatedAt: nowIso,
  },
  {
    id: 'recipe-v4-2',
    chefId: 'chef-2',
    menuId: 'menu-chef-2-a',
    name: 'Picanha na brasa',
    yieldPortions: 8,
    prepMinutes: 60,
    ingredients: [
      { id: 'ri-4', name: 'Picanha', quantity: '1,6 kg', unitCostCents: 14200, allergens: [] },
      { id: 'ri-5', name: 'Sal grosso', quantity: '40 g', unitCostCents: 300, allergens: [] },
    ],
    steps: ['Temperar a peça', 'Selar na brasa', 'Descansar e fatiar'],
    allergens: [],
    updatedAt: nowIso,
  },
  {
    id: 'recipe-v4-3',
    chefId: 'chef-4',
    menuId: 'menu-chef-4-a',
    name: 'Torta de chocolate e framboesa',
    yieldPortions: 10,
    prepMinutes: 90,
    ingredients: [
      { id: 'ri-6', name: 'Chocolate 70%', quantity: '400 g', unitCostCents: 5400, allergens: ['Lactose'] },
      { id: 'ri-7', name: 'Framboesas', quantity: '250 g', unitCostCents: 3200, allergens: [] },
      { id: 'ri-8', name: 'Farinha de trigo', quantity: '200 g', unitCostCents: 900, allergens: ['Glúten'] },
    ],
    steps: ['Preparar a base', 'Derreter o chocolate', 'Montar e refrigerar'],
    allergens: ['Glúten', 'Lactose'],
    updatedAt: nowIso,
  },
];

const cartOrders: V4CartOrderRecord[] = [
  {
    id: 'cart-order-v4-1',
    code: 'PED-2026-100001',
    clientName: INITIAL_USER_PROFILE.name,
    city: INITIAL_USER_PROFILE.city,
    items: [
      { dishId: 'dish-1', name: 'Tagliolini fresco', quantity: 2, unitPriceCents: 9000 },
      { dishId: 'dish-2', name: 'Burrata cremosa', quantity: 1, unitPriceCents: 5600 },
    ],
    subtotalCents: 23600,
    deliveryFeeCents: 1500,
    serviceFeeCents: 1180,
    discountCents: 0,
    totalCents: 26280,
    fulfillmentMode: 'entrega_chef',
    paymentStatus: 'simulado_pago',
    status: 'entregue',
    notes: 'Pedido demonstrativo importado do seed V4.',
    createdAt: getRelativeIsoDate(-6),
    updatedAt: nowIso,
  },
  {
    id: 'cart-order-v4-2',
    code: 'PED-2026-100002',
    clientName: 'Mariana Costa',
    city: 'São Paulo',
    items: [{ dishId: 'dish-3', name: 'Picanha na brasa', quantity: 1, unitPriceCents: 14200 }],
    subtotalCents: 14200,
    deliveryFeeCents: 1500,
    serviceFeeCents: 710,
    discountCents: 0,
    totalCents: 16410,
    fulfillmentMode: 'entrega_chef',
    paymentStatus: 'simulado_pago',
    status: 'saiu_entrega',
    notes: 'Entrega em rota (demo).',
    createdAt: getRelativeIsoDate(-1),
    updatedAt: nowIso,
  },
  {
    id: 'cart-order-v4-3',
    code: 'PED-2026-100003',
    clientName: 'Renata Valença',
    city: 'Curitiba',
    items: [{ dishId: 'dish-4', name: 'Marmitas da semana', quantity: 5, unitPriceCents: 4200 }],
    subtotalCents: 21000,
    deliveryFeeCents: 0,
    serviceFeeCents: 1050,
    discountCents: 0,
    totalCents: 22050,
    fulfillmentMode: 'retirada',
    paymentStatus: 'pendente',
    status: 'confirmado',
    notes: 'Retirada a combinar.',
    createdAt: getRelativeIsoDate(-2),
    updatedAt: nowIso,
  },
];

const ticketMessages: TicketMessageRecord[] = [
  { id: 'tm-v4-1', ticketId: 'sup-01', authorRole: 'client', authorName: INITIAL_USER_PROFILE.name, text: 'Olá, preciso ajustar o horário da reserva demonstrativa.', internal: false, createdAt: getRelativeIsoDate(-1) },
  { id: 'tm-v4-2', ticketId: 'sup-01', authorRole: 'admin', authorName: 'Atendimento DuChef', text: 'Recebemos seu pedido. O ajuste é demonstrativo e não gera cobrança.', internal: false, createdAt: getRelativeIsoDate(-1) },
  { id: 'tm-v4-3', ticketId: 'sup-03', authorRole: 'client', authorName: 'Henrique Bastos', text: 'Preciso incluir um convidado celíaco.', internal: false, createdAt: getRelativeIsoDate(-3) },
  { id: 'tm-v4-4', ticketId: 'sup-03', authorRole: 'admin', authorName: 'Operações DuChef', text: 'Anotação interna: confirmar com o chef antes do pagamento.', internal: true, createdAt: getRelativeIsoDate(-2) },
];

const couriers: CourierRecord[] = [
  { id: 'courier-v4-1', name: 'Diego Motta', phone: '(11) 90000-1001', city: 'São Paulo', vehicle: 'moto', status: 'em_entrega', rating: 4.92, deliveries: 184, earningsCents: 128450, createdAt: getRelativeIsoDate(-120), updatedAt: nowIso },
  { id: 'courier-v4-2', name: 'Aline Rocha', phone: '(11) 90000-1002', city: 'São Paulo', vehicle: 'bicicleta', status: 'disponivel', rating: 4.88, deliveries: 96, earningsCents: 64200, createdAt: getRelativeIsoDate(-90), updatedAt: nowIso },
  { id: 'courier-v4-3', name: 'Rafael Pinto', phone: '(21) 90000-1003', city: 'Rio de Janeiro', vehicle: 'moto', status: 'disponivel', rating: 4.81, deliveries: 73, earningsCents: 51100, createdAt: getRelativeIsoDate(-70), updatedAt: nowIso },
  { id: 'courier-v4-4', name: 'Camila Freitas', phone: '(41) 90000-1004', city: 'Curitiba', vehicle: 'carro', status: 'offline', rating: 4.95, deliveries: 58, earningsCents: 43700, createdAt: getRelativeIsoDate(-55), updatedAt: nowIso },
  { id: 'courier-v4-5', name: 'Bruno Salles', phone: '(51) 90000-1005', city: 'Porto Alegre', vehicle: 'moto', status: 'disponivel', rating: 4.89, deliveries: 132, earningsCents: 90700, createdAt: getRelativeIsoDate(-100), updatedAt: nowIso },
  { id: 'courier-v4-6', name: 'Nara Coelho', phone: '(31) 90000-1006', city: 'Belo Horizonte', vehicle: 'bicicleta', status: 'disponivel', rating: 4.76, deliveries: 44, earningsCents: 28100, createdAt: getRelativeIsoDate(-40), updatedAt: nowIso },
];

const settingsVersions: SettingsVersionRecord[] = [
  {
    id: 'settings-v4-1',
    version: 1,
    createdAt: getRelativeIsoDate(-30),
    actorRole: 'super_admin',
    summary: 'Configuração inicial da plataforma demonstrativa',
    settings: { ...INITIAL_PLATFORM_SETTINGS },
  },
];

const adminActions: AdminActionRecord[] = [
  { id: 'aa-v4-1', timestamp: nowIso, actorRole: 'super_admin', action: 'SEED_LOADED', entity: 'platform', entityId: 'v4', summary: 'Base offline V4 inicializada.' },
  { id: 'aa-v4-2', timestamp: nowIso, actorRole: 'operacoes', action: 'COMPANIES_IMPORTED', entity: 'company', entityId: '25', summary: '25 empresas sintéticas carregadas.' },
];

export function createInitialV4Store(): DemoStoreState {
  return {
    version: 4,
    families: [
      {
        id: 'family-v4-1',
        ownerName: INITIAL_USER_PROFILE.name,
        label: 'Família Duarte',
        city: INITIAL_USER_PROFILE.city,
        members: [
          { id: 'fm-v4-1', name: INITIAL_USER_PROFILE.name, ageGroup: 'adulto', restrictions: ['Sem Glúten'], preferences: ['Cozinha italiana'] },
          { id: 'fm-v4-2', name: 'Rafael Duarte', ageGroup: 'adulto', restrictions: [], preferences: ['Churrasco'] },
          { id: 'fm-v4-3', name: 'Helena Duarte', ageGroup: 'crianca', restrictions: ['Sem Lactose'], preferences: ['Massas'] },
        ],
        preferences: ['Jantar em família', 'Refeições semanais'],
        createdAt: getRelativeIsoDate(-60),
        updatedAt: nowIso,
      },
      {
        id: 'family-v4-2',
        ownerName: 'Mariana Costa',
        label: 'Família Costa',
        city: 'São Paulo',
        members: [{ id: 'fm-v4-4', name: 'Mariana Costa', ageGroup: 'adulto', restrictions: [], preferences: [] }],
        preferences: ['Marmitas'],
        createdAt: getRelativeIsoDate(-40),
        updatedAt: nowIso,
      },
      {
        id: 'family-v4-3',
        ownerName: 'Henrique Bastos',
        label: 'Família Bastos',
        city: 'Rio de Janeiro',
        members: [{ id: 'fm-v4-5', name: 'Henrique Bastos', ageGroup: 'adulto', restrictions: ['Sem Glúten'], preferences: [] }],
        preferences: ['Eventos'],
        createdAt: getRelativeIsoDate(-20),
        updatedAt: nowIso,
      },
    ],
    companies,
    events,
    teams,
    campaigns,
    giftCards,
    loyalty,
    inventory,
    recipes,
    cartOrders,
    ticketMessages,
    couriers,
    deliveryAssignments: [
      { id: 'assign-v4-1', orderCode: 'PED-2026-100002', courierId: 'courier-v4-1', status: 'em_rota', pin: '4821', attempts: 0, notes: 'Entrega demonstrativa em rota.', city: 'São Paulo', assignedAt: getRelativeIsoDate(-1), updatedAt: nowIso },
      { id: 'assign-v4-2', orderCode: 'DC-2026-2041', courierId: 'courier-v4-2', status: 'pendente', pin: '7134', attempts: 0, notes: 'Aguardando aceite do entregador.', city: 'São Paulo', assignedAt: nowIso, updatedAt: nowIso },
      { id: 'assign-v4-3', orderCode: 'DC-2026-2050', courierId: 'courier-v4-3', status: 'entregue', pin: '9052', attempts: 1, notes: 'Entrega validada por PIN.', city: 'Rio de Janeiro', assignedAt: getRelativeIsoDate(-2), updatedAt: nowIso },
    ],
    exportHistory: [],
    settingsVersions,
    adminActions,
  };
}

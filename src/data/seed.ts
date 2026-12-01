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
  PlatformSettings,
  ProPlan,
  ProSettings,
  QuoteProposal,
  SupportTicket,
  UserProfile,
} from '@/src/types/duchef';
import { CHEFS } from './chefs';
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

const STATUS_CYCLE: BookingStatus[] = [
  'confirmado',
  'solicitado',
  'concluido',
  'solicitado',
  'preparo',
  'confirmado',
  'a_caminho',
  'concluido',
  'concluido',
  'concluido',
  'em_andamento',
  'confirmado',
  'solicitado',
  'concluido',
  'concluido',
  'confirmado',
  'concluido',
  'cancelado',
  'concluido',
  'confirmado',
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

// 21 realistic bookings across chefs and clients
export const INITIAL_BOOKINGS: Booking[] = CLIENT_NAMES.map((clientName, i) => {
  const chef = i < 5 ? CHEFS[i % 2] : CHEFS[i % 20];
  const menu = chef.menus[0];
  const guests = 2 + ((i * 2) % 10);
  const baseSubtotal = menu.pricePerGuest * guests;
  const ingredientsCost = i % 3 === 0 ? 0 : guests * 36;
  const addonsTotal = i % 4 === 0 ? 140 : 0;
  const platformFee = Math.round((baseSubtotal + ingredientsCost + addonsTotal) * 0.08);
  const discountAmount = i === 0 ? Math.round(baseSubtotal * 0.15) : 0;
  const status = STATUS_CYCLE[i % STATUS_CYCLE.length];
  const day = String(5 + (i % 15)).padStart(2, '0');
  return {
    id: `bk-${String(i + 1).padStart(2, '0')}`,
    code: `DC-2026-${840 + i}`,
    chefId: chef.id,
    clientName,
    serviceType: chef.services[0],
    menuId: menu.id,
    menuTitle: menu.title,
    selectedDishIds: [],
    date: status === 'concluido' ? `2026-11-${day}` : `2026-12-${day}`,
    time: i % 2 === 0 ? '20:00' : '13:00',
    guests,
    address:
      clientName === 'Camila Duarte'
        ? INITIAL_USER_PROFILE.address
        : `Rua Exemplo, ${210 + i * 15} · ${chef.neighborhood}, ${chef.city}`,
    dietaryNotes: i % 3 === 0 ? '1 convidado sem lactose.' : 'Sem restrições informadas.',
    allergies: i % 3 === 0 ? ['Sem Lactose'] : [],
    ingredientProvider: i % 3 === 0 ? 'cliente' : 'chef',
    addons: addonsTotal > 0 ? [{ id: 'addon-wine', label: 'Harmonização de Vinhos', price: 140 }] : [],
    baseSubtotal,
    ingredientsCost,
    addonsTotal,
    platformFee,
    discountAmount,
    couponCode: discountAmount > 0 ? 'DUCHEF15' : undefined,
    totalPrice: baseSubtotal + ingredientsCost + addonsTotal + platformFee - discountAmount,
    paymentMethod: i % 2 === 0 ? 'cartao_simulado' : 'pix_simulado',
    status,
    createdAt: '2026-11-28',
    reviewed: status === 'concluido' && i !== 2,
  };
});

// 10+ Commercial Quote Proposals
export const INITIAL_PROPOSALS: QuoteProposal[] = Array.from({ length: 12 }, (_, i) => {
  const chef = CHEFS[i % 10];
  const guests = 6 + (i % 10);
  const status: QuoteProposal['status'] =
    i < 3 ? 'enviada' : i < 6 ? 'solicitado' : i < 10 ? 'aceita' : 'recusada';
  return {
    id: `prop-${String(i + 1).padStart(2, '0')}`,
    code: `ORC-2026-${310 + i}`,
    chefId: chef.id,
    clientName: i < 4 ? 'Camila Duarte' : CLIENT_NAMES[3 + i],
    serviceType: chef.services[0],
    date: `2026-12-${String(8 + i).padStart(2, '0')}`,
    time: i % 2 === 0 ? '20:00' : '12:30',
    guests,
    address: INITIAL_USER_PROFILE.address,
    dietaryNotes: i % 2 === 0 ? 'Sem restrições.' : 'Incluir opção sem glúten.',
    estimatedTotal: guests * chef.startingPrice + 180,
    chefNote: `Proposta personalizada com menu "${chef.menus[0].title}" e serviço completo na cozinha.`,
    status,
    createdAt: '2026-11-29',
  };
});

// 15 Conversations
export const INITIAL_CONVERSATIONS: Conversation[] = Array.from({ length: 15 }, (_, i) => {
  const chef = CHEFS[i];
  const clientName = i < 4 ? 'Camila Duarte' : CLIENT_NAMES[3 + i];
  const menu = chef.menus[0];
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
                  proposalId: 'prop-01',
                  title: menu.title,
                  date: '12/12/2026 · 13:00',
                  guests: 10,
                  totalPrice: 1480,
                  status: 'enviada' as const,
                },
              },
            ]
          : []),
    ],
  };
});

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  { id: 'not-01', title: 'Reserva DC-2026-840 confirmada', body: 'Lorenzo Bellini confirmou seu jantar para 05/12 às 20h.', time: 'Há 18 min', read: false, audience: 'client', route: '/booking/bk-01' },
  { id: 'not-02', title: 'Orçamento recebido de Rafael Dornelles', body: 'Confira os valores da Parrilla Porteña na aba Reservas.', time: 'Há 40 min', read: false, audience: 'client', route: '/(client)/bookings' },
  { id: 'not-03', title: 'Avalie seu último evento', body: 'Conte como foi a experiência com Helena Vasconcelos.', time: 'Ontem', read: false, audience: 'client', route: '/booking/bk-03' },
  { id: 'not-04', title: 'Nova solicitação de contratação', body: 'Henrique Bastos solicitou jantar para 8 pessoas.', time: 'Há 12 min', read: false, audience: 'pro' },
  { id: 'not-05', title: 'Repasse liberado na carteira', body: 'R$ 1.840,00 disponível para saque demonstrativo.', time: 'Há 2h', read: true, audience: 'pro' },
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
    commissionRate: 9,
    badge: 'Recomendado',
    features: ['Cardápios e fotos ilimitados', 'Lista de compras e cálculo de margem', 'Assistente gastronômico demonstrativo', 'Comissão reduzida para 9%'],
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

export const INITIAL_COUPONS: Coupon[] = [
  { code: 'DUCHEF15', description: '15% de desconto demonstrativo', discountType: 'percent', value: 15, minOrder: 400, active: true, usageCount: 142 },
  { code: 'BEMVINDO', description: '10% OFF na primeira contratação', discountType: 'percent', value: 10, minOrder: 300, active: true, usageCount: 289 },
  { code: 'VIP100', description: 'R$ 100 OFF acima de R$ 700', discountType: 'fixed', value: 100, minOrder: 700, active: true, usageCount: 64 },
  { code: 'ROMANTICO20', description: '20% OFF em jantares a dois', discountType: 'percent', value: 20, minOrder: 500, active: true, usageCount: 47 },
  { code: 'CHURRAS50', description: 'R$ 50 OFF em churrasqueiros', discountType: 'fixed', value: 50, minOrder: 600, active: true, usageCount: 83 },
  { code: 'BLACKCHEF', description: 'Cupom sazonal encerrado', discountType: 'percent', value: 25, minOrder: 1000, active: false, usageCount: 120 },
];

export const INITIAL_ADMIN_CLIENTS: AdminClient[] = CLIENT_NAMES.slice(0, 15).map((name, i) => ({
  id: `cli-${String(i + 1).padStart(2, '0')}`,
  name: i === 0 ? 'Camila Duarte' : name === 'Camila Duarte' ? `Luciana Prado ${i}` : name,
  email: `cliente${i + 1}@exemplo.com.br`,
  city: i % 4 === 0 ? 'Rio de Janeiro' : 'São Paulo',
  joinedAt: `2026-0${1 + (i % 9)}-${String(10 + i).padStart(2, '0')}`,
  bookingsCount: 1 + (i % 6),
  totalSpent: 950 + i * 620,
  status: i === 13 ? 'inativo' : 'ativo',
}));

export const INITIAL_PAYOUTS: AdminPayout[] = [
  { id: 'pay-01', chefId: 'chef-1', chefName: 'Lorenzo Bellini', bookingCode: 'DC-2026-842', grossAmount: 1980, commissionAmount: 178, netAmount: 1802, date: '2026-11-28', status: 'pago' },
  { id: 'pay-02', chefId: 'chef-2', chefName: 'Rafael Dornelles', bookingCode: 'DC-2026-843', grossAmount: 2150, commissionAmount: 194, netAmount: 1956, date: '2026-11-29', status: 'pendente' },
  { id: 'pay-03', chefId: 'chef-3', chefName: 'Helena Vasconcelos', bookingCode: 'DC-2026-847', grossAmount: 1420, commissionAmount: 128, netAmount: 1292, date: '2026-11-30', status: 'pendente' },
  { id: 'pay-04', chefId: 'chef-4', chefName: 'Kenji Takahashi', bookingCode: 'DC-2026-848', grossAmount: 2480, commissionAmount: 223, netAmount: 2257, date: '2026-11-26', status: 'pago' },
  { id: 'pay-05', chefId: 'chef-9', chefName: 'Giulia Ferretti', bookingCode: 'DC-2026-849', grossAmount: 960, commissionAmount: 86, netAmount: 874, date: '2026-11-24', status: 'pago' },
  { id: 'pay-06', chefId: 'chef-20', chefName: 'Eduardo Peixoto', bookingCode: 'DC-2026-851', grossAmount: 1680, commissionAmount: 151, netAmount: 1529, date: '2026-11-30', status: 'pendente' },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  { id: 'sup-01', requester: 'Camila Duarte', role: 'Cliente', subject: 'Dúvida sobre troca de horário da reserva DC-2026-840', priority: 'media', date: '2026-11-30', status: 'aberto' },
  { id: 'sup-02', requester: 'Lorenzo Bellini', role: 'Chef', subject: 'Atualização de dados bancários demonstrativos', priority: 'baixa', date: '2026-11-29', status: 'respondido' },
  { id: 'sup-03', requester: 'Henrique Bastos', role: 'Cliente', subject: 'Inclusão de convidado celíaco de última hora', priority: 'alta', date: '2026-11-28', status: 'aberto' },
  { id: 'sup-04', requester: 'Rafael Dornelles', role: 'Chef', subject: 'Solicitação de aumento de raio de atendimento para 12 km', priority: 'baixa', date: '2026-11-25', status: 'fechado' },
  { id: 'sup-05', requester: 'Mariana Costa', role: 'Cliente', subject: 'Comprovante de reserva para reembolso corporativo', priority: 'media', date: '2026-11-24', status: 'respondido' },
];

export const INITIAL_REPORTS: AdminReport[] = [
  { id: 'rep-01', reporter: 'Marcelo Tavares', target: 'Avaliação #rev-29', reason: 'Revisão de comentário duplicado', severity: 'baixa', date: '2026-11-28', status: 'aberto' },
  { id: 'rep-02', reporter: 'Tiago Mendes', target: 'Reserva DC-2026-801', reason: 'Alteração de endereço sem aviso prévio', severity: 'media', date: '2026-11-25', status: 'em_analise' },
  { id: 'rep-03', reporter: 'Sistema Demo', target: 'Cadastro #994', reason: 'Documento sanitário ilegível enviado no cadastro', severity: 'alta', date: '2026-11-24', status: 'aberto' },
  { id: 'rep-04', reporter: 'Fernanda Lemos', target: 'Chat #conv-07', reason: 'Dúvida sobre política de cancelamento', severity: 'baixa', date: '2026-11-18', status: 'resolvido' },
];

export const INITIAL_DISPUTES: AdminDispute[] = [
  { id: 'disp-01', bookingCode: 'DC-2026-798', clientName: 'Vitor Hugo', chefName: 'Rodrigo Lopes', amount: 340, reason: 'Divergência sobre taxa de deslocamento para condomínio afastado', date: '2026-11-26', status: 'aberta' },
  { id: 'disp-02', bookingCode: 'DC-2026-784', clientName: 'Daniela Azevedo', chefName: 'Beatriz Nogueira', amount: 180, reason: 'Reagendamento de brunch com menos de 24h', date: '2026-11-21', status: 'mediacao' },
  { id: 'disp-03', bookingCode: 'DC-2026-762', clientName: 'Roberto Silveira', chefName: 'Antônio Figueiredo', amount: 120, reason: 'Ajuste de insumos comprados em duplicidade', date: '2026-11-10', status: 'resolvida' },
];

export const INITIAL_PRO_SETTINGS: ProSettings = {
  activeChefId: 'chef-1',
  activePlanId: 'plan-pro',
  walletBalance: 6480,
  pendingBalance: 2368,
  acceptanceRate: 96,
  transactions: [
    { id: 'tx-01', title: 'Evento DC-2026-849 · Eduardo Almeida', date: '18/11/2026', amount: 1995, type: 'credito', status: 'disponivel' },
    { id: 'tx-02', title: 'Evento DC-2026-794 · Mariana Costa', date: '12/11/2026', amount: 1420, type: 'credito', status: 'disponivel' },
    { id: 'tx-03', title: 'Assinatura DuChef Pro (Demo)', date: '05/11/2026', amount: -149, type: 'assinatura', status: 'concluido' },
    { id: 'tx-04', title: 'Saque simulado Itaú ••4821', date: '02/11/2026', amount: -3200, type: 'saque', status: 'concluido' },
  ],
  shoppingList: [
    { id: 'shop-01', name: 'Farinha Italiana Tipo 00', quantity: '1 kg', category: 'Mercearia', estimatedCost: 34, checked: true, bookingCode: 'DC-2026-840' },
    { id: 'shop-02', name: 'Burrata Fresca Artesanal', quantity: '3 unidades', category: 'Laticínios', estimatedCost: 108, checked: false, bookingCode: 'DC-2026-840' },
    { id: 'shop-03', name: 'Cogumelos Porcini', quantity: '400 g', category: 'Hortifruti', estimatedCost: 96, checked: false, bookingCode: 'DC-2026-840' },
    { id: 'shop-04', name: 'Queijo Mascarpone', quantity: '500 g', category: 'Laticínios', estimatedCost: 68, checked: true, bookingCode: 'DC-2026-840' },
    { id: 'shop-05', name: 'Tomates Sweet Grape Orgânicos', quantity: '600 g', category: 'Hortifruti', estimatedCost: 24, checked: false, bookingCode: 'DC-2026-840' },
    { id: 'shop-06', name: 'Grana Padano 24 meses', quantity: '350 g', category: 'Laticínios', estimatedCost: 89, checked: false, bookingCode: 'DC-2026-840' },
  ],
};

export const INITIAL_PLATFORM_SETTINGS: PlatformSettings = {
  commissionPercent: 10,
  autoApproveDemo: false,
  maintenanceMode: false,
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

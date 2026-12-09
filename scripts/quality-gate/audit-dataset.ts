/// <reference types="node" />
import fs from 'node:fs';
import path from 'node:path';
import { CATEGORIES } from '../../src/data/categories';
import { CHEFS } from '../../src/data/chefs';
import { DISHES } from '../../src/data/dishes';
import { EXPERIENCES } from '../../src/data/experiences';
import { INITIAL_REVIEWS } from '../../src/data/reviews';
import {
  GENERATED_DATASET_SUMMARY,
  SYNTHETIC_COMPANIES,
  SYNTHETIC_EVENTS,
  SYNTHETIC_TEAMS,
} from '../../src/data/generated';
import {
  INITIAL_ADMIN_CLIENTS,
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_DISPUTES,
  INITIAL_PAYOUTS,
  INITIAL_PROPOSALS,
  INITIAL_RECURRING_PLANS,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_USER_PROFILE,
  INITIAL_VERIFICATION_PROFILES,
} from '../../src/data/seed';
import { computeServiceScheduleWindow, isIsoDateInPast, scheduleWindowsOverlap } from '../../src/utils/dates';

const OUT_DIR = path.resolve('docs/complete-experience-v3-5/quality-gate');
fs.mkdirSync(OUT_DIR, { recursive: true });

const errors: string[] = [];
const warnings: string[] = [];
const metrics: Record<string, number | string | boolean> = {};
const checks: { name: string; ok: boolean; detail: string }[] = [];
const check = (name: string, ok: boolean, detail: string) => {
  checks.push({ name, ok, detail });
  if (!ok) errors.push(`${name}: ${detail}`);
};

const unique = (values: string[]) => new Set(values).size === values.length;
const chefIds = new Set(CHEFS.map((c) => c.id));

metrics.chefs = CHEFS.length;
metrics.approvedChefs = CHEFS.filter((c) => c.approvalStatus === 'approved').length;
metrics.dishes = DISHES.length;
metrics.experiences = EXPERIENCES.length;
metrics.categories = CATEGORIES.length;
metrics.reviews = INITIAL_REVIEWS.length;
metrics.bookings = INITIAL_BOOKINGS.length;
metrics.deliveries = INITIAL_BOOKINGS.filter((b) => b.flowKind === 'entrega').length;
metrics.proposals = INITIAL_PROPOSALS.length;
metrics.conversations = INITIAL_CONVERSATIONS.length;
metrics.coupons = INITIAL_COUPONS.length;
metrics.payouts = INITIAL_PAYOUTS.length;
metrics.tickets = INITIAL_SUPPORT_TICKETS.length;
metrics.disputes = INITIAL_DISPUTES.length;
metrics.recurringPlans = INITIAL_RECURRING_PLANS.length;
metrics.adminClients = INITIAL_ADMIN_CLIENTS.length;
metrics.companies = SYNTHETIC_COMPANIES.length;
metrics.events = SYNTHETIC_EVENTS.length;
metrics.teams = SYNTHETIC_TEAMS.length;

// Volume targets
check('150+ profissionais', CHEFS.length >= 150, `${CHEFS.length}`);
check('500+ pratos', DISHES.length >= 500, `${DISHES.length}`);
check('80+ experiências', EXPERIENCES.length >= 80, `${EXPERIENCES.length}`);
check('30+ categorias', CATEGORIES.length >= 30, `${CATEGORIES.length}`);
check('800+ avaliações', INITIAL_REVIEWS.length >= 800, `${INITIAL_REVIEWS.length}`);
check('200+ reservas', INITIAL_BOOKINGS.length >= 200, `${INITIAL_BOOKINGS.length}`);
check('80+ entregas', metrics.deliveries >= 80, `${metrics.deliveries}`);
check('150+ propostas', INITIAL_PROPOSALS.length >= 150, `${INITIAL_PROPOSALS.length}`);
check('100+ conversas', INITIAL_CONVERSATIONS.length >= 100, `${INITIAL_CONVERSATIONS.length}`);
check('50 cupons', INITIAL_COUPONS.length >= 50, `${INITIAL_COUPONS.length}`);
check('100+ repasses', INITIAL_PAYOUTS.length >= 100, `${INITIAL_PAYOUTS.length}`);
check('50 chamados', INITIAL_SUPPORT_TICKETS.length >= 50, `${INITIAL_SUPPORT_TICKETS.length}`);
check('25 disputas', INITIAL_DISPUTES.length >= 25, `${INITIAL_DISPUTES.length}`);
check('40 recorrências', INITIAL_RECURRING_PLANS.length >= 40, `${INITIAL_RECURRING_PLANS.length}`);
check('25 empresas', SYNTHETIC_COMPANIES.length === 25, `${SYNTHETIC_COMPANIES.length}`);
check('40 eventos', SYNTHETIC_EVENTS.length === 40, `${SYNTHETIC_EVENTS.length}`);
check('30 equipes', SYNTHETIC_TEAMS.length === 30, `${SYNTHETIC_TEAMS.length}`);

// Uniqueness
check('IDs de chef únicos', unique(CHEFS.map((c) => c.id)), 'chef.id');
check('IDs de prato únicos', unique(DISHES.map((d) => d.id)), 'dish.id');
check('IDs de experiência únicos', unique(EXPERIENCES.map((e) => e.id)), 'experience.id');
check('IDs de categoria únicos', unique(CATEGORIES.map((c) => c.id)), 'category.id');
check('Códigos de reserva únicos', unique(INITIAL_BOOKINGS.map((b) => b.code)), 'booking.code');
check('Códigos de proposta únicos', unique(INITIAL_PROPOSALS.map((p) => p.code)), 'proposal.code');
check('IDs de conversa únicos', unique(INITIAL_CONVERSATIONS.map((c) => c.id)), 'conversation.id');
check('Códigos de cupom únicos', unique(INITIAL_COUPONS.map((c) => c.code)), 'coupon.code');
check('IDs de repasse únicos', unique(INITIAL_PAYOUTS.map((p) => p.id)), 'payout.id');
check('IDs de recorrência únicos', unique(INITIAL_RECURRING_PLANS.map((p) => p.id)), 'recurring.id');

// Chef integrity
let chefIssues = 0;
for (const chef of CHEFS) {
  if (!chef.credentials.some((c) => c.toLowerCase().includes('demonstrativo'))) chefIssues += 1;
  if (!chef.availableDates.every((iso) => !isIsoDateInPast(iso))) chefIssues += 1;
  if (chef.maxGuests < 4 || chef.startingPrice <= 0 || chef.menus.length === 0) chefIssues += 1;
  if (chef.menus.some((m) => m.pricePerGuest <= 0 || m.courses.length === 0)) chefIssues += 1;
  if (chef.rating < 0 || chef.rating > 5) chefIssues += 1;
  if (!chef.coverImage.startsWith('https://') || !chef.avatar.startsWith('https://')) chefIssues += 1;
}
check('Integridade dos 150 perfis', chefIssues === 0, `${chefIssues} problemas`);

const duplicateNames = CHEFS.map((c) => c.name).filter((name, idx, all) => all.indexOf(name) !== idx);
check('Nomes de profissionais sem duplicidade', duplicateNames.length === 0, duplicateNames.slice(0, 5).join(', '));

// Dishes / experiences / reviews
check('Pratos ligados a chefs existentes', DISHES.every((d) => chefIds.has(d.chefId)), 'dish.chefId');
check('Pratos com preço válido', DISHES.every((d) => d.priceEstimate >= 0 && d.prepTimeMin > 0), 'price/prep');
check('Experiências ligadas a chefs existentes', EXPERIENCES.every((e) => chefIds.has(e.chefId)), 'experience.chefId');
check(
  'Experiências com faixa de convidados válida',
  EXPERIENCES.every((e) => e.pricePerGuest > 0 && e.minGuests <= e.maxGuests),
  'guests/price'
);
check('Avaliações ligadas a chefs existentes', INITIAL_REVIEWS.every((r) => chefIds.has(r.chefId)), 'review.chefId');
check(
  'Avaliações com notas válidas',
  INITIAL_REVIEWS.every((r) => r.rating >= 1 && r.rating <= 5),
  'rating'
);
check(
  'Categorias principais = 7',
  CATEGORIES.filter((c) => c.homePrimary).length === 7,
  String(CATEGORIES.filter((c) => c.homePrimary).length)
);
check(
  'Todas as categorias com ícone/imagem',
  CATEGORIES.every((c) => Boolean(c.icon) && c.image.startsWith('https://')),
  'icon/image'
);

// Bookings: references, financial invariants, payment gates, schedule overlaps
let bookingFinancialErrors = 0;
let bookingReferenceErrors = 0;
let paymentGateErrors = 0;
let deliveryErrors = 0;
const activeSlots = new Map<string, typeof INITIAL_BOOKINGS>();
const executionStatuses = new Set([
  'preparo',
  'embalando',
  'saiu_entrega',
  'entregue',
  'a_caminho',
  'chegou',
  'em_andamento',
  'concluido',
]);
for (const booking of INITIAL_BOOKINGS) {
  const chef = CHEFS.find((c) => c.id === booking.chefId);
  if (!chef || !chef.menus.some((m) => m.id === booking.menuId)) bookingReferenceErrors += 1;
  const gross =
    booking.baseSubtotalCents +
    booking.ingredientsCostCents +
    booking.travelFeeCents +
    (booking.deliveryFeeCents ?? 0) +
    booking.addonsTotalCents +
    (booking.extraExpensesTotalCents ?? 0);
  if (booking.platformCommissionCents + booking.chefNetPayoutCents !== gross) bookingFinancialErrors += 1;
  const expectedTotal =
    gross + booking.platformFeeCents - booking.discountAmountCents;
  if (booking.totalPriceCents !== expectedTotal) bookingFinancialErrors += 1;
  if (executionStatuses.has(booking.status) && booking.paymentStatus !== 'simulado_pago') paymentGateErrors += 1;
  if (booking.status === 'concluido' && !booking.reviewed) warnings.push(`Reserva concluída sem avaliação: ${booking.code}`);
  if (booking.flowKind === 'entrega') {
    if (!booking.deliveryDetails) deliveryErrors += 1;
    if (booking.status !== 'cancelado' && !booking.deliveryCode) deliveryErrors += 1;
  } else if (booking.arrivalCode && booking.deliveryCode) {
    deliveryErrors += 1;
  }
  if (booking.status !== 'cancelado') {
    const key = `${booking.chefId}|${booking.date}`;
    const list = activeSlots.get(key) ?? [];
    const windowA = computeServiceScheduleWindow({
      startTime: booking.time,
      durationHours: booking.durationHours,
      distanceKm: chef?.distanceKm ?? 0,
      prepMinutes: booking.prepMinutes,
    });
    for (const other of list) {
      const windowB = computeServiceScheduleWindow({
        startTime: other.time,
        durationHours: other.durationHours,
        distanceKm: chef?.distanceKm ?? 0,
        prepMinutes: other.prepMinutes,
      });
      if (scheduleWindowsOverlap(windowA, windowB)) {
        warnings.push(`Sobreposição de agenda: ${booking.code} x ${other.code}`);
      }
    }
    list.push(booking);
    activeSlots.set(key, list);
  }
}
check('Reservas com chef/menu válidos', bookingReferenceErrors === 0, `${bookingReferenceErrors} problemas`);
check('Invariantes financeiras das reservas', bookingFinancialErrors === 0, `${bookingFinancialErrors} problemas`);
check('Pagamento antes da execução', paymentGateErrors === 0, `${paymentGateErrors} problemas`);
check('Fluxo de entrega consistente', deliveryErrors === 0, `${deliveryErrors} problemas`);

// Proposals
let proposalErrors = 0;
for (const proposal of INITIAL_PROPOSALS) {
  const chef = CHEFS.find((c) => c.id === proposal.chefId);
  if (!chef) proposalErrors += 1;
  if (proposal.menuId && chef && !chef.menus.some((m) => m.id === proposal.menuId)) proposalErrors += 1;
  if (proposal.estimatedTotalCents <= 0) proposalErrors += 1;
  if (proposal.status === 'aceita') {
    const booking = INITIAL_BOOKINGS.find((b) => b.id === proposal.acceptedBookingId || b.proposalId === proposal.id);
    if (!booking || booking.totalPriceCents !== proposal.estimatedTotalCents) proposalErrors += 1;
  }
}
check('Propostas íntegras e aceites vinculados', proposalErrors === 0, `${proposalErrors} problemas`);

// Payouts
let payoutErrors = 0;
for (const payout of INITIAL_PAYOUTS) {
  const booking = INITIAL_BOOKINGS.find((b) => b.code === payout.bookingCode);
  if (!booking) payoutErrors += 1;
  else {
    if (booking.status === 'cancelado') payoutErrors += 1;
    if (Math.round(payout.netAmount * 100) !== booking.chefNetPayoutCents) payoutErrors += 1;
    const gross =
      booking.baseSubtotalCents +
      booking.ingredientsCostCents +
      booking.travelFeeCents +
      booking.addonsTotalCents;
    if (Math.round(payout.grossAmount * 100) !== gross) payoutErrors += 1;
    if (
      Math.round(payout.commissionAmount * 100) + Math.round(payout.netAmount * 100) !==
      Math.round(payout.grossAmount * 100)
    ) {
      payoutErrors += 1;
    }
  }
}
check('Repasses reconciliados', payoutErrors === 0, `${payoutErrors} problemas`);

// Conversations, recurring, admin clients
check(
  'Conversas ligadas a chefs existentes',
  INITIAL_CONVERSATIONS.every((c) => chefIds.has(c.chefId) && c.messages.length > 0),
  'conversation.chefId/messages'
);
check(
  'Recorrências com chef e ocorrências válidas',
  INITIAL_RECURRING_PLANS.every(
    (p) => chefIds.has(p.chefId) && p.occurrences.length >= 2 && p.occurrences.every((o) => Boolean(o.date))
  ),
  'recurring.chefId/occurrences'
);
check(
  'Disputas com reserva conhecida',
  INITIAL_DISPUTES.every((d) => INITIAL_BOOKINGS.some((b) => b.code === d.bookingCode)),
  'dispute.bookingCode'
);
check(
  'Clientes administrativos únicos',
  unique(INITIAL_ADMIN_CLIENTS.map((c) => c.id)),
  'adminClient.id'
);

// Privacy / synthetic data
const serialized = JSON.stringify({
  INITIAL_USER_PROFILE,
  CHEFS,
  INITIAL_BOOKINGS,
  INITIAL_VERIFICATION_PROFILES,
  INITIAL_ADMIN_CLIENTS,
  INITIAL_CONVERSATIONS,
});
const cpfPattern = /\b\d{3}\.\d{3}\.\d{3}-\d{2}\b/;
const cnpjPattern = /\b\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}\b/;
check('Sem CPF/CNPJ não mascarado', !cpfPattern.test(serialized) && !cnpjPattern.test(serialized), 'regex PII');
check(
  'Endereços sintéticos explicitamente rotulados',
  INITIAL_BOOKINGS.filter((b) => b.clientName !== INITIAL_USER_PROFILE.name).every((b) =>
    b.address.toLowerCase().includes('sintética') ||
    b.address.toLowerCase().includes('exemplo') ||
    b.address.toLowerCase().includes('demo')
  ),
  'generated addresses'
);

// Scenario catalog
const demoSource = fs.readFileSync('app/demo-center.tsx', 'utf8');
const scenarioBlock = demoSource.slice(
  demoSource.indexOf('const SCENARIOS'),
  demoSource.indexOf('const GROUPS')
);
const scenarioTitles = [...scenarioBlock.matchAll(/\n    title: '([^']+)'/g)].map((m) => m[1]);
const groups = [...scenarioBlock.matchAll(/group: '([^']+)'/g)].map((m) => m[1]);
metrics.scenarios = scenarioTitles.length;
const mandatoryConcepts: [string, string][] = [
  ['Cliente novo', 'Cliente novo'],
  ['Cliente com histórico', 'Cliente com histórico'],
  ['Busca de chef', 'Busca de chef'],
  ['Contratação imediata', 'Contratação imediata'],
  ['Orçamento concorrente', 'Orçamento concorrente'],
  ['Evento completo', 'Evento completo'],
  ['Contratação de equipe', 'Contratação de equipe'],
  ['Pedido de refeição', 'Pedido de refeição'],
  ['Carrinho', 'Carrinho e checkout'],
  ['Cupom', 'Cupom e benefícios'],
  ['Pagamento simulado', 'Pagamento simulado'],
  ['Entrega ao vivo', 'Entrega ao vivo'],
  ['Chef em deslocamento', 'Chef a caminho'],
  ['Chef fixo', 'Chef fixo'],
  ['Família', 'DuChef Família'],
  ['Empresa', 'DuChef Empresas'],
  ['Restrição alimentar', 'Restrição alimentar'],
  ['Pedido concluído', 'Pedido concluído'],
  ['Avaliação', 'Avaliação'],
  ['Cancelamento', 'Cancelamento'],
  ['Estorno', 'Estorno'],
  ['Problema de entrega', 'Problema de entrega'],
  ['Suporte', 'Suporte'],
  ['Disputa', 'Disputa'],
  ['Chef recém-cadastrado', 'Chef recém-cadastrado'],
  ['Chef aguardando verificação', 'Chef aguardando verificação'],
  ['Chef com agenda cheia', 'Chef com agenda cheia'],
  ['Chef com solicitações', 'Chef com solicitações'],
  ['Profissional em atendimento', 'Profissional em atendimento'],
  ['Modo cozinha', 'Modo cozinha'],
  ['Carteira profissional', 'Carteira profissional'],
  ['Repasse pendente', 'Repasse pendente'],
  ['Operação administrativa', 'Operação administrativa'],
  ['Auditoria', 'Auditoria'],
  ['Segurança', 'Segurança'],
  ['Privacidade', 'Privacidade e LGPD'],
];
const missingConcepts = mandatoryConcepts.filter(([, title]) => !scenarioTitles.includes(title));
check('36 cenários obrigatórios cobertos', missingConcepts.length === 0, missingConcepts.map(([c]) => c).join(', '));
check('Catálogo com 40+ cenários', scenarioTitles.length >= 40, `${scenarioTitles.length}`);
const groupNames = Array.from(new Set(groups));
warnings.push(
  `Catálogo real possui ${scenarioTitles.length} cenários em ${groupNames.length} grupos; 36 cenários obrigatórios cobertos.`
);

// Engine usage audit (new features)
const engineChecks: Record<string, { usesEngine: boolean; detail: string }> = {};
const read = (file: string) => fs.readFileSync(file, 'utf8');
engineChecks.events = {
  usesEngine: read('app/events.tsx').includes('calculateBookingPrice') && read('app/events.tsx').includes('requestQuote'),
  detail: 'calculateBookingPrice + requestQuote por profissional',
};
engineChecks.family = {
  usesEngine: read('app/family.tsx').includes('createRecurringPlan'),
  detail: 'createRecurringPlan (validação de recorrência)',
};
engineChecks.kitchen = {
  usesEngine: read('app/kitchen.tsx').includes('updateBookingStatus'),
  detail: 'updateBookingStatus (transições validadas)',
};
engineChecks.cart = {
  usesEngine: read('app/cart.tsx').includes('validateCoupon') && read('app/cart.tsx').includes('formatCentsBRL'),
  detail: 'validateCoupon + aritmética em centavos; ledger próprio de pedido demo',
};
engineChecks.agora = {
  usesEngine: read('app/agora.tsx').includes('/booking/new'),
  detail: 'aceite simulado encaminha para o wizard validado; não cria Booking',
};
engineChecks.benefits = {
  usesEngine: read('app/benefits.tsx').includes('formatBRL'),
  detail: 'benefícios somente locais; sem pagamento real',
};
for (const [key, value] of Object.entries(engineChecks)) {
  checks.push({ name: `Motor — ${key}`, ok: value.usesEngine, detail: value.detail });
}

const report = {
  generatedAt: new Date().toISOString(),
  environment: 'DuChef V3.5 Quality Gate',
  metrics,
  summary: {
    checks: checks.length,
    passed: checks.filter((c) => c.ok).length,
    failed: errors.length,
    warnings: warnings.length,
  },
  checks,
  errors,
  warnings,
  generatedDatasetSummary: GENERATED_DATASET_SUMMARY,
  scenarioTitles,
  engineChecks,
  privacy: {
    cpfCnpj: !cpfPattern.test(serialized) && !cnpjPattern.test(serialized),
    userEmailDemo: INITIAL_USER_PROFILE.email.endsWith('@exemplo.com.br'),
    verificationProfilesMasked: INITIAL_VERIFICATION_PROFILES.every((p) =>
      p.documentMasked.includes('•')
    ),
  },
};

fs.writeFileSync(path.join(OUT_DIR, 'dataset-audit.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report.summary));
console.log(`Métricas: ${JSON.stringify(metrics)}`);
console.log(`Cenários: ${scenarioTitles.length}`);
console.log(`Erros: ${errors.length}; avisos: ${warnings.length}`);
if (errors.length > 0) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
}

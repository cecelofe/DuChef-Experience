import { Platform } from 'react-native';
import { Chef, Category, Booking, QuoteProposal, Conversation, Coupon, AdminPayout, SupportTicket, AdminDispute, RecurringPlan, PlatformSettings, UserProfile, Review } from '@/src/types/duchef';
import { DemoStoreState } from '@/src/types/v4';

/**
 * Offline export/migration tooling. It only reads local demo state and produces
 * JSON/CSV/SQL text. No database, API or external service is ever contacted.
 */

export const SCHEMA_VERSION = '4.0.0-demo';

export interface ExportSource {
  store: DemoStoreState;
  chefs: Chef[];
  categories: Category[];
  dishes: { id: string; chefId: string; categoryId: string; name: string; priceEstimate: number }[];
  bookings: Booking[];
  proposals: QuoteProposal[];
  conversations: Conversation[];
  coupons: Coupon[];
  payouts: AdminPayout[];
  supportTickets: SupportTicket[];
  disputes: AdminDispute[];
  recurringPlans: RecurringPlan[];
  reviews: Review[];
  settings: PlatformSettings;
  userProfile: UserProfile;
}

export interface DemoExportBundle {
  metadata: {
    app: 'DuChef';
    version: string;
    schemaVersion: string;
    exportedAt: string;
    environment: 'offline-demo';
    databaseConnected: false;
    warnings: string[];
  };
  idMap: Record<string, string>;
  counts: Record<string, number>;
  collections: Record<string, Record<string, unknown>[]>;
}

/** Deterministic UUID-shaped identifier derived from a stable local id. */
export function stableUuid(namespace: string, id: string): string {
  const input = `${namespace}:${id}`;
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i += 1) {
    const code = input.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ code, 0x85ebca6b) >>> 0;
  }
  const hex = [h1, h2]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('')
    .padEnd(32, '0')
    .slice(0, 32);
  const variant = ((parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16).padStart(2, '0');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(18, 20)}-${hex.slice(20, 32)}`;
}

function checksum(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

function uuid(namespace: string, id: string, map: Record<string, string>): string {
  const key = `${namespace}:${id}`;
  if (!map[key]) map[key] = stableUuid(namespace, id);
  return map[key];
}

export function buildDemoExport(source: ExportSource): DemoExportBundle {
  const idMap: Record<string, string> = {};
  const collections: Record<string, Record<string, unknown>[]> = {};

  collections.profiles = [
    {
      id: uuid('profile', source.userProfile.email, idMap),
      legacy_id: 'active-client',
      name: source.userProfile.name,
      email: source.userProfile.email,
      phone: source.userProfile.phone,
      city: source.userProfile.city,
      neighborhood: source.userProfile.neighborhood,
      role: 'client',
    },
  ];

  const categoryUuidById = new Map(
    source.categories.map((category) => [category.id, stableUuid('category', category.id)])
  );

  collections.categories = source.categories.map((category) => ({
    id: categoryUuidById.get(category.id)!,
    legacy_id: category.id,
    name: category.name,
    short_name: category.shortName,
    icon: category.icon,
    active: category.active,
    home_primary: category.homePrimary,
  }));

  collections.chefs = source.chefs.map((chef) => ({
    id: uuid('chef', chef.id, idMap),
    legacy_id: chef.id,
    name: chef.name,
    specialty: chef.specialty,
    city: chef.city,
    neighborhood: chef.neighborhood,
    approval_status: chef.approvalStatus,
    demo_curated: chef.demoCurated,
    rating: chef.rating,
    review_count: chef.reviewCount,
    starting_price_cents: Math.round(chef.startingPrice * 100),
    max_guests: chef.maxGuests,
    distance_km: chef.distanceKm,
  }));

  collections.dishes = source.dishes.map((dish) => ({
    id: uuid('dish', dish.id, idMap),
    legacy_id: dish.id,
    chef_id: uuid('chef', dish.chefId, idMap),
    category_id: categoryUuidById.get(dish.categoryId) ?? null,
    name: dish.name,
    price_estimate_cents: Math.round(dish.priceEstimate * 100),
  }));

  collections.bookings = source.bookings.map((booking) => ({
    id: uuid('booking', booking.id, idMap),
    legacy_id: booking.id,
    code: booking.code,
    chef_id: uuid('chef', booking.chefId, idMap),
    client_name: booking.clientName,
    menu_id: null,
    status: booking.status,
    payment_status: booking.paymentStatus,
    service_date: booking.date,
    start_time: booking.time,
    end_time: booking.endTime,
    duration_hours: booking.durationHours,
    prep_minutes: booking.prepMinutes,
    travel_minutes: booking.travelMinutes,
    guests: booking.guests,
    address_snapshot: booking.address,
    dietary_notes: booking.dietaryNotes,
    allergies: booking.allergies,
    ingredient_provider: booking.ingredientProvider,
    subtotal_cents: booking.baseSubtotalCents,
    ingredients_cents: booking.ingredientsCostCents,
    travel_fee_cents: booking.travelFeeCents,
    delivery_fee_cents: booking.deliveryFeeCents ?? 0,
    addons_cents: booking.addonsTotalCents,
    extra_expenses_cents: booking.extraExpensesTotalCents ?? 0,
    tip_cents: booking.tipAmountCents ?? 0,
    platform_fee_cents: booking.platformFeeCents,
    commission_cents: booking.platformCommissionCents,
    discount_cents: booking.discountAmountCents,
    total_cents: booking.totalPriceCents,
    chef_net_cents: booking.chefNetPayoutCents,
    payment_method: booking.paymentMethod,
    created_at: `${booking.createdAt}T12:00:00.000Z`,
  }));

  collections.proposals = source.proposals.map((proposal) => ({
    id: uuid('proposal', proposal.id, idMap),
    legacy_id: proposal.id,
    code: proposal.code,
    chef_id: uuid('chef', proposal.chefId, idMap),
    client_name: proposal.clientName,
    menu_id: null,
    status: proposal.status,
    service_date: proposal.date,
    start_time: proposal.time,
    guests: proposal.guests,
    address_snapshot: proposal.address,
    dietary_notes: proposal.dietaryNotes,
    allergies: proposal.allergies,
    ingredient_provider: proposal.ingredientProvider,
    estimated_total_cents: proposal.estimatedTotalCents,
    chef_note: proposal.chefNote,
    created_at: `${proposal.createdAt}T12:00:00.000Z`,
  }));

  collections.conversations = source.conversations.map((conv) => ({
    id: uuid('conversation', conv.id, idMap),
    legacy_id: conv.id,
    chef_id: uuid('chef', conv.chefId, idMap),
    client_name: conv.clientName,
    unread_count: conv.unreadCount,
    last_updated: conv.lastUpdated,
  }));

  collections.reviews = source.reviews.map((review) => ({
    id: uuid('review', review.id, idMap),
    legacy_id: review.id,
    booking_id: review.bookingId ? uuid('booking', review.bookingId, idMap) : null,
    chef_id: uuid('chef', review.chefId, idMap),
    author_name: review.authorName,
    rating: review.rating,
    comment: review.comment,
    status: review.visible ? 'visivel' : 'oculta',
    created_at: `${review.date}T12:00:00.000Z`,
  }));

  collections.coupons = source.coupons.map((coupon) => ({
    id: uuid('coupon', coupon.code, idMap),
    code: coupon.code,
    description: coupon.description,
    discount_type: coupon.discountType,
    value: coupon.value,
    min_order_cents: Math.round(coupon.minOrder * 100),
    active: coupon.active,
    usage_count: coupon.usageCount,
  }));

  collections.payouts = source.payouts.map((payout) => ({
    id: uuid('payout', payout.id, idMap),
    legacy_id: payout.id,
    chef_id: uuid('chef', payout.chefId, idMap),
    booking_code: payout.bookingCode,
    gross_cents: Math.round(payout.grossAmount * 100),
    commission_cents: Math.round(payout.commissionAmount * 100),
    net_cents: Math.round(payout.netAmount * 100),
    status: payout.status,
    date: payout.date,
  }));

  collections.support_tickets = source.supportTickets.map((ticket) => ({
    id: uuid('ticket', ticket.id, idMap),
    legacy_id: ticket.id,
    requester_name: ticket.requester,
    requester_role: ticket.role,
    subject: ticket.subject,
    priority: ticket.priority,
    status: ticket.status,
    created_at: `${ticket.date}T12:00:00.000Z`,
  }));

  collections.disputes = source.disputes.map((dispute) => ({
    id: uuid('dispute', dispute.id, idMap),
    legacy_id: dispute.id,
    booking_code: dispute.bookingCode,
    client_name: dispute.clientName,
    chef_name: dispute.chefName,
    amount_cents: Math.round(dispute.amount * 100),
    reason: dispute.reason,
    status: dispute.status,
    created_at: `${dispute.date}T12:00:00.000Z`,
  }));

  collections.recurring_plans = source.recurringPlans.map((plan) => ({
    id: uuid('recurring_plan', plan.id, idMap),
    legacy_id: plan.id,
    code: plan.code,
    chef_id: uuid('chef', plan.chefId, idMap),
    client_name: plan.clientName,
    frequency: plan.frequency,
    start_date: plan.occurrences[0]?.date ?? plan.createdAt,
    start_time: plan.time,
    guests: plan.guests,
    estimated_per_occurrence_cents: Math.round(plan.estimatedPerOccurrence * 100),
    status: plan.status,
  }));

  collections.platform_settings = [
    {
      id: uuid('platform_settings', 'current', idMap),
      commission_percent: source.settings.commissionPercent,
      client_service_fee_percent: source.settings.clientServiceFeePercent,
      auto_approve_demo: source.settings.autoApproveDemo,
      maintenance_mode: source.settings.maintenanceMode,
      discount_funding_rule: source.settings.discountFundingRule,
    },
  ];

  collections.families = source.store.families.map((family) => ({
    id: uuid('family', family.id, idMap),
    legacy_id: family.id,
    owner_name: family.ownerName,
    label: family.label,
    city: family.city,
    preferences: family.preferences,
    created_at: family.createdAt,
    updated_at: family.updatedAt,
  }));
  collections.family_members = source.store.families.flatMap((family) =>
    family.members.map((member) => ({
      id: uuid('family_member', member.id, idMap),
      family_id: uuid('family', family.id, idMap),
      name: member.name,
      age_group: member.ageGroup,
      restrictions: member.restrictions,
      preferences: member.preferences,
    }))
  );

  collections.companies = source.store.companies.map((company) => ({
    id: uuid('company', company.id, idMap),
    legacy_id: company.id,
    name: company.name,
    legal_name: company.legalName,
    city: company.city,
    segment: company.segment,
    responsible_name: company.responsibleName,
    email: company.email,
    status: company.status,
    approval_required: company.approvalRequired,
    created_at: company.createdAt,
  }));
  collections.cost_centers = source.store.companies.flatMap((company) =>
    company.costCenters.map((center) => ({
      id: uuid('cost_center', center.id, idMap),
      company_id: uuid('company', company.id, idMap),
      label: center.label,
      monthly_limit_cents: center.monthlyLimitCents,
      used_cents: center.usedCents,
    }))
  );
  collections.company_users = source.store.companies.flatMap((company) =>
    company.users.map((user) => ({
      id: uuid('company_user', user.id, idMap),
      company_id: uuid('company', company.id, idMap),
      name: user.name,
      email: user.email,
      company_role: user.role,
    }))
  );

  collections.events = source.store.events.map((event) => ({
    id: uuid('event', event.id, idMap),
    legacy_id: event.id,
    code: event.code,
    kind: event.kind,
    title: event.title,
    client_name: event.clientName,
    company_id: event.companyId ? uuid('company', event.companyId, idMap) : null,
    city: event.city,
    event_date: event.date,
    start_time: event.time,
    guests: event.guests,
    budget_cents: event.budgetCents,
    status: event.status,
    notes: event.notes,
    created_at: event.createdAt,
  }));
  collections.event_teams = source.store.teams.map((team) => ({
    id: uuid('team', team.id, idMap),
    event_id: uuid('event', team.eventId, idMap),
    lead_chef_id: uuid('chef', team.leadChefId, idMap),
    status: team.status,
    created_at: team.createdAt,
  }));
  collections.event_team_roles = source.store.teams.flatMap((team) =>
    team.roles.map((role) => ({
      id: uuid('team_role', role.id, idMap),
      team_id: uuid('team', team.id, idMap),
      role: role.role,
      professional_name: role.professionalName,
      professional_id: role.professionalId ? uuid('chef', role.professionalId, idMap) : null,
      status: role.status,
      fee_cents: role.feeCents,
    }))
  );

  collections.campaigns = source.store.campaigns.map((campaign) => ({
    id: uuid('campaign', campaign.id, idMap),
    legacy_id: campaign.id,
    title: campaign.title,
    subtitle: campaign.subtitle,
    campaign_type: campaign.type,
    status: campaign.status,
    start_date: campaign.startDate,
    end_date: campaign.endDate,
    segment_city: campaign.segmentCity,
    cta_label: campaign.ctaLabel,
    route: campaign.route,
    priority: campaign.priority,
  }));

  collections.gift_cards = source.store.giftCards.map((card) => ({
    id: uuid('gift_card', card.id, idMap),
    legacy_id: card.id,
    code: card.code,
    amount_cents: card.amountCents,
    balance_cents: card.balanceCents,
    recipient_name: card.recipientName,
    recipient_email: card.recipientEmail,
    status: card.status,
    expires_at: card.expiresAt,
    created_at: card.createdAt,
  }));
  collections.gift_card_history = source.store.giftCards.flatMap((card) =>
    card.history.map((entry) => ({
      id: uuid('gift_history', entry.id, idMap),
      gift_card_id: uuid('gift_card', card.id, idMap),
      description: entry.description,
      amount_cents: entry.amountCents,
      created_at: `${entry.date}T12:00:00.000Z`,
    }))
  );

  collections.loyalty_accounts = source.store.loyalty.map((account) => ({
    id: uuid('loyalty', account.id, idMap),
    legacy_id: account.id,
    owner_name: account.ownerName,
    points: account.points,
    level: account.level,
    updated_at: account.updatedAt,
  }));
  collections.loyalty_entries = source.store.loyalty.flatMap((account) =>
    account.entries.map((entry) => ({
      id: uuid('loyalty_entry', entry.id, idMap),
      account_id: uuid('loyalty', account.id, idMap),
      points: entry.points,
      entry_type: entry.type,
      reason: entry.reason,
      reference: entry.reference ?? null,
      created_at: `${entry.date}T12:00:00.000Z`,
    }))
  );

  collections.inventory_items = source.store.inventory.map((item) => ({
    id: uuid('inventory', item.id, idMap),
    legacy_id: item.id,
    chef_id: uuid('chef', item.chefId, idMap),
    name: item.name,
    category: item.category,
    unit: item.unit,
    quantity: item.quantity,
    min_quantity: item.minQuantity,
    unit_cost_cents: item.unitCostCents,
    lot: item.lot ?? null,
    expires_at: item.expiresAt ?? null,
    supplier: item.supplier ?? null,
    updated_at: item.updatedAt,
  }));

  collections.recipes = source.store.recipes.map((recipe) => ({
    id: uuid('recipe', recipe.id, idMap),
    legacy_id: recipe.id,
    chef_id: uuid('chef', recipe.chefId, idMap),
    menu_id: null,
    name: recipe.name,
    yield_portions: recipe.yieldPortions,
    prep_minutes: recipe.prepMinutes,
    steps: recipe.steps,
    allergens: recipe.allergens,
    notes: recipe.notes ?? null,
    updated_at: recipe.updatedAt,
  }));
  collections.recipe_ingredients = source.store.recipes.flatMap((recipe) =>
    recipe.ingredients.map((ingredient) => ({
      id: uuid('recipe_ingredient', ingredient.id, idMap),
      recipe_id: uuid('recipe', recipe.id, idMap),
      name: ingredient.name,
      quantity: ingredient.quantity,
      unit_cost_cents: ingredient.unitCostCents,
      allergens: ingredient.allergens,
    }))
  );

  collections.cart_orders = source.store.cartOrders.map((order) => ({
    id: uuid('cart_order', order.id, idMap),
    legacy_id: order.id,
    code: order.code,
    client_name: order.clientName,
    city: order.city,
    subtotal_cents: order.subtotalCents,
    delivery_fee_cents: order.deliveryFeeCents,
    service_fee_cents: order.serviceFeeCents,
    discount_cents: order.discountCents,
    total_cents: order.totalCents,
    fulfillment_mode: order.fulfillmentMode,
    payment_status: order.paymentStatus,
    status: order.status,
    notes: order.notes,
    created_at: order.createdAt,
  }));
  collections.cart_order_items = source.store.cartOrders.flatMap((order) =>
    order.items.map((item, index) => ({
      id: uuid('cart_item', `${order.id}-${index}`, idMap),
      order_id: uuid('cart_order', order.id, idMap),
      dish_id: uuid('dish', item.dishId, idMap),
      name: item.name,
      quantity: item.quantity,
      unit_price_cents: item.unitPriceCents,
    }))
  );

  collections.ticket_messages = source.store.ticketMessages.map((message) => ({
    id: uuid('ticket_message', message.id, idMap),
    ticket_id: uuid('ticket', message.ticketId, idMap),
    author_role: message.authorRole,
    author_name: message.authorName,
    text: message.text,
    internal: message.internal,
    created_at: message.createdAt,
  }));

  collections.couriers = source.store.couriers.map((courier) => ({
    id: uuid('courier', courier.id, idMap),
    legacy_id: courier.id,
    name: courier.name,
    phone: courier.phone,
    city: courier.city,
    vehicle: courier.vehicle,
    status: courier.status,
    rating: courier.rating,
    deliveries: courier.deliveries,
    earnings_cents: courier.earningsCents,
    created_at: courier.createdAt,
  }));
  collections.delivery_assignments = source.store.deliveryAssignments.map((assignment) => ({
    id: uuid('assignment', assignment.id, idMap),
    legacy_order_code: assignment.orderCode,
    courier_id: uuid('courier', assignment.courierId, idMap),
    status: assignment.status,
    pin_hash: `demo:${assignment.pin}`,
    attempts: assignment.attempts,
    notes: assignment.notes,
    city: assignment.city,
    assigned_at: assignment.assignedAt,
    updated_at: assignment.updatedAt,
  }));

  collections.settings_versions = source.store.settingsVersions.map((version) => ({
    id: uuid('settings_version', version.id, idMap),
    version: version.version,
    created_at: version.createdAt,
    actor_role: version.actorRole,
    summary: version.summary,
    settings: version.settings,
  }));

  collections.admin_actions = source.store.adminActions.map((action) => ({
    id: uuid('admin_action', action.id, idMap),
    timestamp: action.timestamp,
    actor_role: action.actorRole,
    action: action.action,
    entity: action.entity,
    entity_id: action.entityId,
    summary: action.summary,
  }));

  const counts = Object.fromEntries(
    Object.entries(collections).map(([key, rows]) => [key, rows.length])
  );

  return {
    metadata: {
      app: 'DuChef',
      version: '4.0.0-offline',
      schemaVersion: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      environment: 'offline-demo',
      databaseConnected: false,
      warnings: [
        'Nenhum banco externo está conectado.',
        'Dados sintéticos; não use em produção sem anonimização e validação jurídica.',
        'O SQL gerado é um pacote de importação demonstrativo, não uma migração aplicada.',
      ],
    },
    idMap,
    counts,
    collections,
  };
}

function csvEscape(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (Array.isArray(value) || typeof value === 'object') {
    return `"${JSON.stringify(value).replace(/"/g, '""')}"`;
  }
  const text = String(value);
  if (/[",\n;]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function rowsToCsv(rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
  const lines = [headers.join(',')];
  for (const row of rows) {
    lines.push(headers.map((header) => csvEscape(row[header])).join(','));
  }
  return lines.join('\n');
}

export function bundleToCsvFiles(bundle: DemoExportBundle): Record<string, string> {
  return Object.fromEntries(
    Object.entries(bundle.collections).map(([name, rows]) => [name, rowsToCsv(rows)])
  );
}

const SQL_TABLES = [
  'profiles',
  'categories',
  'chefs',
  'dishes',
  'bookings',
  'proposals',
  'conversations',
  'reviews',
  'coupons',
  'payouts',
  'support_tickets',
  'disputes',
  'recurring_plans',
  'platform_settings',
  'families',
  'family_members',
  'companies',
  'cost_centers',
  'company_users',
  'events',
  'event_teams',
  'event_team_roles',
  'campaigns',
  'gift_cards',
  'gift_card_history',
  'loyalty_accounts',
  'loyalty_entries',
  'inventory_items',
  'recipes',
  'recipe_ingredients',
  'cart_orders',
  'cart_order_items',
  'ticket_messages',
  'couriers',
  'delivery_assignments',
  'settings_versions',
  'admin_actions',
];

const SQL_TABLE_TARGETS: Record<string, string> = {
  gift_card_history: 'gift_card_transactions',
  platform_settings: 'platform_settings',
  settings_versions: 'platform_settings_versions',
};

function sqlSlug(value: unknown): string {
  return String(value ?? 'item')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

function prepareSqlRow(
  table: string,
  row: Record<string, unknown>,
  index: number,
  timestamp: string
): Record<string, unknown> {
  const withTimestamps = { created_at: timestamp, updated_at: timestamp, ...row };
  switch (table) {
    case 'profiles':
      return { demo: true, ...withTimestamps };
    case 'categories':
      return {
        slug: sqlSlug(row.name),
        sort_order: index,
        ...withTimestamps,
      };
    case 'chefs':
      return {
        display_name: row.name,
        years_experience: 0,
        completed_events: 0,
        available_today: false,
        recommended: false,
        service_area_km: 10,
        verified_dietary_tags: [],
        languages: ['Português'],
        credentials: [],
        demo: true,
        ...withTimestamps,
      };
    case 'dishes':
      return {
        price_cents: row.price_estimate_cents ?? 0,
        prep_minutes: 20,
        dietary_tags: [],
        active: true,
        ...withTimestamps,
      };
    case 'bookings':
      return {
        flow_kind: 'presencial',
        food_safety: {},
        dietary_confirmation_required: false,
        dietary_confirmed_by_chef: false,
        reviewed: false,
        demo: true,
        ...withTimestamps,
      };
    case 'proposals':
      return { service_type: 'Chef em casa', ...withTimestamps };
    case 'conversations':
      return { status: 'aberta', ...withTimestamps };
    case 'reviews':
      return { tags: [], ...withTimestamps };
    case 'coupons':
      return {
        funding_rule: 'platform',
        allowed_categories: [],
        allowed_chefs: [],
        ...withTimestamps,
      };
    case 'support_tickets':
      return { reopened_count: 0, ...withTimestamps };
    case 'recurring_plans':
      return { modality_id: 'chef_em_casa', ...withTimestamps };
    case 'platform_settings':
      return {
        platform_name: 'DuChef',
        cities: [],
        privacy_version: '2026-12',
        terms_version: '2026-12',
        demo_center_enabled: true,
        feature_flags: {},
        ...withTimestamps,
      };
    case 'companies':
      return { demo: true, ...withTimestamps };
    case 'cost_centers':
      return { active: true, ...withTimestamps };
    case 'company_users':
      return { active: true, ...withTimestamps };
    case 'couriers':
      return { active: true, ...withTimestamps };
    case 'ticket_messages':
      return { body: row.text, ...withTimestamps };
    default:
      return withTimestamps;
  }
}

export function bundleToSql(bundle: DemoExportBundle): string {
  const lines: string[] = [
    '-- DuChef V4 — pacote de importação demonstrativo',
    `-- schema_version: ${bundle.metadata.schemaVersion}`,
    `-- exported_at: ${bundle.metadata.exportedAt}`,
    '-- Nenhum banco externo foi conectado. Execute somente em ambiente descartável.',
    '-- Requer database/FULL_SCHEMA.sql, REFERENCE_DATA.sql e funções/triggers instalados.',
    'BEGIN;',
    "SET LOCAL statement_timeout = '120s';",
    '',
  ];
  for (const table of SQL_TABLES) {
    const rawRows = bundle.collections[table] ?? [];
    const rows =
      table === 'reviews'
        ? rawRows.filter((row) => Boolean(row.booking_id))
        : rawRows;
    if (rows.length === 0) continue;
    const target = SQL_TABLE_TARGETS[table] ?? table;
    const prepared = rows.map((row, index) =>
      prepareSqlRow(table, row, index, bundle.metadata.exportedAt)
    );
    const json = JSON.stringify(prepared).replace(/'/g, "''");
    lines.push(`-- ${target} (${rows.length} registros)`);
    lines.push(
      `INSERT INTO public.${target} SELECT * FROM jsonb_populate_recordset(NULL::public.${target}, '${json}'::jsonb) ON CONFLICT DO NOTHING;`
    );
    lines.push('');
  }
  lines.push('COMMIT;', '');
  return lines.join('\n');
}

export function validateExportBundle(bundle: DemoExportBundle): {
  ok: boolean;
  errors: string[];
  warnings: string[];
  counts: Record<string, number>;
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const counts: Record<string, number> = {};

  for (const [name, rows] of Object.entries(bundle.collections)) {
    counts[name] = rows.length;
    const ids = new Set<string>();
    for (const row of rows) {
      const id = String(row.id ?? '');
      if (!id) errors.push(`${name}: registro sem id`);
      if (ids.has(id)) errors.push(`${name}: id duplicado ${id}`);
      ids.add(id);
    }
  }

  const chefIds = new Set((bundle.collections.chefs ?? []).map((row) => String(row.id)));
  for (const booking of bundle.collections.bookings ?? []) {
    if (!chefIds.has(String(booking.chef_id))) errors.push(`booking ${booking.code}: chef inexistente`);
    for (const field of ['total_price_cents', 'platform_commission_cents', 'chef_net_payout_cents']) {
      const value = booking[field];
      if (typeof value !== 'number' || !Number.isInteger(value)) {
        errors.push(`booking ${booking.code}: ${field} não é inteiro em centavos`);
      }
    }
  }
  for (const proposal of bundle.collections.proposals ?? []) {
    if (!chefIds.has(String(proposal.chef_id))) errors.push(`proposal ${proposal.code}: chef inexistente`);
  }

  const uuidCollisions = new Map<string, string>();
  for (const [key, value] of Object.entries(bundle.idMap)) {
    if (uuidCollisions.has(value) && uuidCollisions.get(value) !== key) {
      errors.push(`UUID colidiu entre ${key} e ${uuidCollisions.get(value)}`);
    }
    uuidCollisions.set(value, key);
  }

  if (bundle.metadata.databaseConnected) errors.push('metadata declara banco conectado');
  if (!bundle.metadata.warnings.length) warnings.push('Pacote sem avisos explícitos de ambiente demo');
  return { ok: errors.length === 0, errors, warnings, counts };
}

export function bundleChecksum(bundle: DemoExportBundle): string {
  return checksum(JSON.stringify(bundle.collections));
}

export function bundleFilename(bundle: DemoExportBundle, extension: string): string {
  const stamp = bundle.metadata.exportedAt.replace(/[:.]/g, '-');
  return `duchef-v4-demo-${stamp}.${extension}`;
}

/**
 * Save a generated text file. On web it triggers a real download; on native it
 * opens the system share sheet. No file is uploaded anywhere.
 */
export async function saveTextFile(
  filename: string,
  content: string,
  mimeType: string
): Promise<'downloaded' | 'shared' | 'unavailable'> {
  if (Platform.OS === 'web') {
    try {
      const globalAny = globalThis as unknown as {
        document?: Document;
        Blob?: typeof Blob;
        URL?: typeof URL;
      };
      if (!globalAny.document || !globalAny.Blob || !globalAny.URL) return 'unavailable';
      const blob = new globalAny.Blob([content], { type: mimeType });
      const url = globalAny.URL.createObjectURL(blob);
      const anchor = globalAny.document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      globalAny.document.body.appendChild(anchor);
      anchor.click();
      globalAny.document.body.removeChild(anchor);
      globalAny.URL.revokeObjectURL(url);
      return 'downloaded';
    } catch {
      return 'unavailable';
    }
  }
  try {
    const { Share } = await import('react-native');
    await Share.share({ message: content, title: filename });
    return 'shared';
  } catch {
    return 'unavailable';
  }
}

export function exportSummary(bundle: DemoExportBundle): string {
  const total = Object.values(bundle.counts).reduce((acc, value) => acc + value, 0);
  return `${Object.keys(bundle.collections).length} coleções · ${total} registros`;
}

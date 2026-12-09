import { generateUniqueId } from '@/src/services/bookingRules';
import type { PersistedState } from '@/src/services/domainStore';
import { AdminRole, AuditLogEntry } from '@/src/types/duchef';

/**
 * Simulated in-app RBAC module access table for Admin demonstration.
 * Note: real server-side authorization (JWT + Postgres RLS) is documented in
 * docs/marketplace-v3/DATABASE_SCHEMA.sql and required before production.
 */
export const ADMIN_ROLE_MODULES: Record<AdminRole, string[]> = {
  super_admin: [
    'overview',
    'clients',
    'chefs',
    'verification',
    'services',
    'bookings',
    'orders',
    'deliveries',
    'couriers',
    'events_teams',
    'companies',
    'live_map',
    'finance',
    'commissions',
    'payouts',
    'cancellations',
    'refunds',
    'coupons',
    'categories',
    'catalog',
    'marketing',
    'reviews',
    'support',
    'reports',
    'disputes',
    'audit',
    'security',
    'settings',
    'data_migration',
  ],
  operacoes: [
    'overview',
    'clients',
    'chefs',
    'verification',
    'services',
    'bookings',
    'orders',
    'deliveries',
    'couriers',
    'events_teams',
    'companies',
    'live_map',
    'categories',
    'catalog',
    'support',
    'data_migration',
  ],
  financeiro: [
    'overview',
    'bookings',
    'orders',
    'finance',
    'commissions',
    'payouts',
    'cancellations',
    'refunds',
    'coupons',
    'audit',
    'data_migration',
  ],
  atendimento: [
    'overview',
    'clients',
    'orders',
    'reviews',
    'support',
    'reports',
    'disputes',
    'bookings',
  ],
  marketing: [
    'overview',
    'marketing',
    'categories',
    'catalog',
    'reviews',
    'coupons',
    'clients',
  ],
  verificacao: [
    'overview',
    'verification',
    'chefs',
    'security',
    'audit',
  ],
  seguranca: [
    'overview',
    'security',
    'audit',
    'reports',
    'disputes',
    'live_map',
    'data_migration',
  ],
  auditoria: ['overview', 'audit', 'security', 'data_migration'],
  suporte_seguranca: [
    'overview',
    'clients',
    'chefs',
    'verification',
    'bookings',
    'orders',
    'deliveries',
    'reviews',
    'support',
    'reports',
    'disputes',
    'audit',
    'security',
  ],
};

export type AdminResource =
  | 'clients'
  | 'chefs'
  | 'verification'
  | 'catalog'
  | 'orders'
  | 'deliveries'
  | 'couriers'
  | 'events'
  | 'teams'
  | 'companies'
  | 'finance'
  | 'coupons'
  | 'marketing'
  | 'reviews'
  | 'support'
  | 'settings'
  | 'data_migration';

export type AdminAction = 'read' | 'create' | 'update' | 'delete' | 'approve' | 'export';

const ROLE_ACTIONS: Record<
  AdminRole,
  { resources: AdminResource[] | 'all'; actions: AdminAction[] | 'all' }
> = {
  super_admin: { resources: 'all', actions: 'all' },
  operacoes: {
    resources: ['clients', 'chefs', 'orders', 'deliveries', 'couriers', 'events', 'teams', 'companies', 'catalog'],
    actions: ['read', 'create', 'update', 'export'],
  },
  financeiro: {
    resources: ['orders', 'finance', 'coupons', 'data_migration'],
    actions: ['read', 'update', 'approve', 'export'],
  },
  atendimento: {
    resources: ['clients', 'orders', 'reviews', 'support', 'deliveries'],
    actions: ['read', 'create', 'update', 'export'],
  },
  marketing: {
    resources: ['marketing', 'catalog', 'coupons', 'reviews'],
    actions: ['read', 'create', 'update', 'export'],
  },
  verificacao: {
    resources: ['verification', 'chefs'],
    actions: ['read', 'update', 'approve'],
  },
  seguranca: {
    resources: ['verification', 'support', 'reviews', 'companies', 'data_migration'],
    actions: ['read', 'update', 'export'],
  },
  auditoria: {
    resources: 'all',
    actions: ['read', 'export'],
  },
  suporte_seguranca: {
    resources: ['clients', 'chefs', 'verification', 'orders', 'support', 'reviews', 'companies'],
    actions: ['read', 'update', 'export'],
  },
};

/** Demo RBAC action matrix. Never a substitute for backend authorization/RLS. */
export function canAdminPerform(
  adminRole: AdminRole,
  resource: AdminResource,
  action: AdminAction
): boolean {
  const rule = ROLE_ACTIONS[adminRole] ?? ROLE_ACTIONS.super_admin;
  const resourceAllowed = rule.resources === 'all' || rule.resources.includes(resource);
  const actionAllowed = rule.actions === 'all' || rule.actions.includes(action);
  return resourceAllowed && actionAllowed;
}

export function canAdminAccessModule(adminRole: AdminRole, moduleId: string): boolean {
  const allowed = ADMIN_ROLE_MODULES[adminRole] ?? ADMIN_ROLE_MODULES.super_admin;
  return allowed.includes(moduleId);
}

export function createAuditLogEntry(params: {
  actorRole: 'client' | 'pro' | 'admin';
  adminRole?: AdminRole;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  nowIso?: string;
}): AuditLogEntry {
  return {
    id: generateUniqueId('aud'),
    timestamp: params.nowIso ?? new Date().toISOString(),
    actorRole: params.actorRole,
    adminRole: params.adminRole,
    action: params.action,
    entityType: params.entityType,
    entityId: params.entityId,
    summary: params.summary,
  };
}

/**
 * Build segregated personal data export JSON for the active user without leaking
 * third-party private records.
 */
export function buildUserPersonalDataExport(snapshot: PersistedState): string {
  const activeClientName = snapshot.userProfile.name;
  const payload = {
    exportedAt: new Date().toISOString(),
    disclaimer:
      'Exportação demonstrativa local (LGPD). Operação comercial requer política jurídica formal e backend seguro.',
    profile: snapshot.userProfile,
    favoriteAddresses: snapshot.favoriteAddresses,
    consents: snapshot.consents,
    myBookings: snapshot.bookings.filter((b) => b.clientName === activeClientName),
    myProposals: snapshot.proposals.filter((p) => p.clientName === activeClientName),
    myRecurringPlans: snapshot.recurringPlans.filter((r) => r.clientName === activeClientName),
    mySupportTickets: snapshot.supportTickets.filter((t) => t.requester === activeClientName),
    mySafetyIncidents: snapshot.safetyIncidents.filter((i) => i.reporterName === activeClientName),
  };
  return JSON.stringify(payload, null, 2);
}

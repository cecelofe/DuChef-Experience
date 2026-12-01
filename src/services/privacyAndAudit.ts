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
    'deliveries',
    'live_map',
    'finance',
    'commissions',
    'payouts',
    'cancellations',
    'refunds',
    'coupons',
    'categories',
    'reviews',
    'support',
    'reports',
    'disputes',
    'audit',
    'security',
    'settings',
  ],
  operacoes: [
    'overview',
    'clients',
    'chefs',
    'verification',
    'services',
    'bookings',
    'deliveries',
    'live_map',
    'categories',
    'support',
  ],
  financeiro: [
    'overview',
    'bookings',
    'finance',
    'commissions',
    'payouts',
    'cancellations',
    'refunds',
    'coupons',
    'audit',
  ],
  suporte_seguranca: [
    'overview',
    'clients',
    'chefs',
    'verification',
    'bookings',
    'deliveries',
    'reviews',
    'support',
    'reports',
    'disputes',
    'audit',
    'security',
  ],
};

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

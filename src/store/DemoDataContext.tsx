import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { createInitialV4Store } from '@/src/data/v4Seed';
import { generateUniqueId } from '@/src/services/bookingRules';
import { parseLocalSnapshot } from '@/src/services/localSnapshot';
import { formatDateIso, getRelativeIsoDate } from '@/src/utils/dates';
import {
  AdminActionRecord,
  CampaignStatus,
  CompanyRecord,
  CourierRecord,
  DeliveryAssignmentRecord,
  DemoEventRecord,
  DemoStoreState,
  EventTeamRecord,
  ExportHistoryRecord,
  FamilyMemberRecord,
  FamilyProfileRecord,
  GiftCardRecord,
  InventoryItemRecord,
  LoyaltyAccountRecord,
  MarketingCampaignRecord,
  RecipeRecord,
  TicketMessageRecord,
  V4CartOrderRecord,
  V4OrderStatus,
} from '@/src/types/v4';
import { PlatformSettings } from '@/src/types/duchef';

const STORAGE_KEY = '@duchef_v4_offline_demo';

function migrateStore(parsed: Partial<DemoStoreState> | null): DemoStoreState {
  const fallback = createInitialV4Store();
  if (!parsed || typeof parsed !== 'object') return fallback;
  const state: DemoStoreState = {
    ...fallback,
    ...parsed,
    version: 4,
    families: Array.isArray(parsed.families) ? parsed.families : fallback.families,
    companies: Array.isArray(parsed.companies) ? parsed.companies : fallback.companies,
    events: Array.isArray(parsed.events) ? parsed.events : fallback.events,
    teams: Array.isArray(parsed.teams) ? parsed.teams : fallback.teams,
    campaigns: Array.isArray(parsed.campaigns) ? parsed.campaigns : fallback.campaigns,
    giftCards: Array.isArray(parsed.giftCards) ? parsed.giftCards : fallback.giftCards,
    loyalty: Array.isArray(parsed.loyalty) ? parsed.loyalty : fallback.loyalty,
    inventory: Array.isArray(parsed.inventory) ? parsed.inventory : fallback.inventory,
    recipes: Array.isArray(parsed.recipes) ? parsed.recipes : fallback.recipes,
    cartOrders: Array.isArray(parsed.cartOrders) ? parsed.cartOrders : fallback.cartOrders,
    ticketMessages: Array.isArray(parsed.ticketMessages) ? parsed.ticketMessages : fallback.ticketMessages,
    couriers: Array.isArray(parsed.couriers) ? parsed.couriers : fallback.couriers,
    deliveryAssignments: Array.isArray(parsed.deliveryAssignments)
      ? parsed.deliveryAssignments
      : fallback.deliveryAssignments,
    exportHistory: Array.isArray(parsed.exportHistory) ? parsed.exportHistory : fallback.exportHistory,
    settingsVersions: Array.isArray(parsed.settingsVersions)
      ? parsed.settingsVersions
      : fallback.settingsVersions,
    adminActions: Array.isArray(parsed.adminActions) ? parsed.adminActions : fallback.adminActions,
  };
  return state;
}

export interface DemoDataContextValue extends DemoStoreState {
  hydrated: boolean;
  addFamilyMember: (familyId: string, member: Omit<FamilyMemberRecord, 'id'>) => void;
  removeFamilyMember: (familyId: string, memberId: string) => void;
  updateFamily: (familyId: string, patch: Partial<Pick<FamilyProfileRecord, 'label' | 'preferences'>>) => void;
  createCompany: (input: Omit<CompanyRecord, 'id' | 'createdAt' | 'updatedAt'>) => CompanyRecord;
  updateCompany: (companyId: string, patch: Partial<CompanyRecord>) => void;
  toggleCompanyStatus: (companyId: string) => void;
  createEvent: (input: Omit<DemoEventRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => DemoEventRecord;
  updateEventStatus: (eventId: string, status: DemoEventRecord['status']) => void;
  updateEvent: (eventId: string, patch: Partial<DemoEventRecord>) => void;
  createTeam: (input: Omit<EventTeamRecord, 'id' | 'createdAt' | 'updatedAt'>) => EventTeamRecord;
  updateTeamStatus: (teamId: string, status: EventTeamRecord['status']) => void;
  createCampaign: (
    input: Omit<MarketingCampaignRecord, 'id' | 'createdAt' | 'updatedAt'>
  ) => MarketingCampaignRecord;
  setCampaignStatus: (campaignId: string, status: CampaignStatus) => void;
  updateCampaign: (campaignId: string, patch: Partial<MarketingCampaignRecord>) => void;
  issueGiftCard: (input: {
    amountCents: number;
    recipientName: string;
    recipientEmail: string;
  }) => GiftCardRecord;
  redeemGiftCard: (code: string, amountCents: number) => boolean;
  addLoyaltyEntry: (
    accountId: string,
    input: { points: number; type: LoyaltyAccountRecord['entries'][number]['type']; reason: string }
  ) => void;
  redeemLoyaltyPoints: (accountId: string, points: number, reason: string) => boolean;
  addInventoryItem: (input: Omit<InventoryItemRecord, 'id' | 'updatedAt'>) => InventoryItemRecord;
  adjustInventory: (itemId: string, delta: number) => void;
  addRecipe: (input: Omit<RecipeRecord, 'id' | 'updatedAt'>) => RecipeRecord;
  addCartOrder: (input: Omit<V4CartOrderRecord, 'id' | 'createdAt' | 'updatedAt'>) => V4CartOrderRecord;
  updateCartOrderStatus: (orderId: string, status: V4OrderStatus) => void;
  addTicketMessage: (input: Omit<TicketMessageRecord, 'id' | 'createdAt'>) => TicketMessageRecord;
  addCourier: (input: Omit<CourierRecord, 'id' | 'createdAt' | 'updatedAt'>) => CourierRecord;
  setCourierStatus: (courierId: string, status: CourierRecord['status']) => void;
  assignDelivery: (input: {
    orderCode: string;
    courierId: string;
    city: string;
    pin: string;
  }) => DeliveryAssignmentRecord;
  updateAssignmentStatus: (
    assignmentId: string,
    status: DeliveryAssignmentRecord['status'],
    note?: string
  ) => void;
  recordExport: (input: Omit<ExportHistoryRecord, 'id' | 'createdAt'>) => void;
  saveSettingsVersion: (settings: PlatformSettings, summary: string, actorRole: string) => void;
  logAdminAction: (input: Omit<AdminActionRecord, 'id' | 'timestamp'>) => void;
  resetV4Data: () => Promise<void>;
  importV4Snapshot: (raw: unknown) => { ok: boolean; errors: string[]; counts: Record<string, number> };
}

const DemoDataContext = createContext<DemoDataContextValue | null>(null);

export function DemoDataProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<DemoStoreState>(() => createInitialV4Store());
  const stateRef = useRef(state);
  const [hydrated, setHydrated] = useState(false);

  const commit = useCallback((updater: (prev: DemoStoreState) => DemoStoreState) => {
    const next = updater(stateRef.current);
    stateRef.current = next;
    setState(next);
    return next;
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<DemoStoreState>;
          commit((prev) => migrateStore({ ...prev, ...parsed }));
        }
      } catch {
        // Demo storage must never block the app.
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [commit]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const audit = useCallback(
    (
      actorRole: string,
      action: string,
      entity: string,
      entityId: string,
      summary: string
    ): AdminActionRecord => ({
      id: generateUniqueId('admin-action'),
      timestamp: new Date().toISOString(),
      actorRole,
      action,
      entity,
      entityId,
      summary,
    }),
    []
  );

  const addFamilyMember = useCallback(
    (familyId: string, member: Omit<FamilyMemberRecord, 'id'>) => {
      commit((s) => ({
        ...s,
        families: s.families.map((f) =>
          f.id === familyId
            ? {
                ...f,
                members: [...f.members, { ...member, id: generateUniqueId('family-member') }],
                updatedAt: new Date().toISOString(),
              }
            : f
        ),
      }));
    },
    [commit]
  );

  const removeFamilyMember = useCallback(
    (familyId: string, memberId: string) => {
      commit((s) => ({
        ...s,
        families: s.families.map((f) =>
          f.id === familyId
            ? { ...f, members: f.members.filter((m) => m.id !== memberId), updatedAt: new Date().toISOString() }
            : f
        ),
      }));
    },
    [commit]
  );

  const updateFamily = useCallback(
    (familyId: string, patch: Partial<Pick<FamilyProfileRecord, 'label' | 'preferences'>>) => {
      commit((s) => ({
        ...s,
        families: s.families.map((f) =>
          f.id === familyId ? { ...f, ...patch, updatedAt: new Date().toISOString() } : f
        ),
      }));
    },
    [commit]
  );

  const createCompany = useCallback(
    (input: Omit<CompanyRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const company: CompanyRecord = {
        ...input,
        id: generateUniqueId('company'),
        createdAt: formatDateIso(new Date()),
        updatedAt: formatDateIso(new Date()),
      };
      commit((s) => ({ ...s, companies: [company, ...s.companies] }));
      return company;
    },
    [commit]
  );

  const updateCompany = useCallback(
    (companyId: string, patch: Partial<CompanyRecord>) => {
      commit((s) => ({
        ...s,
        companies: s.companies.map((c) =>
          c.id === companyId ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        ),
      }));
    },
    [commit]
  );

  const toggleCompanyStatus = useCallback(
    (companyId: string) => {
      commit((s) => ({
        ...s,
        companies: s.companies.map((c) =>
          c.id === companyId
            ? { ...c, status: c.status === 'ativa' ? 'suspensa' : 'ativa', updatedAt: new Date().toISOString() }
            : c
        ),
      }));
    },
    [commit]
  );

  const createEvent = useCallback(
    (input: Omit<DemoEventRecord, 'id' | 'code' | 'createdAt' | 'updatedAt'>) => {
      const event: DemoEventRecord = {
        ...input,
        id: generateUniqueId('event'),
        code: `EVT-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
        createdAt: formatDateIso(new Date()),
        updatedAt: formatDateIso(new Date()),
      };
      commit((s) => ({ ...s, events: [event, ...s.events] }));
      return event;
    },
    [commit]
  );

  const updateEventStatus = useCallback(
    (eventId: string, status: DemoEventRecord['status']) => {
      commit((s) => ({
        ...s,
        events: s.events.map((e) =>
          e.id === eventId ? { ...e, status, updatedAt: new Date().toISOString() } : e
        ),
      }));
    },
    [commit]
  );

  const updateEvent = useCallback(
    (eventId: string, patch: Partial<DemoEventRecord>) => {
      commit((s) => ({
        ...s,
        events: s.events.map((e) =>
          e.id === eventId ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e
        ),
      }));
    },
    [commit]
  );

  const createTeam = useCallback(
    (input: Omit<EventTeamRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const team: EventTeamRecord = {
        ...input,
        id: generateUniqueId('team'),
        createdAt: formatDateIso(new Date()),
        updatedAt: formatDateIso(new Date()),
      };
      commit((s) => ({ ...s, teams: [team, ...s.teams] }));
      return team;
    },
    [commit]
  );

  const updateTeamStatus = useCallback(
    (teamId: string, status: EventTeamRecord['status']) => {
      commit((s) => ({
        ...s,
        teams: s.teams.map((t) =>
          t.id === teamId ? { ...t, status, updatedAt: new Date().toISOString() } : t
        ),
      }));
    },
    [commit]
  );

  const createCampaign = useCallback(
    (input: Omit<MarketingCampaignRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const campaign: MarketingCampaignRecord = {
        ...input,
        id: generateUniqueId('campaign'),
        createdAt: formatDateIso(new Date()),
        updatedAt: formatDateIso(new Date()),
      };
      commit((s) => ({ ...s, campaigns: [campaign, ...s.campaigns] }));
      return campaign;
    },
    [commit]
  );

  const setCampaignStatus = useCallback(
    (campaignId: string, status: CampaignStatus) => {
      commit((s) => ({
        ...s,
        campaigns: s.campaigns.map((c) =>
          c.id === campaignId ? { ...c, status, updatedAt: new Date().toISOString() } : c
        ),
      }));
    },
    [commit]
  );

  const updateCampaign = useCallback(
    (campaignId: string, patch: Partial<MarketingCampaignRecord>) => {
      commit((s) => ({
        ...s,
        campaigns: s.campaigns.map((c) =>
          c.id === campaignId ? { ...c, ...patch, updatedAt: new Date().toISOString() } : c
        ),
      }));
    },
    [commit]
  );

  const issueGiftCard = useCallback(
    (input: { amountCents: number; recipientName: string; recipientEmail: string }) => {
      const amountCents = Math.max(0, Math.round(input.amountCents));
      const card: GiftCardRecord = {
        id: generateUniqueId('gift'),
        code: `VALE-${String(Date.now()).slice(-6)}`,
        amountCents,
        balanceCents: amountCents,
        recipientName: input.recipientName.trim() || 'Destinatário demo',
        recipientEmail: input.recipientEmail.trim() || 'destinatario@exemplo.com.br',
        status: 'ativo',
        expiresAt: getRelativeIsoDate(180),
        createdAt: formatDateIso(new Date()),
        history: [
          {
            id: generateUniqueId('gift-history'),
            date: formatDateIso(new Date()),
            description: 'Emissão demonstrativa',
            amountCents,
          },
        ],
      };
      commit((s) => ({ ...s, giftCards: [card, ...s.giftCards] }));
      return card;
    },
    [commit]
  );

  const redeemGiftCard = useCallback(
    (code: string, amountCents: number) => {
      const clean = code.trim().toUpperCase();
      const target = stateRef.current.giftCards.find((c) => c.code.toUpperCase() === clean);
      if (!target || target.status !== 'ativo' || target.balanceCents < amountCents || amountCents <= 0) {
        return false;
      }
      commit((s) => ({
        ...s,
        giftCards: s.giftCards.map((c) =>
          c.id === target.id
            ? {
                ...c,
                balanceCents: c.balanceCents - amountCents,
                status: c.balanceCents - amountCents === 0 ? 'utilizado' : 'ativo',
                history: [
                  ...c.history,
                  {
                    id: generateUniqueId('gift-history'),
                    date: formatDateIso(new Date()),
                    description: 'Resgate demonstrativo',
                    amountCents: -amountCents,
                  },
                ],
              }
            : c
        ),
      }));
      return true;
    },
    [commit]
  );

  const addLoyaltyEntry = useCallback(
    (
      accountId: string,
      input: { points: number; type: LoyaltyAccountRecord['entries'][number]['type']; reason: string }
    ) => {
      const delta = Math.round(input.points);
      commit((s) => ({
        ...s,
        loyalty: s.loyalty.map((account) => {
          if (account.id !== accountId) return account;
          const points = Math.max(0, account.points + (input.type === 'resgate' ? -delta : delta));
          const level = points >= 500 ? 'Diamante' : points >= 250 ? 'Ouro' : points >= 80 ? 'Prata' : 'Bronze';
          return {
            ...account,
            points,
            level,
            updatedAt: new Date().toISOString(),
            entries: [
              {
                id: generateUniqueId('loyalty-entry'),
                date: formatDateIso(new Date()),
                points: delta,
                type: input.type,
                reason: input.reason,
              },
              ...account.entries,
            ],
          };
        }),
      }));
    },
    [commit]
  );

  const redeemLoyaltyPoints = useCallback(
    (accountId: string, points: number, reason: string) => {
      const account = stateRef.current.loyalty.find((a) => a.id === accountId);
      if (!account || points <= 0 || account.points < points) return false;
      addLoyaltyEntry(accountId, { points, type: 'resgate', reason });
      return true;
    },
    [addLoyaltyEntry]
  );

  const addInventoryItem = useCallback(
    (input: Omit<InventoryItemRecord, 'id' | 'updatedAt'>) => {
      const item: InventoryItemRecord = {
        ...input,
        id: generateUniqueId('inventory'),
        updatedAt: new Date().toISOString(),
      };
      commit((s) => ({ ...s, inventory: [item, ...s.inventory] }));
      return item;
    },
    [commit]
  );

  const adjustInventory = useCallback(
    (itemId: string, delta: number) => {
      commit((s) => ({
        ...s,
        inventory: s.inventory.map((item) =>
          item.id === itemId
            ? {
                ...item,
                quantity: Math.max(0, Number((item.quantity + delta).toFixed(2))),
                updatedAt: new Date().toISOString(),
              }
            : item
        ),
      }));
    },
    [commit]
  );

  const addRecipe = useCallback(
    (input: Omit<RecipeRecord, 'id' | 'updatedAt'>) => {
      const recipe: RecipeRecord = {
        ...input,
        id: generateUniqueId('recipe'),
        updatedAt: new Date().toISOString(),
      };
      commit((s) => ({ ...s, recipes: [recipe, ...s.recipes] }));
      return recipe;
    },
    [commit]
  );

  const addCartOrder = useCallback(
    (input: Omit<V4CartOrderRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const order: V4CartOrderRecord = {
        ...input,
        id: generateUniqueId('cart-order'),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      commit((s) => ({ ...s, cartOrders: [order, ...s.cartOrders] }));
      return order;
    },
    [commit]
  );

  const updateCartOrderStatus = useCallback(
    (orderId: string, status: V4OrderStatus) => {
      commit((s) => ({
        ...s,
        cartOrders: s.cartOrders.map((o) =>
          o.id === orderId ? { ...o, status, updatedAt: new Date().toISOString() } : o
        ),
      }));
    },
    [commit]
  );

  const addTicketMessage = useCallback(
    (input: Omit<TicketMessageRecord, 'id' | 'createdAt'>) => {
      const message: TicketMessageRecord = {
        ...input,
        id: generateUniqueId('ticket-message'),
        createdAt: new Date().toISOString(),
      };
      commit((s) => ({ ...s, ticketMessages: [...s.ticketMessages, message] }));
      return message;
    },
    [commit]
  );

  const addCourier = useCallback(
    (input: Omit<CourierRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      const courier: CourierRecord = {
        ...input,
        id: generateUniqueId('courier'),
        createdAt: formatDateIso(new Date()),
        updatedAt: formatDateIso(new Date()),
      };
      commit((s) => ({ ...s, couriers: [courier, ...s.couriers] }));
      return courier;
    },
    [commit]
  );

  const setCourierStatus = useCallback(
    (courierId: string, status: CourierRecord['status']) => {
      commit((s) => ({
        ...s,
        couriers: s.couriers.map((c) =>
          c.id === courierId ? { ...c, status, updatedAt: new Date().toISOString() } : c
        ),
      }));
    },
    [commit]
  );

  const assignDelivery = useCallback(
    (input: { orderCode: string; courierId: string; city: string; pin: string }) => {
      const assignment: DeliveryAssignmentRecord = {
        id: generateUniqueId('assignment'),
        orderCode: input.orderCode,
        courierId: input.courierId,
        status: 'pendente',
        pin: input.pin || String(1000 + Math.floor(Math.random() * 9000)),
        attempts: 0,
        notes: 'Entrega atribuída pela operação demo.',
        city: input.city,
        assignedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      commit((s) => ({
        ...s,
        deliveryAssignments: [assignment, ...s.deliveryAssignments],
        couriers: s.couriers.map((c) =>
          c.id === input.courierId ? { ...c, status: 'em_entrega', updatedAt: new Date().toISOString() } : c
        ),
      }));
      return assignment;
    },
    [commit]
  );

  const updateAssignmentStatus = useCallback(
    (
      assignmentId: string,
      status: DeliveryAssignmentRecord['status'],
      note?: string
    ) => {
      commit((s) => {
        const assignment = s.deliveryAssignments.find((a) => a.id === assignmentId);
        return {
          ...s,
          deliveryAssignments: s.deliveryAssignments.map((a) =>
            a.id === assignmentId
              ? {
                  ...a,
                  status,
                  notes: note?.trim() || a.notes,
                  attempts: status === 'falha' ? a.attempts + 1 : a.attempts,
                  updatedAt: new Date().toISOString(),
                }
              : a
          ),
          couriers: s.couriers.map((c) =>
            assignment && c.id === assignment.courierId
              ? {
                  ...c,
                  status: status === 'entregue' || status === 'falha' ? 'disponivel' : c.status,
                  deliveries: status === 'entregue' ? c.deliveries + 1 : c.deliveries,
                  earningsCents: status === 'entregue' ? c.earningsCents + 1200 : c.earningsCents,
                  updatedAt: new Date().toISOString(),
                }
              : c
          ),
        };
      });
    },
    [commit]
  );

  const recordExport = useCallback(
    (input: Omit<ExportHistoryRecord, 'id' | 'createdAt'>) => {
      commit((s) => ({
        ...s,
        exportHistory: [
          {
            ...input,
            id: generateUniqueId('export'),
            createdAt: new Date().toISOString(),
          },
          ...s.exportHistory,
        ].slice(0, 50),
      }));
    },
    [commit]
  );

  const saveSettingsVersion = useCallback(
    (settings: PlatformSettings, summary: string, actorRole: string) => {
      commit((s) => {
        const version = (s.settingsVersions[0]?.version ?? 0) + 1;
        return {
          ...s,
          settingsVersions: [
            {
              id: generateUniqueId('settings-version'),
              version,
              createdAt: new Date().toISOString(),
              actorRole,
              summary: summary.trim() || 'Atualização de configurações',
              settings: { ...settings },
            },
            ...s.settingsVersions,
          ].slice(0, 30),
        };
      });
    },
    [commit]
  );

  const logAdminAction = useCallback(
    (input: Omit<AdminActionRecord, 'id' | 'timestamp'>) => {
      commit((s) => ({
        ...s,
        adminActions: [audit(input.actorRole, input.action, input.entity, input.entityId, input.summary), ...s.adminActions].slice(0, 200),
      }));
    },
    [audit, commit]
  );

  const importV4Snapshot = useCallback((raw: unknown) => {
    const parsed = parseLocalSnapshot(raw);
    if (!parsed.ok || !parsed.snapshot) return { ok: false, errors: parsed.errors, counts: parsed.counts };
    const next = migrateStore(parsed.snapshot.store);
    stateRef.current = next;
    setState(next);
    return { ok: true, errors: [], counts: parsed.counts };
  }, []);

  const resetV4Data = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    const fresh = createInitialV4Store();
    stateRef.current = fresh;
    setState(fresh);
  }, []);

  const value: DemoDataContextValue = {
    ...state,
    hydrated,
    addFamilyMember,
    removeFamilyMember,
    updateFamily,
    createCompany,
    updateCompany,
    toggleCompanyStatus,
    createEvent,
    updateEventStatus,
    updateEvent,
    createTeam,
    updateTeamStatus,
    createCampaign,
    setCampaignStatus,
    updateCampaign,
    issueGiftCard,
    redeemGiftCard,
    addLoyaltyEntry,
    redeemLoyaltyPoints,
    addInventoryItem,
    adjustInventory,
    addRecipe,
    addCartOrder,
    updateCartOrderStatus,
    addTicketMessage,
    addCourier,
    setCourierStatus,
    assignDelivery,
    updateAssignmentStatus,
    recordExport,
    saveSettingsVersion,
    logAdminAction,
    resetV4Data,
    importV4Snapshot,
  };

  return <DemoDataContext.Provider value={value}>{children}</DemoDataContext.Provider>;
}

export function useDemoData() {
  const ctx = useContext(DemoDataContext);
  if (!ctx) throw new Error('useDemoData must be used inside DemoDataProvider');
  return ctx;
}

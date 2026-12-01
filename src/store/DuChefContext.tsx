import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORIES as SEED_CATEGORIES } from '@/src/data/categories';
import { CHEFS as SEED_CHEFS } from '@/src/data/chefs';
import { DISHES as SEED_DISHES } from '@/src/data/dishes';
import { EXPERIENCES as SEED_EXPERIENCES } from '@/src/data/experiences';
import { INITIAL_REVIEWS as SEED_REVIEWS } from '@/src/data/reviews';
import {
  INITIAL_ADMIN_CLIENTS,
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_NOTIFICATIONS,
  INITIAL_PAYOUTS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PRO_SETTINGS,
  INITIAL_PROPOSALS,
  INITIAL_REPORTS,
  INITIAL_DISPUTES,
  INITIAL_SUPPORT_TICKETS,
  INITIAL_USER_PROFILE,
  PRO_PLANS,
} from '@/src/data/seed';
import {
  BookingDraftInput,
  generateUniqueId,
  generateUniqueProposalCode,
} from '@/src/services/bookingRules';
import {
  applyAcceptProposal,
  applyCancelBooking,
  applyConfirmDietaryRestrictions,
  applyConfirmSimulatedPayment,
  applyCreateBooking,
  applyMarkPayoutPaid,
  applySimulatedWithdrawal,
  applyUpdateBookingStatus,
  applyUpdateProposalStatus,
  PersistedState,
} from '@/src/services/domainStore';
import { fromCents, toCents } from '@/src/services/pricing';
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from '@/src/theme/tokens';
import { computeServiceScheduleWindow, formatDateIso } from '@/src/utils/dates';
import {
  AdminClient,
  AdminDispute,
  AdminPayout,
  AdminReport,
  AppNotification,
  Booking,
  BookingAddon,
  BookingStatus,
  Category,
  ChatMessage,
  Chef,
  ChefMenu,
  Conversation,
  Coupon,
  Dish,
  Experience,
  IngredientProvider,
  PlatformSettings,
  ProPlan,
  ProSettings,
  QuoteProposal,
  Review,
  ShoppingItem,
  SupportTicket,
  UserProfile,
  UserRole,
} from '@/src/types/duchef';

const STORAGE_KEY = '@duchef_v2_2_certified';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

function createInitialState(): PersistedState {
  return {
    themeMode: 'light',
    role: 'client',
    userProfile: { ...INITIAL_USER_PROFILE },
    favoriteChefIds: ['chef-1', 'chef-2', 'chef-4'],
    compareChefIds: [],
    chefs: SEED_CHEFS.map((c) => ({ ...c, menus: [...c.menus], availableDates: [...c.availableDates] })),
    dishes: SEED_DISHES.map((d) => ({ ...d, dietaryTags: [...d.dietaryTags] })),
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    reviews: SEED_REVIEWS.map((r) => ({ ...r })),
    bookings: INITIAL_BOOKINGS.map((b) => ({ ...b })),
    proposals: INITIAL_PROPOSALS.map((p) => ({ ...p })),
    conversations: INITIAL_CONVERSATIONS.map((c) => ({ ...c, messages: [...c.messages] })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
    coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
    adminClients: INITIAL_ADMIN_CLIENTS.map((c) => ({ ...c })),
    payouts: INITIAL_PAYOUTS.map((p) => ({ ...p })),
    supportTickets: INITIAL_SUPPORT_TICKETS.map((t) => ({ ...t })),
    reports: INITIAL_REPORTS.map((r) => ({ ...r })),
    disputes: INITIAL_DISPUTES.map((d) => ({ ...d })),
    proSettings: {
      ...INITIAL_PRO_SETTINGS,
      transactions: [...INITIAL_PRO_SETTINGS.transactions],
      shoppingList: [...INITIAL_PRO_SETTINGS.shoppingList],
    },
    platformSettings: { ...INITIAL_PLATFORM_SETTINGS },
  };
}

interface DuChefContextValue {
  hydrated: boolean;
  themeMode: ThemeMode;
  palette: ThemePalette;
  toggleTheme: () => void;

  role: UserRole;
  setRole: (role: UserRole) => void;

  userProfile: UserProfile;
  updateUserProfile: (patch: Partial<UserProfile>) => void;

  chefs: Chef[];
  dishes: Dish[];
  experiences: Experience[];
  categories: Category[];
  reviews: Review[];
  bookings: Booking[];
  proposals: QuoteProposal[];
  conversations: Conversation[];
  notifications: AppNotification[];
  coupons: Coupon[];
  proPlans: ProPlan[];
  adminClients: AdminClient[];
  payouts: AdminPayout[];
  supportTickets: SupportTicket[];
  reports: AdminReport[];
  disputes: AdminDispute[];
  proSettings: ProSettings;
  platformSettings: PlatformSettings;

  favoriteChefIds: string[];
  toggleFavoriteChef: (chefId: string) => void;
  compareChefIds: string[];
  toggleCompareChef: (chefId: string) => void;
  clearCompareChefs: () => void;

  // Bookings & Quotes
  createBooking: (
    booking: BookingDraftInput
  ) => { ok: true; booking: Booking } | { ok: false; error: string };
  updateBookingStatus: (bookingId: string, status: BookingStatus) => boolean;
  confirmDietaryRestrictions: (bookingId: string) => { ok: boolean; message: string };
  confirmSimulatedPayment: (bookingId: string) => { ok: boolean; message: string };
  cancelBooking: (bookingId: string, reason?: string) => { ok: boolean; message: string };
  acceptProposal: (
    proposalId: string
  ) => { ok: boolean; message: string; booking?: Booking };
  requestQuote: (input: {
    chefId: string;
    serviceType: string;
    menuId?: string;
    menuTitle?: string;
    durationHours?: number;
    date: string;
    time: string;
    guests: number;
    address: string;
    dietaryNotes: string;
    allergies?: string[];
    ingredientProvider?: IngredientProvider;
    addons?: BookingAddon[];
    estimatedTotal: number;
  }) => QuoteProposal;
  updateProposalStatus: (proposalId: string, status: QuoteProposal['status']) => boolean;
  addReview: (review: Omit<Review, 'id' | 'date' | 'visible'>) => void;

  // Chat
  ensureConversationWithChef: (chefId: string) => string;
  sendMessage: (
    conversationId: string,
    payload: Omit<ChatMessage, 'id' | 'timestamp' | 'read'>
  ) => void;
  acceptProposalInChat: (
    conversationId: string,
    messageId: string
  ) => { ok: boolean; message: string; booking?: Booking };
  markConversationRead: (conversationId: string) => void;

  // Notifications
  markAllNotificationsRead: () => void;

  // Pro Management
  updateProChefProfile: (chefId: string, patch: Partial<Chef>) => void;
  addMenuToChef: (chefId: string, menu: Omit<ChefMenu, 'id'>) => void;
  deleteMenuFromChef: (chefId: string, menuId: string) => void;
  addDishToPortfolio: (dish: Omit<Dish, 'id'>) => void;
  createProProposal: (input: {
    chefId: string;
    clientName: string;
    serviceType: string;
    menuId?: string;
    menuTitle?: string;
    durationHours?: number;
    date: string;
    time: string;
    guests: number;
    allergies?: string[];
    dietaryNotes?: string;
    ingredientProvider?: IngredientProvider;
    addons?: BookingAddon[];
    estimatedTotal: number;
    chefNote: string;
  }) => QuoteProposal;
  toggleChefDateAvailability: (chefId: string, isoDate: string) => void;
  requestSimulatedWithdrawal: (amount: number, bankLabel: string) => boolean;
  switchProPlan: (planId: string) => void;
  toggleShoppingItem: (itemId: string) => void;
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'checked'>) => void;
  removeShoppingItem: (itemId: string) => void;

  // Admin Management
  setChefApproval: (chefId: string, status: Chef['approvalStatus'], demoCurated?: boolean) => void;
  toggleClientStatus: (clientId: string) => void;
  markPayoutPaid: (payoutId: string) => void;
  toggleCategoryActive: (categoryId: string) => void;
  toggleCouponActive: (code: string) => void;
  addCoupon: (coupon: Omit<Coupon, 'usageCount'>) => void;
  toggleReviewVisibility: (reviewId: string) => void;
  updateSupportTicketStatus: (ticketId: string, status: SupportTicket['status']) => void;
  updateReportStatus: (reportId: string, status: AdminReport['status']) => void;
  updateDisputeStatus: (disputeId: string, status: AdminDispute['status']) => void;
  updatePlatformSettings: (patch: Partial<PlatformSettings>) => void;

  // Demo utilities & Toasts
  resetDemoData: () => Promise<void>;
  toast: ToastItem | null;
  showToast: (title: string, message?: string, variant?: ToastItem['variant']) => void;
  dismissToast: () => void;
}

const DuChefContext = createContext<DuChefContextValue | null>(null);

export function migratePersistedState(
  parsed: Partial<PersistedState>,
  fallback: PersistedState
): PersistedState {
  const bookings: Booking[] = Array.isArray(parsed.bookings)
    ? parsed.bookings.map((b) => {
        const legacyStatus = (b as { status?: string }).status;
        const normalizedStatus: BookingStatus =
          legacyStatus === 'confirmado'
            ? 'aceito'
            : ((legacyStatus as BookingStatus) ?? 'solicitado');
        const baseSubtotalCents =
          typeof b.baseSubtotalCents === 'number'
            ? b.baseSubtotalCents
            : toCents(b.baseSubtotal ?? 0);
        const ingredientsCostCents =
          typeof b.ingredientsCostCents === 'number'
            ? b.ingredientsCostCents
            : toCents(b.ingredientsCost ?? 0);
        const travelFeeCents =
          typeof b.travelFeeCents === 'number'
            ? b.travelFeeCents
            : toCents(b.travelFee ?? 0);
        const addonsTotalCents =
          typeof b.addonsTotalCents === 'number'
            ? b.addonsTotalCents
            : toCents(b.addonsTotal ?? 0);
        const platformFeeCents =
          typeof b.platformFeeCents === 'number'
            ? b.platformFeeCents
            : toCents(b.platformFee ?? 0);
        const grossCents =
          baseSubtotalCents + ingredientsCostCents + travelFeeCents + addonsTotalCents;
        const platformCommissionCents =
          typeof b.platformCommissionCents === 'number'
            ? b.platformCommissionCents
            : Math.round((grossCents * 10) / 100);
        const discountAmountCents =
          typeof b.discountAmountCents === 'number'
            ? b.discountAmountCents
            : toCents(b.discountAmount ?? 0);
        const totalPriceCents =
          typeof b.totalPriceCents === 'number'
            ? b.totalPriceCents
            : toCents(b.totalPrice ?? 0);
        const chefNetPayoutCents =
          typeof b.chefNetPayoutCents === 'number'
            ? b.chefNetPayoutCents
            : Math.max(0, grossCents - platformCommissionCents);

        const sched =
          typeof b.endTime === 'string' && typeof b.durationHours === 'number'
            ? {
                endTime: b.endTime,
                durationHours: b.durationHours,
                prepMinutes: b.prepMinutes ?? 60,
                travelMinutes: b.travelMinutes ?? 30,
              }
            : computeServiceScheduleWindow({
                startTime: b.time || '20:00',
                durationHours: 4,
              });

        const dietaryConfirmationRequired = Boolean(b.dietaryConfirmationRequired);
        const paymentStatus =
          b.paymentStatus ??
          (normalizedStatus === 'cancelado'
            ? 'reembolsado_demo'
            : normalizedStatus === 'pago_simulado' ||
                normalizedStatus === 'preparo' ||
                normalizedStatus === 'a_caminho' ||
                normalizedStatus === 'em_andamento' ||
                normalizedStatus === 'concluido'
              ? 'simulado_pago'
              : 'pendente');

        return {
          ...b,
          status: normalizedStatus,
          endTime: sched.endTime,
          durationHours: sched.durationHours,
          prepMinutes: sched.prepMinutes,
          travelMinutes: sched.travelMinutes,
          allergies: Array.isArray(b.allergies) ? b.allergies : [],
          dietaryConfirmationRequired,
          dietaryConfirmedByChef:
            typeof b.dietaryConfirmedByChef === 'boolean'
              ? b.dietaryConfirmedByChef
              : !dietaryConfirmationRequired || normalizedStatus !== 'solicitado',
          travelFee: fromCents(travelFeeCents),
          platformCommission: fromCents(platformCommissionCents),
          chefNetPayout: fromCents(chefNetPayoutCents),
          baseSubtotalCents,
          ingredientsCostCents,
          travelFeeCents,
          addonsTotalCents,
          platformFeeCents,
          platformCommissionCents,
          discountAmountCents,
          totalPriceCents,
          chefNetPayoutCents,
          paymentStatus,
        };
      })
    : fallback.bookings;

  const proposals: QuoteProposal[] = Array.isArray(parsed.proposals)
    ? parsed.proposals.map((p) => ({
        ...p,
        allergies: Array.isArray(p.allergies) ? p.allergies : [],
        ingredientProvider: p.ingredientProvider ?? 'chef',
        addons: Array.isArray(p.addons) ? p.addons : [],
        estimatedTotalCents:
          typeof p.estimatedTotalCents === 'number'
            ? p.estimatedTotalCents
            : toCents(p.estimatedTotal ?? 0),
      }))
    : fallback.proposals;

  return {
    ...fallback,
    ...parsed,
    chefs: parsed.chefs?.length
      ? parsed.chefs.map((c) => ({
          ...c,
          maxGuests: typeof c.maxGuests === 'number' ? c.maxGuests : 18,
          verifiedDietaryTags: Array.isArray(c.verifiedDietaryTags) ? c.verifiedDietaryTags : [],
        }))
      : fallback.chefs,
    dishes: parsed.dishes?.length ? parsed.dishes : fallback.dishes,
    bookings,
    proposals,
    platformSettings: {
      ...fallback.platformSettings,
      ...(parsed.platformSettings ?? {}),
    },
  };
}

export function DuChefProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const stateRef = useRef<PersistedState>(state);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const commitState = useCallback((updater: PersistedState | ((prev: PersistedState) => PersistedState)) => {
    const next = typeof updater === 'function' ? updater(stateRef.current) : updater;
    stateRef.current = next;
    setState(next);
    return next;
  }, []);

  const showToast = useCallback(
    (title: string, message?: string, variant: ToastItem['variant'] = 'success') => {
      const id = generateUniqueId('toast');
      setToast({ id, title, message, variant });
    },
    []
  );

  const dismissToast = useCallback(() => setToast(null), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => {
      setToast((cur) => (cur?.id === toast.id ? null : cur));
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          commitState((prev) => migratePersistedState(parsed, prev));
        }
      } catch {
        // ignore storage errors
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, [commitState]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const palette = useMemo(
    () => (state.themeMode === 'dark' ? darkPalette : lightPalette),
    [state.themeMode]
  );

  const toggleTheme = useCallback(() => {
    commitState((s) => ({ ...s, themeMode: s.themeMode === 'dark' ? 'light' : 'dark' }));
  }, [commitState]);

  const setRole = useCallback(
    (role: UserRole) => {
      commitState((s) => ({ ...s, role }));
    },
    [commitState]
  );

  const updateUserProfile = useCallback(
    (patch: Partial<UserProfile>) => {
      commitState((s) => ({ ...s, userProfile: { ...s.userProfile, ...patch } }));
    },
    [commitState]
  );

  const toggleFavoriteChef = useCallback(
    (chefId: string) => {
      commitState((s) => {
        const exists = s.favoriteChefIds.includes(chefId);
        return {
          ...s,
          favoriteChefIds: exists
            ? s.favoriteChefIds.filter((id) => id !== chefId)
            : [...s.favoriteChefIds, chefId],
        };
      });
    },
    [commitState]
  );

  const toggleCompareChef = useCallback(
    (chefId: string) => {
      commitState((s) => {
        if (s.compareChefIds.includes(chefId)) {
          return { ...s, compareChefIds: s.compareChefIds.filter((id) => id !== chefId) };
        }
        if (s.compareChefIds.length >= 3) {
          showToast('Limite de comparação', 'Compare até 3 profissionais por vez.', 'warning');
          return s;
        }
        return { ...s, compareChefIds: [...s.compareChefIds, chefId] };
      });
    },
    [commitState, showToast]
  );

  const clearCompareChefs = useCallback(() => {
    commitState((s) => ({ ...s, compareChefIds: [] }));
  }, [commitState]);

  const createBooking = useCallback(
    (
      input: BookingDraftInput
    ): { ok: true; booking: Booking } | { ok: false; error: string } => {
      const res = applyCreateBooking(stateRef.current, input);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return res.ok ? { ok: true, booking: res.booking } : { ok: false, error: res.error };
    },
    [commitState, showToast]
  );

  const confirmDietaryRestrictions = useCallback(
    (bookingId: string): { ok: boolean; message: string } => {
      const res = applyConfirmDietaryRestrictions(stateRef.current, bookingId);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return { ok: res.ok, message: res.message };
    },
    [commitState, showToast]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, nextStatus: BookingStatus): boolean => {
      const res = applyUpdateBookingStatus(stateRef.current, bookingId, nextStatus);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return res.ok;
    },
    [commitState, showToast]
  );

  const confirmSimulatedPayment = useCallback(
    (bookingId: string): { ok: boolean; message: string } => {
      const res = applyConfirmSimulatedPayment(stateRef.current, bookingId);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return { ok: res.ok, message: res.message };
    },
    [commitState, showToast]
  );

  const cancelBooking = useCallback(
    (bookingId: string, reason = 'Cancelado pelo usuário (Demo)'): { ok: boolean; message: string } => {
      const res = applyCancelBooking(stateRef.current, bookingId, reason);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return { ok: res.ok, message: res.message };
    },
    [commitState, showToast]
  );

  const acceptProposal = useCallback(
    (proposalId: string): { ok: boolean; message: string; booking?: Booking } => {
      const res = applyAcceptProposal(stateRef.current, proposalId);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return { ok: res.ok, message: res.message, booking: res.booking };
    },
    [commitState, showToast]
  );

  const requestQuote = useCallback(
    (input: {
      chefId: string;
      serviceType: string;
      menuId?: string;
      menuTitle?: string;
      durationHours?: number;
      date: string;
      time: string;
      guests: number;
      address: string;
      dietaryNotes: string;
      allergies?: string[];
      ingredientProvider?: IngredientProvider;
      addons?: BookingAddon[];
      estimatedTotal: number;
    }): QuoteProposal => {
      const cleanTotal = Number.isFinite(input.estimatedTotal) ? Math.max(0, input.estimatedTotal) : 0;
      const proposal: QuoteProposal = {
        id: generateUniqueId('prop'),
        code: generateUniqueProposalCode(stateRef.current.proposals.map((p) => p.code)),
        chefId: input.chefId,
        clientName: stateRef.current.userProfile.name,
        serviceType: input.serviceType,
        menuId: input.menuId,
        menuTitle: input.menuTitle,
        durationHours: input.durationHours,
        date: input.date,
        time: input.time,
        guests: Number.isInteger(input.guests) ? Math.max(1, input.guests) : 6,
        address: input.address,
        dietaryNotes: input.dietaryNotes || 'Sem restrições.',
        allergies: input.allergies ? [...input.allergies] : [],
        ingredientProvider: input.ingredientProvider ?? 'chef',
        addons: input.addons ? input.addons.map((a) => ({ ...a })) : [],
        estimatedTotal: cleanTotal,
        estimatedTotalCents: toCents(cleanTotal),
        chefNote: 'Aguardando proposta personalizada do chef.',
        status: 'solicitado',
        createdAt: formatDateIso(new Date()),
      };
      commitState((s) => ({
        ...s,
        proposals: [proposal, ...s.proposals],
      }));
      showToast('Orçamento solicitado!', `${proposal.code} enviado ao chef.`);
      return proposal;
    },
    [commitState, showToast]
  );

  const updateProposalStatus = useCallback(
    (proposalId: string, status: QuoteProposal['status']): boolean => {
      const res = applyUpdateProposalStatus(stateRef.current, proposalId, status);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return res.ok;
    },
    [commitState, showToast]
  );

  const addReview = useCallback(
    (input: Omit<Review, 'id' | 'date' | 'visible'>) => {
      const review: Review = {
        ...input,
        id: `rev-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        visible: true,
      };
      commitState((s) => {
        const nextReviews = [review, ...s.reviews];
        const chefReviews = nextReviews.filter((r) => r.chefId === input.chefId && r.visible);
        const avg =
          chefReviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, chefReviews.length);
        return {
          ...s,
          reviews: nextReviews,
          bookings: input.bookingId
            ? s.bookings.map((b) => (b.id === input.bookingId ? { ...b, reviewed: true } : b))
            : s.bookings,
          chefs: s.chefs.map((c) =>
            c.id === input.chefId
              ? { ...c, rating: Number(avg.toFixed(2)), reviewCount: c.reviewCount + 1 }
              : c
          ),
        };
      });
      showToast('Avaliação publicada!', 'Obrigado pelo seu comentário.');
    },
    [commitState, showToast]
  );

  const ensureConversationWithChef = useCallback(
    (chefId: string): string => {
      const current = stateRef.current;
      const existing = current.conversations.find((c) => c.chefId === chefId);
      if (existing) return existing.id;
      const newId = `conv-${Date.now()}`;
      const chef = current.chefs.find((c) => c.id === chefId);
      const newConv: Conversation = {
        id: newId,
        chefId,
        clientName: current.userProfile.name,
        clientAvatar: current.conversations[0]?.clientAvatar ?? '',
        unreadCount: 0,
        lastUpdated: 'Agora',
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'pro',
            kind: 'text',
            text: `Olá ${current.userProfile.name.split(' ')[0]}! Sou ${chef?.name ?? 'seu chef'}. Como posso ajudar no seu evento?`,
            timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            read: true,
          },
        ],
      };
      commitState((s) => ({ ...s, conversations: [newConv, ...s.conversations] }));
      return newId;
    },
    [commitState]
  );

  const sendMessage = useCallback(
    (conversationId: string, payload: Omit<ChatMessage, 'id' | 'timestamp' | 'read'>) => {
      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const msg: ChatMessage = { ...payload, id: `m-${Date.now()}`, timestamp: now, read: true };
      commitState((s) => ({
        ...s,
        conversations: s.conversations.map((conv) =>
          conv.id === conversationId
            ? { ...conv, lastUpdated: now, messages: [...conv.messages, msg] }
            : conv
        ),
      }));

      setTimeout(() => {
        const replySender = payload.sender === 'client' ? 'pro' : 'client';
        const replyText =
          replySender === 'pro'
            ? payload.kind === 'proposal'
              ? 'Recebemos sua solicitação de orçamento! Posso personalizar os pratos conforme preferir.'
              : 'Combinado! Já anotei aqui para o planejamento do seu atendimento.'
            : 'Perfeito, obrigado pelo retorno rápido!';
        const replyTime = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
        commitState((s) => ({
          ...s,
          conversations: s.conversations.map((conv) =>
            conv.id === conversationId
              ? {
                  ...conv,
                  lastUpdated: replyTime,
                  messages: [
                    ...conv.messages,
                    { id: `m-auto-${Date.now()}`, sender: replySender, kind: 'text', text: replyText, timestamp: replyTime, read: true },
                  ],
                }
              : conv
          ),
        }));
      }, 750);
    },
    [commitState]
  );

  const acceptProposalInChat = useCallback(
    (conversationId: string, messageId: string): { ok: boolean; message: string; booking?: Booking } => {
      const current = stateRef.current;
      const conv = current.conversations.find((c) => c.id === conversationId);
      const targetMsg = conv?.messages.find((m) => m.id === messageId);
      if (!conv || !targetMsg?.proposalData) {
        return { ok: false, message: 'Proposta não encontrada nesta conversa.' };
      }
      if (targetMsg.proposalData.status === 'aceita') {
        const msg = 'Esta proposta já foi aceita.';
        showToast('Proposta já aceita', msg, 'info');
        return { ok: false, message: msg };
      }
      const linkedPropId = targetMsg.proposalData.proposalId;
      let createdBooking: Booking | undefined;
      if (linkedPropId) {
        const res = applyAcceptProposal(stateRef.current, linkedPropId);
        if (!res.ok) {
          showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
          return { ok: false, message: res.message };
        }
        commitState((prev) => ({
          ...res.state,
          conversations: (res.state.conversations ?? prev.conversations).map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: c.messages.map((m) =>
                    m.id === messageId && m.proposalData
                      ? { ...m, proposalData: { ...m.proposalData, status: 'aceita' } }
                      : m
                  ),
                }
              : c
          ),
        }));
        createdBooking = res.booking;
        showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
        return { ok: true, message: res.message, booking: createdBooking };
      }
      commitState((s) => ({
        ...s,
        conversations: s.conversations.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: c.messages.map((m) =>
                  m.id === messageId && m.proposalData
                    ? { ...m, proposalData: { ...m.proposalData, status: 'aceita' } }
                    : m
                ),
              }
            : c
        ),
      }));
      showToast('Orçamento aceito!', 'Você pode concluir o pagamento simulado em Reservas.');
      return { ok: true, message: 'Proposta aceita!' };
    },
    [commitState, showToast]
  );

  const markConversationRead = useCallback(
    (conversationId: string) => {
      commitState((s) => ({
        ...s,
        conversations: s.conversations.map((conv) =>
          conv.id === conversationId
            ? { ...conv, unreadCount: 0, messages: conv.messages.map((m) => ({ ...m, read: true })) }
            : conv
        ),
      }));
    },
    [commitState]
  );

  const markAllNotificationsRead = useCallback(() => {
    commitState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  }, [commitState]);

  const updateProChefProfile = useCallback(
    (chefId: string, patch: Partial<Chef>) => {
      commitState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => (c.id === chefId ? { ...c, ...patch } : c)),
      }));
      showToast('Perfil atualizado', 'Alterações salvas localmente.');
    },
    [commitState, showToast]
  );

  const addMenuToChef = useCallback(
    (chefId: string, menu: Omit<ChefMenu, 'id'>) => {
      const full: ChefMenu = { ...menu, id: `menu-${Date.now()}` };
      commitState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => (c.id === chefId ? { ...c, menus: [full, ...c.menus] } : c)),
      }));
      showToast('Cardápio criado!', `"${menu.title}" já está visível para os clientes.`);
    },
    [commitState, showToast]
  );

  const deleteMenuFromChef = useCallback(
    (chefId: string, menuId: string) => {
      commitState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId ? { ...c, menus: c.menus.filter((m) => m.id !== menuId) } : c
        ),
      }));
      showToast('Cardápio removido', 'O menu foi retirado do seu perfil demonstrativo.');
    },
    [commitState, showToast]
  );

  const addDishToPortfolio = useCallback(
    (dish: Omit<Dish, 'id'>) => {
      const full: Dish = { ...dish, id: `dish-${Date.now()}` };
      commitState((s) => ({
        ...s,
        dishes: [full, ...s.dishes],
      }));
      showToast('Prato adicionado!', `"${dish.name}" entrou no seu portfólio.`);
    },
    [commitState, showToast]
  );

  const createProProposal = useCallback(
    (input: {
      chefId: string;
      clientName: string;
      serviceType: string;
      menuId?: string;
      menuTitle?: string;
      durationHours?: number;
      date: string;
      time: string;
      guests: number;
      allergies?: string[];
      dietaryNotes?: string;
      ingredientProvider?: IngredientProvider;
      addons?: BookingAddon[];
      estimatedTotal: number;
      chefNote: string;
    }): QuoteProposal => {
      const cleanTotal = Number.isFinite(input.estimatedTotal) ? Math.max(0, input.estimatedTotal) : 0;
      const cleanGuests = Number.isInteger(input.guests) ? Math.max(1, input.guests) : 6;
      const code = generateUniqueProposalCode(stateRef.current.proposals.map((p) => p.code));
      const proposal: QuoteProposal = {
        id: generateUniqueId('prop'),
        code,
        chefId: input.chefId,
        clientName: input.clientName.trim() || 'Cliente Demo',
        serviceType: input.serviceType,
        menuId: input.menuId,
        menuTitle: input.menuTitle,
        durationHours: input.durationHours,
        date: input.date,
        time: input.time,
        guests: cleanGuests,
        address: stateRef.current.userProfile.address || 'Local a combinar no chat',
        dietaryNotes: input.dietaryNotes?.trim() || 'A definir conforme preferência do cliente',
        allergies: input.allergies ? [...input.allergies] : [],
        ingredientProvider: input.ingredientProvider ?? 'chef',
        addons: input.addons ? input.addons.map((a) => ({ ...a })) : [],
        estimatedTotal: cleanTotal,
        estimatedTotalCents: toCents(cleanTotal),
        chefNote: input.chefNote.trim() || 'Proposta personalizada enviada pelo chef.',
        status: 'enviada',
        createdAt: formatDateIso(new Date()),
      };
      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const chatMsg: ChatMessage = {
        id: generateUniqueId('m-prop'),
        sender: 'pro',
        kind: 'proposal',
        text: `Proposta ${code} enviada: ${input.menuTitle ?? input.serviceType} para ${cleanGuests} convidados em ${input.date}.`,
        proposalData: {
          proposalId: proposal.id,
          title: `${input.menuTitle ?? input.serviceType} (${code})`,
          date: `${input.date} · ${input.time}`,
          guests: cleanGuests,
          totalPrice: cleanTotal,
          status: 'enviada',
        },
        timestamp: now,
        read: false,
      };
      commitState((s) => {
        const hasConv = s.conversations.some((c) => c.chefId === input.chefId);
        const conversations = hasConv
          ? s.conversations.map((conv) =>
              conv.chefId === input.chefId
                ? { ...conv, lastUpdated: now, messages: [...conv.messages, chatMsg] }
                : conv
            )
          : [
              {
                id: generateUniqueId('conv'),
                chefId: input.chefId,
                clientName: proposal.clientName,
                clientAvatar: s.conversations[0]?.clientAvatar ?? '',
                unreadCount: 1,
                lastUpdated: now,
                messages: [chatMsg],
              },
              ...s.conversations,
            ];
        return {
          ...s,
          proposals: [proposal, ...s.proposals],
          conversations,
        };
      });
      showToast('Proposta enviada no chat!', `${code} encaminhada para ${proposal.clientName}.`);
      return proposal;
    },
    [commitState, showToast]
  );

  const toggleChefDateAvailability = useCallback(
    (chefId: string, isoDate: string) => {
      commitState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => {
          if (c.id !== chefId) return c;
          const has = c.availableDates.includes(isoDate);
          return {
            ...c,
            availableDates: has
              ? c.availableDates.filter((d) => d !== isoDate)
              : [...c.availableDates, isoDate].sort(),
          };
        }),
      }));
    },
    [commitState]
  );

  const requestSimulatedWithdrawal = useCallback(
    (amount: number, bankLabel: string): boolean => {
      const res = applySimulatedWithdrawal(stateRef.current, amount, bankLabel);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
      return res.ok;
    },
    [commitState, showToast]
  );

  const switchProPlan = useCallback(
    (planId: string) => {
      commitState((s) => ({ ...s, proSettings: { ...s.proSettings, activePlanId: planId } }));
      showToast('Plano atualizado (Demo)', 'Alteração aplicada na demonstração.');
    },
    [commitState, showToast]
  );

  const toggleShoppingItem = useCallback(
    (itemId: string) => {
      commitState((s) => ({
        ...s,
        proSettings: {
          ...s.proSettings,
          shoppingList: s.proSettings.shoppingList.map((i) =>
            i.id === itemId ? { ...i, checked: !i.checked } : i
          ),
        },
      }));
    },
    [commitState]
  );

  const addShoppingItem = useCallback(
    (item: Omit<ShoppingItem, 'id' | 'checked'>) => {
      commitState((s) => ({
        ...s,
        proSettings: {
          ...s.proSettings,
          shoppingList: [{ ...item, id: `shop-${Date.now()}`, checked: false }, ...s.proSettings.shoppingList],
        },
      }));
      showToast('Item adicionado', item.name);
    },
    [commitState, showToast]
  );

  const removeShoppingItem = useCallback(
    (itemId: string) => {
      commitState((s) => ({
        ...s,
        proSettings: {
          ...s.proSettings,
          shoppingList: s.proSettings.shoppingList.filter((i) => i.id !== itemId),
        },
      }));
    },
    [commitState]
  );

  const setChefApproval = useCallback(
    (chefId: string, status: Chef['approvalStatus'], demoCurated?: boolean) => {
      commitState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId
            ? { ...c, approvalStatus: status, demoCurated: demoCurated ?? status === 'approved' }
            : c
        ),
      }));
      showToast('Status atualizado', `Profissional marcado como ${status}.`);
    },
    [commitState, showToast]
  );

  const toggleClientStatus = useCallback(
    (clientId: string) => {
      commitState((s) => ({
        ...s,
        adminClients: s.adminClients.map((client) =>
          client.id === clientId
            ? { ...client, status: client.status === 'ativo' ? 'inativo' : 'ativo' }
            : client
        ),
      }));
      showToast('Status do cliente alterado', 'Atualização aplicada na base demonstrativa.');
    },
    [commitState, showToast]
  );

  const markPayoutPaid = useCallback(
    (payoutId: string) => {
      const res = applyMarkPayoutPaid(stateRef.current, payoutId);
      if (res.ok) commitState(res.state);
      showToast(res.feedback.title, res.feedback.message, res.feedback.variant);
    },
    [commitState, showToast]
  );

  const toggleCategoryActive = useCallback(
    (categoryId: string) => {
      commitState((s) => ({
        ...s,
        categories: s.categories.map((cat) =>
          cat.id === categoryId ? { ...cat, active: !cat.active } : cat
        ),
      }));
    },
    [commitState]
  );

  const toggleCouponActive = useCallback(
    (code: string) => {
      commitState((s) => ({
        ...s,
        coupons: s.coupons.map((c) => (c.code === code ? { ...c, active: !c.active } : c)),
      }));
    },
    [commitState]
  );

  const addCoupon = useCallback(
    (coupon: Omit<Coupon, 'usageCount'>) => {
      const normalized = coupon.code.trim().toUpperCase();
      commitState((s) => ({
        ...s,
        coupons: [{ ...coupon, code: normalized, usageCount: 0 }, ...s.coupons],
      }));
      showToast('Cupom criado!', `${normalized} pronto para uso no checkout.`);
    },
    [commitState, showToast]
  );

  const toggleReviewVisibility = useCallback(
    (reviewId: string) => {
      commitState((s) => ({
        ...s,
        reviews: s.reviews.map((r) => (r.id === reviewId ? { ...r, visible: !r.visible } : r)),
      }));
    },
    [commitState]
  );

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicket['status']) => {
      commitState((s) => ({
        ...s,
        supportTickets: s.supportTickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
      }));
      showToast('Chamado atualizado', `Status: ${status}.`, 'info');
    },
    [commitState, showToast]
  );

  const updateReportStatus = useCallback(
    (reportId: string, status: AdminReport['status']) => {
      commitState((s) => ({
        ...s,
        reports: s.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
      showToast('Denúncia atualizada', `Status: ${status}.`, 'info');
    },
    [commitState, showToast]
  );

  const updateDisputeStatus = useCallback(
    (disputeId: string, status: AdminDispute['status']) => {
      commitState((s) => ({
        ...s,
        disputes: s.disputes.map((d) => (d.id === disputeId ? { ...d, status } : d)),
      }));
      showToast('Disputa atualizada', `Status: ${status}.`, 'info');
    },
    [commitState, showToast]
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      commitState((s) => ({
        ...s,
        platformSettings: { ...s.platformSettings, ...patch },
      }));
      showToast('Configurações salvas', 'Parâmetros atualizados.');
    },
    [commitState, showToast]
  );

  const resetDemoData = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    commitState(createInitialState());
    showToast('Dados restaurados!', 'A demonstração voltou ao estado inicial.');
  }, [commitState, showToast]);

  const value: DuChefContextValue = {
    hydrated,
    themeMode: state.themeMode,
    palette,
    toggleTheme,
    role: state.role,
    setRole,
    userProfile: state.userProfile,
    updateUserProfile,
    chefs: state.chefs,
    dishes: state.dishes,
    experiences: SEED_EXPERIENCES,
    categories: state.categories,
    reviews: state.reviews,
    bookings: state.bookings,
    proposals: state.proposals,
    conversations: state.conversations,
    notifications: state.notifications,
    coupons: state.coupons,
    proPlans: PRO_PLANS,
    adminClients: state.adminClients,
    payouts: state.payouts,
    supportTickets: state.supportTickets,
    reports: state.reports,
    disputes: state.disputes,
    proSettings: state.proSettings,
    platformSettings: state.platformSettings,
    favoriteChefIds: state.favoriteChefIds,
    toggleFavoriteChef,
    compareChefIds: state.compareChefIds,
    toggleCompareChef,
    clearCompareChefs,
    createBooking,
    updateBookingStatus,
    confirmDietaryRestrictions,
    confirmSimulatedPayment,
    cancelBooking,
    acceptProposal,
    requestQuote,
    updateProposalStatus,
    addReview,
    ensureConversationWithChef,
    sendMessage,
    acceptProposalInChat,
    markConversationRead,
    markAllNotificationsRead,
    updateProChefProfile,
    addMenuToChef,
    deleteMenuFromChef,
    addDishToPortfolio,
    createProProposal,
    toggleChefDateAvailability,
    requestSimulatedWithdrawal,
    switchProPlan,
    toggleShoppingItem,
    addShoppingItem,
    removeShoppingItem,
    setChefApproval,
    toggleClientStatus,
    markPayoutPaid,
    toggleCategoryActive,
    toggleCouponActive,
    addCoupon,
    toggleReviewVisibility,
    updateSupportTicketStatus,
    updateReportStatus,
    updateDisputeStatus,
    updatePlatformSettings,
    resetDemoData,
    toast,
    showToast,
    dismissToast,
  };

  return <DuChefContext.Provider value={value}>{children}</DuChefContext.Provider>;
}

export function useDuChef() {
  const ctx = useContext(DuChefContext);
  if (!ctx) throw new Error('useDuChef must be used inside DuChefProvider');
  return ctx;
}

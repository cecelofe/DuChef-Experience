import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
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
  BOOKING_STATUS_META,
  BookingDraftInput,
  canTransitionBookingStatus,
  generateUniqueBookingCode,
  generateUniqueId,
  generateUniqueProposalCode,
  hasScheduleConflict,
  validateBookingCreation,
} from '@/src/services/bookingRules';
import { calculateBookingPrice, fromCents, toCents } from '@/src/services/pricing';
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from '@/src/theme/tokens';
import { formatDateIso } from '@/src/utils/dates';
import {
  AdminClient,
  AdminDispute,
  AdminPayout,
  AdminReport,
  AppNotification,
  Booking,
  BookingStatus,
  Category,
  ChatMessage,
  Chef,
  ChefMenu,
  Conversation,
  Coupon,
  Dish,
  Experience,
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

const STORAGE_KEY = '@duchef_v2_1_clean';

export interface ToastItem {
  id: string;
  title: string;
  message?: string;
  variant: 'success' | 'info' | 'warning' | 'error';
}

interface PersistedState {
  themeMode: ThemeMode;
  role: UserRole;
  userProfile: UserProfile;
  favoriteChefIds: string[];
  compareChefIds: string[];
  chefs: Chef[];
  dishes: Dish[];
  categories: Category[];
  reviews: Review[];
  bookings: Booking[];
  proposals: QuoteProposal[];
  conversations: Conversation[];
  notifications: AppNotification[];
  coupons: Coupon[];
  adminClients: AdminClient[];
  payouts: AdminPayout[];
  supportTickets: SupportTicket[];
  reports: AdminReport[];
  disputes: AdminDispute[];
  proSettings: ProSettings;
  platformSettings: PlatformSettings;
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
  confirmSimulatedPayment: (bookingId: string) => { ok: boolean; message: string };
  cancelBooking: (bookingId: string, reason?: string) => { ok: boolean; message: string };
  acceptProposal: (
    proposalId: string
  ) => { ok: boolean; message: string; booking?: Booking };
  requestQuote: (input: {
    chefId: string;
    serviceType: string;
    date: string;
    time: string;
    guests: number;
    address: string;
    dietaryNotes: string;
    estimatedTotal: number;
  }) => QuoteProposal;
  updateProposalStatus: (proposalId: string, status: QuoteProposal['status']) => void;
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
    date: string;
    time: string;
    guests: number;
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

        return {
          ...b,
          status: normalizedStatus,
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
          paymentStatus:
            b.paymentStatus ??
            (normalizedStatus === 'cancelado'
              ? 'reembolsado_demo'
              : normalizedStatus === 'pago_simulado' ||
                  normalizedStatus === 'preparo' ||
                  normalizedStatus === 'a_caminho' ||
                  normalizedStatus === 'em_andamento' ||
                  normalizedStatus === 'concluido'
                ? 'simulado_pago'
                : 'pendente'),
        };
      })
    : fallback.bookings;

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
    platformSettings: {
      ...fallback.platformSettings,
      ...(parsed.platformSettings ?? {}),
    },
  };
}

export function DuChefProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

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
          setState((prev) => migratePersistedState(parsed, prev));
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
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => {});
  }, [state, hydrated]);

  const palette = useMemo(
    () => (state.themeMode === 'dark' ? darkPalette : lightPalette),
    [state.themeMode]
  );

  const toggleTheme = useCallback(() => {
    setState((s) => ({ ...s, themeMode: s.themeMode === 'dark' ? 'light' : 'dark' }));
  }, []);

  const setRole = useCallback((role: UserRole) => {
    setState((s) => ({ ...s, role }));
  }, []);

  const updateUserProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((s) => ({ ...s, userProfile: { ...s.userProfile, ...patch } }));
  }, []);

  const toggleFavoriteChef = useCallback((chefId: string) => {
    setState((s) => {
      const exists = s.favoriteChefIds.includes(chefId);
      return {
        ...s,
        favoriteChefIds: exists
          ? s.favoriteChefIds.filter((id) => id !== chefId)
          : [...s.favoriteChefIds, chefId],
      };
    });
  }, []);

  const toggleCompareChef = useCallback(
    (chefId: string) => {
      setState((s) => {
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
    [showToast]
  );

  const clearCompareChefs = useCallback(() => {
    setState((s) => ({ ...s, compareChefIds: [] }));
  }, []);

  const createBooking = useCallback(
    (
      input: BookingDraftInput
    ): { ok: true; booking: Booking } | { ok: false; error: string } => {
      const validation = validateBookingCreation(input, {
        chefs: state.chefs,
        bookings: state.bookings,
        coupons: state.coupons,
        commissionPercent: state.platformSettings.commissionPercent,
        clientServiceFeePercent: state.platformSettings.clientServiceFeePercent,
      });
      if (!validation.ok) {
        showToast('Não foi possível enviar', validation.error, 'error');
        return { ok: false, error: validation.error };
      }

      const { chef, menuTitle, pricing, appliedCoupon, dietaryConfirmationRequired } = validation;
      const newCode = generateUniqueBookingCode(state.bookings.map((b) => b.code));
      const newBooking: Booking = {
        id: generateUniqueId('bk'),
        code: newCode,
        chefId: chef.id,
        clientName: input.clientName.trim(),
        serviceType: input.serviceType,
        menuId: input.menuId,
        menuTitle,
        selectedDishIds: input.selectedDishIds,
        date: input.date,
        time: input.time,
        guests: input.guests,
        address: input.address.trim(),
        dietaryNotes: input.dietaryNotes.trim() || 'Sem observações adicionais.',
        allergies: input.allergies,
        dietaryConfirmationRequired,
        ingredientProvider: input.ingredientProvider,
        addons: input.addons,
        baseSubtotal: pricing.baseSubtotal,
        ingredientsCost: pricing.ingredientsCost,
        travelFee: pricing.travelFee,
        addonsTotal: pricing.addonsTotal,
        platformFee: pricing.platformFee,
        platformCommission: pricing.platformCommission,
        discountAmount: pricing.discountAmount,
        couponCode: pricing.discountAmountCents > 0 ? appliedCoupon?.code : undefined,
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
        paymentMethod: input.paymentMethod,
        paymentStatus: 'pendente',
        status: 'solicitado',
        createdAt: formatDateIso(new Date()),
        reviewed: false,
      };

      setState((s) => {
        const nextCoupons = newBooking.couponCode
          ? s.coupons.map((c) =>
              c.code.toUpperCase() === newBooking.couponCode?.toUpperCase()
                ? { ...c, usageCount: c.usageCount + 1 }
                : c
            )
          : s.coupons;
        return {
          ...s,
          bookings: [newBooking, ...s.bookings],
          coupons: nextCoupons,
          notifications: [
            {
              id: generateUniqueId('not'),
              title: `Solicitação ${newBooking.code} enviada`,
              body: `${chef.name} recebeu seu pedido para ${newBooking.guests} pessoas (aguardando aprovação).`,
              time: 'Agora',
              read: false,
              audience: 'all',
              route: `/booking/${newBooking.id}`,
            },
            ...s.notifications,
          ],
        };
      });

      showToast(
        'Solicitação enviada ao chef!',
        `Código ${newBooking.code} aguardando aprovação antes do pagamento simulado.`,
        'info'
      );
      return { ok: true, booking: newBooking };
    },
    [
      state.chefs,
      state.bookings,
      state.coupons,
      state.platformSettings.commissionPercent,
      state.platformSettings.clientServiceFeePercent,
      showToast,
    ]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, nextStatus: BookingStatus): boolean => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return false;
      if (!canTransitionBookingStatus(target.status, nextStatus)) {
        showToast(
          'Transição não permitida',
          `Não é possível alterar de "${BOOKING_STATUS_META[target.status].label}" para "${BOOKING_STATUS_META[nextStatus].label}".`,
          'warning'
        );
        return false;
      }

      setState((s) => {
        const updatedBookings = s.bookings.map((b) =>
          b.id === bookingId ? { ...b, status: nextStatus } : b
        );
        // Move chef payout into available balance if concluded and active chef matches
        let proSettings = s.proSettings;
        let payouts = s.payouts;
        if (nextStatus === 'concluido') {
          payouts = s.payouts.map((p) =>
            p.bookingCode === target.code ? { ...p, status: 'pago' } : p
          );
          if (target.chefId === s.proSettings.activeChefId && target.paymentStatus === 'simulado_pago') {
            const walletCents = toCents(s.proSettings.walletBalance) + target.chefNetPayoutCents;
            const pendingCents = Math.max(
              0,
              toCents(s.proSettings.pendingBalance) - target.chefNetPayoutCents
            );
            proSettings = {
              ...s.proSettings,
              walletBalance: fromCents(walletCents),
              pendingBalance: fromCents(pendingCents),
              transactions: s.proSettings.transactions.map((tx) =>
                tx.title.includes(target.code) ? { ...tx, status: 'disponivel' } : tx
              ),
            };
          }
        }
        return { ...s, bookings: updatedBookings, payouts, proSettings };
      });

      showToast('Status atualizado', BOOKING_STATUS_META[nextStatus].label, 'info');
      return true;
    },
    [state.bookings, showToast]
  );

  const confirmSimulatedPayment = useCallback(
    (bookingId: string): { ok: boolean; message: string } => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) {
        return { ok: false, message: 'Reserva não encontrada.' };
      }
      if (target.paymentStatus === 'simulado_pago') {
        const msg = 'Pagamento simulado já foi confirmado para esta reserva.';
        showToast('Pagamento já confirmado', msg, 'warning');
        return { ok: false, message: msg };
      }
      if (target.status !== 'aceito') {
        const msg = 'O chef precisa aceitar a solicitação antes do pagamento simulado.';
        showToast('Aguardando aprovação', msg, 'warning');
        return { ok: false, message: msg };
      }

      const chef = state.chefs.find((c) => c.id === target.chefId);
      const grossCents =
        target.baseSubtotalCents +
        target.ingredientsCostCents +
        target.travelFeeCents +
        target.addonsTotalCents;

      setState((s) => {
        const existingPayout = s.payouts.some((p) => p.bookingCode === target.code);
        const payouts: AdminPayout[] = existingPayout
          ? s.payouts
          : [
              {
                id: generateUniqueId('pay'),
                chefId: target.chefId,
                chefName: chef?.name ?? 'Chef',
                bookingCode: target.code,
                grossAmount: fromCents(grossCents),
                commissionAmount: target.platformCommission,
                netAmount: target.chefNetPayout,
                date: target.date,
                status: 'pendente',
              },
              ...s.payouts,
            ];

        const nextPendingCents =
          target.chefId === s.proSettings.activeChefId
            ? toCents(s.proSettings.pendingBalance) + target.chefNetPayoutCents
            : toCents(s.proSettings.pendingBalance);

        const nextTransactions =
          target.chefId === s.proSettings.activeChefId
            ? [
                {
                  id: generateUniqueId('tx'),
                  title: `Evento ${target.code} · ${target.clientName}`,
                  date: new Date().toLocaleDateString('pt-BR'),
                  amount: target.chefNetPayout,
                  type: 'credito' as const,
                  status: 'processando' as const,
                },
                ...s.proSettings.transactions,
              ]
            : s.proSettings.transactions;

        return {
          ...s,
          bookings: s.bookings.map((b) =>
            b.id === bookingId
              ? { ...b, status: 'pago_simulado', paymentStatus: 'simulado_pago' }
              : b
          ),
          payouts,
          proSettings: {
            ...s.proSettings,
            pendingBalance: fromCents(nextPendingCents),
            transactions: nextTransactions,
          },
        };
      });

      const okMsg = `Pagamento demonstrativo de ${target.code} registrado sem cobrança real.`;
      showToast('Pagamento simulado confirmado!', okMsg);
      return { ok: true, message: okMsg };
    },
    [state.bookings, state.chefs, showToast]
  );

  const cancelBooking = useCallback(
    (bookingId: string, reason = 'Cancelado pelo usuário (Demo)'): { ok: boolean; message: string } => {
      const target = state.bookings.find((b) => b.id === bookingId);
      if (!target) return { ok: false, message: 'Reserva não encontrada.' };
      if (!canTransitionBookingStatus(target.status, 'cancelado')) {
        const msg = 'Esta reserva já está finalizada e não pode ser cancelada.';
        showToast('Não cancelável', msg, 'warning');
        return { ok: false, message: msg };
      }

      setState((s) => {
        const wasPaid = target.paymentStatus === 'simulado_pago';
        const nextPendingCents =
          wasPaid && target.chefId === s.proSettings.activeChefId
            ? Math.max(0, toCents(s.proSettings.pendingBalance) - target.chefNetPayoutCents)
            : toCents(s.proSettings.pendingBalance);

        return {
          ...s,
          bookings: s.bookings.map((b) =>
            b.id === bookingId
              ? {
                  ...b,
                  status: 'cancelado',
                  paymentStatus: wasPaid ? 'reembolsado_demo' : b.paymentStatus,
                  cancelReason: reason,
                }
              : b
          ),
          payouts: s.payouts.filter((p) => p.bookingCode !== target.code),
          proSettings: {
            ...s.proSettings,
            pendingBalance: fromCents(nextPendingCents),
          },
        };
      });

      const msg =
        target.paymentStatus === 'simulado_pago'
          ? `Reserva ${target.code} cancelada com estorno demonstrativo.`
          : `Reserva ${target.code} cancelada.`;
      showToast('Reserva cancelada', msg, 'info');
      return { ok: true, message: msg };
    },
    [state.bookings, showToast]
  );

  const acceptProposal = useCallback(
    (proposalId: string): { ok: boolean; message: string; booking?: Booking } => {
      const prop = state.proposals.find((p) => p.id === proposalId);
      if (!prop) return { ok: false, message: 'Proposta não encontrada.' };
      if (prop.status === 'aceita') {
        const msg = 'Esta proposta já foi aceita anteriormente.';
        showToast('Proposta já aceita', msg, 'info');
        return { ok: false, message: msg };
      }
      if (hasScheduleConflict(prop.chefId, prop.date, prop.time, state.bookings)) {
        const msg = 'O chef já possui outro compromisso nesta data e horário.';
        showToast('Conflito de agenda', msg, 'error');
        return { ok: false, message: msg };
      }

      const chef = state.chefs.find((c) => c.id === prop.chefId);
      const menu = chef?.menus[0];
      const guests = Math.max(menu?.minGuests ?? 2, prop.guests);
      const pricing = calculateBookingPrice({
        pricePerGuest: menu?.pricePerGuest ?? Math.round(prop.estimatedTotal / guests),
        guests,
        ingredientProvider: 'chef',
        addons: [],
        distanceKm: chef?.distanceKm ?? 0,
        commissionPercent: state.platformSettings.commissionPercent,
        clientServiceFeePercent: state.platformSettings.clientServiceFeePercent,
      });

      const booking: Booking = {
        id: generateUniqueId('bk'),
        code: generateUniqueBookingCode(state.bookings.map((b) => b.code)),
        chefId: prop.chefId,
        clientName: prop.clientName,
        serviceType: prop.serviceType,
        menuId: menu?.id ?? 'menu-proposta',
        menuTitle: menu?.title ?? prop.serviceType,
        selectedDishIds: [],
        date: prop.date,
        time: prop.time,
        guests,
        address: prop.address,
        dietaryNotes: prop.dietaryNotes,
        allergies: [],
        dietaryConfirmationRequired: false,
        ingredientProvider: 'chef',
        addons: [],
        baseSubtotal: pricing.baseSubtotal,
        ingredientsCost: pricing.ingredientsCost,
        travelFee: pricing.travelFee,
        addonsTotal: pricing.addonsTotal,
        platformFee: pricing.platformFee,
        platformCommission: pricing.platformCommission,
        discountAmount: pricing.discountAmount,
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
        paymentMethod: 'cartao_simulado',
        paymentStatus: 'pendente',
        status: 'aceito',
        createdAt: formatDateIso(new Date()),
        reviewed: false,
      };

      setState((s) => ({
        ...s,
        proposals: s.proposals.map((p) => (p.id === proposalId ? { ...p, status: 'aceita' } : p)),
        bookings: [booking, ...s.bookings],
        conversations: s.conversations.map((conv) => ({
          ...conv,
          messages: conv.messages.map((m) =>
            m.proposalData?.proposalId === proposalId && m.proposalData
              ? { ...m, proposalData: { ...m.proposalData, status: 'aceita' } }
              : m
          ),
        })),
      }));

      showToast(
        'Proposta aceita!',
        `Reserva ${booking.code} liberada para pagamento simulado em Reservas.`
      );
      return { ok: true, message: `Reserva ${booking.code} criada.`, booking };
    },
    [
      state.proposals,
      state.bookings,
      state.chefs,
      state.platformSettings.commissionPercent,
      state.platformSettings.clientServiceFeePercent,
      showToast,
    ]
  );

  const requestQuote = useCallback(
    (input: {
      chefId: string;
      serviceType: string;
      date: string;
      time: string;
      guests: number;
      address: string;
      dietaryNotes: string;
      estimatedTotal: number;
    }): QuoteProposal => {
      const proposal: QuoteProposal = {
        id: generateUniqueId('prop'),
        code: generateUniqueProposalCode(state.proposals.map((p) => p.code)),
        chefId: input.chefId,
        clientName: state.userProfile.name,
        serviceType: input.serviceType,
        date: input.date,
        time: input.time,
        guests: input.guests,
        address: input.address,
        dietaryNotes: input.dietaryNotes || 'Sem restrições.',
        estimatedTotal: Math.max(0, input.estimatedTotal),
        chefNote: 'Aguardando proposta personalizada do chef.',
        status: 'solicitado',
        createdAt: formatDateIso(new Date()),
      };
      setState((s) => ({
        ...s,
        proposals: [proposal, ...s.proposals],
      }));
      showToast('Orçamento solicitado!', `${proposal.code} enviado ao chef.`);
      return proposal;
    },
    [state.userProfile.name, state.proposals, showToast]
  );

  const updateProposalStatus = useCallback(
    (proposalId: string, status: QuoteProposal['status']) => {
      setState((s) => ({
        ...s,
        proposals: s.proposals.map((p) => (p.id === proposalId ? { ...p, status } : p)),
      }));
      showToast('Orçamento atualizado', `Status: ${status}.`, 'info');
    },
    [showToast]
  );

  const addReview = useCallback(
    (input: Omit<Review, 'id' | 'date' | 'visible'>) => {
      const review: Review = {
        ...input,
        id: `rev-${Date.now()}`,
        date: new Date().toISOString().slice(0, 10),
        visible: true,
      };
      setState((s) => {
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
    [showToast]
  );

  const ensureConversationWithChef = useCallback(
    (chefId: string): string => {
      const existing = state.conversations.find((c) => c.chefId === chefId);
      if (existing) return existing.id;
      const newId = `conv-${Date.now()}`;
      const chef = state.chefs.find((c) => c.id === chefId);
      const newConv: Conversation = {
        id: newId,
        chefId,
        clientName: state.userProfile.name,
        clientAvatar: state.conversations[0]?.clientAvatar ?? '',
        unreadCount: 0,
        lastUpdated: 'Agora',
        messages: [
          {
            id: `m-${Date.now()}`,
            sender: 'pro',
            kind: 'text',
            text: `Olá ${state.userProfile.name.split(' ')[0]}! Sou ${chef?.name ?? 'seu chef'}. Como posso ajudar no seu evento?`,
            timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
            read: true,
          },
        ],
      };
      setState((s) => ({ ...s, conversations: [newConv, ...s.conversations] }));
      return newId;
    },
    [state.conversations, state.chefs, state.userProfile.name]
  );

  const sendMessage = useCallback(
    (conversationId: string, payload: Omit<ChatMessage, 'id' | 'timestamp' | 'read'>) => {
      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const msg: ChatMessage = { ...payload, id: `m-${Date.now()}`, timestamp: now, read: true };
      setState((s) => ({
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
        setState((s) => ({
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
    []
  );

  const acceptProposalInChat = useCallback(
    (conversationId: string, messageId: string): { ok: boolean; message: string; booking?: Booking } => {
      const conv = state.conversations.find((c) => c.id === conversationId);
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
      if (linkedPropId) {
        const res = acceptProposal(linkedPropId);
        if (!res.ok) return res;
      }
      setState((s) => ({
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
      if (!linkedPropId) {
        showToast('Orçamento aceito!', 'Você pode concluir o pagamento simulado em Reservas.');
      }
      return { ok: true, message: 'Proposta aceita!' };
    },
    [state.conversations, acceptProposal, showToast]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((conv) =>
        conv.id === conversationId
          ? { ...conv, unreadCount: 0, messages: conv.messages.map((m) => ({ ...m, read: true })) }
          : conv
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((s) => ({ ...s, notifications: s.notifications.map((n) => ({ ...n, read: true })) }));
  }, []);

  const updateProChefProfile = useCallback(
    (chefId: string, patch: Partial<Chef>) => {
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => (c.id === chefId ? { ...c, ...patch } : c)),
      }));
      showToast('Perfil atualizado', 'Alterações salvas localmente.');
    },
    [showToast]
  );

  const addMenuToChef = useCallback(
    (chefId: string, menu: Omit<ChefMenu, 'id'>) => {
      const full: ChefMenu = { ...menu, id: `menu-${Date.now()}` };
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => (c.id === chefId ? { ...c, menus: [full, ...c.menus] } : c)),
      }));
      showToast('Cardápio criado!', `"${menu.title}" já está visível para os clientes.`);
    },
    [showToast]
  );

  const deleteMenuFromChef = useCallback(
    (chefId: string, menuId: string) => {
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId ? { ...c, menus: c.menus.filter((m) => m.id !== menuId) } : c
        ),
      }));
      showToast('Cardápio removido', 'O menu foi retirado do seu perfil demonstrativo.');
    },
    [showToast]
  );

  const addDishToPortfolio = useCallback(
    (dish: Omit<Dish, 'id'>) => {
      const full: Dish = { ...dish, id: `dish-${Date.now()}` };
      setState((s) => ({
        ...s,
        dishes: [full, ...s.dishes],
      }));
      showToast('Prato adicionado!', `"${dish.name}" entrou no seu portfólio.`);
    },
    [showToast]
  );

  const createProProposal = useCallback(
    (input: {
      chefId: string;
      clientName: string;
      serviceType: string;
      date: string;
      time: string;
      guests: number;
      estimatedTotal: number;
      chefNote: string;
    }): QuoteProposal => {
      const code = generateUniqueProposalCode(state.proposals.map((p) => p.code));
      const proposal: QuoteProposal = {
        id: generateUniqueId('prop'),
        code,
        chefId: input.chefId,
        clientName: input.clientName.trim() || 'Cliente Demo',
        serviceType: input.serviceType,
        date: input.date,
        time: input.time,
        guests: input.guests,
        address: 'Local a combinar no chat',
        dietaryNotes: 'A definir conforme preferência do cliente',
        estimatedTotal: Math.max(0, input.estimatedTotal),
        chefNote: input.chefNote.trim() || 'Proposta personalizada enviada pelo chef.',
        status: 'enviada',
        createdAt: formatDateIso(new Date()),
      };
      const now = new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      const chatMsg: ChatMessage = {
        id: `m-prop-${Date.now()}`,
        sender: 'pro',
        kind: 'proposal',
        text: `Proposta ${code} enviada: ${input.serviceType} para ${input.guests} convidados em ${input.date}.`,
        proposalData: {
          proposalId: proposal.id,
          title: `${input.serviceType} (${code})`,
          date: `${input.date} · ${input.time}`,
          guests: input.guests,
          totalPrice: input.estimatedTotal,
          status: 'enviada',
        },
        timestamp: now,
        read: false,
      };
      setState((s) => {
        const hasConv = s.conversations.some((c) => c.chefId === input.chefId);
        const conversations = hasConv
          ? s.conversations.map((conv) =>
              conv.chefId === input.chefId
                ? { ...conv, lastUpdated: now, messages: [...conv.messages, chatMsg] }
                : conv
            )
          : [
              {
                id: `conv-${Date.now()}`,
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
    [state.proposals, showToast]
  );

  const toggleChefDateAvailability = useCallback((chefId: string, isoDate: string) => {
    setState((s) => ({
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
  }, []);

  const requestSimulatedWithdrawal = useCallback(
    (amount: number, bankLabel: string): boolean => {
      if (amount <= 0 || amount > state.proSettings.walletBalance) {
        showToast('Saldo insuficiente', 'Informe um valor até o saldo disponível.', 'error');
        return false;
      }
      setState((s) => ({
        ...s,
        proSettings: {
          ...s.proSettings,
          walletBalance: Math.max(0, s.proSettings.walletBalance - amount),
          transactions: [
            {
              id: `tx-${Date.now()}`,
              title: `Saque simulado · ${bankLabel}`,
              date: new Date().toLocaleDateString('pt-BR'),
              amount: -amount,
              type: 'saque',
              status: 'processando',
            },
            ...s.proSettings.transactions,
          ],
        },
      }));
      showToast('Saque simulado solicitado!', 'Nenhuma transferência real foi feita.');
      return true;
    },
    [state.proSettings.walletBalance, showToast]
  );

  const switchProPlan = useCallback(
    (planId: string) => {
      setState((s) => ({ ...s, proSettings: { ...s.proSettings, activePlanId: planId } }));
      showToast('Plano atualizado (Demo)', 'Alteração aplicada na demonstração.');
    },
    [showToast]
  );

  const toggleShoppingItem = useCallback((itemId: string) => {
    setState((s) => ({
      ...s,
      proSettings: {
        ...s.proSettings,
        shoppingList: s.proSettings.shoppingList.map((i) =>
          i.id === itemId ? { ...i, checked: !i.checked } : i
        ),
      },
    }));
  }, []);

  const addShoppingItem = useCallback(
    (item: Omit<ShoppingItem, 'id' | 'checked'>) => {
      setState((s) => ({
        ...s,
        proSettings: {
          ...s.proSettings,
          shoppingList: [{ ...item, id: `shop-${Date.now()}`, checked: false }, ...s.proSettings.shoppingList],
        },
      }));
      showToast('Item adicionado', item.name);
    },
    [showToast]
  );

  const removeShoppingItem = useCallback((itemId: string) => {
    setState((s) => ({
      ...s,
      proSettings: {
        ...s.proSettings,
        shoppingList: s.proSettings.shoppingList.filter((i) => i.id !== itemId),
      },
    }));
  }, []);

  const setChefApproval = useCallback(
    (chefId: string, status: Chef['approvalStatus'], demoCurated?: boolean) => {
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId
            ? { ...c, approvalStatus: status, demoCurated: demoCurated ?? status === 'approved' }
            : c
        ),
      }));
      showToast('Status atualizado', `Profissional marcado como ${status}.`);
    },
    [showToast]
  );

  const toggleClientStatus = useCallback(
    (clientId: string) => {
      setState((s) => ({
        ...s,
        adminClients: s.adminClients.map((client) =>
          client.id === clientId
            ? { ...client, status: client.status === 'ativo' ? 'inativo' : 'ativo' }
            : client
        ),
      }));
      showToast('Status do cliente alterado', 'Atualização aplicada na base demonstrativa.');
    },
    [showToast]
  );

  const markPayoutPaid = useCallback(
    (payoutId: string) => {
      setState((s) => ({
        ...s,
        payouts: s.payouts.map((p) => (p.id === payoutId ? { ...p, status: 'pago' } : p)),
      }));
      showToast('Repasse demonstrativo marcado como pago', undefined, 'info');
    },
    [showToast]
  );

  const toggleCategoryActive = useCallback((categoryId: string) => {
    setState((s) => ({
      ...s,
      categories: s.categories.map((cat) =>
        cat.id === categoryId ? { ...cat, active: !cat.active } : cat
      ),
    }));
  }, []);

  const toggleCouponActive = useCallback((code: string) => {
    setState((s) => ({
      ...s,
      coupons: s.coupons.map((c) => (c.code === code ? { ...c, active: !c.active } : c)),
    }));
  }, []);

  const addCoupon = useCallback(
    (coupon: Omit<Coupon, 'usageCount'>) => {
      const normalized = coupon.code.trim().toUpperCase();
      setState((s) => ({
        ...s,
        coupons: [{ ...coupon, code: normalized, usageCount: 0 }, ...s.coupons],
      }));
      showToast('Cupom criado!', `${normalized} pronto para uso no checkout.`);
    },
    [showToast]
  );

  const toggleReviewVisibility = useCallback((reviewId: string) => {
    setState((s) => ({
      ...s,
      reviews: s.reviews.map((r) => (r.id === reviewId ? { ...r, visible: !r.visible } : r)),
    }));
  }, []);

  const updateSupportTicketStatus = useCallback(
    (ticketId: string, status: SupportTicket['status']) => {
      setState((s) => ({
        ...s,
        supportTickets: s.supportTickets.map((t) => (t.id === ticketId ? { ...t, status } : t)),
      }));
      showToast('Chamado atualizado', `Status: ${status}.`, 'info');
    },
    [showToast]
  );

  const updateReportStatus = useCallback(
    (reportId: string, status: AdminReport['status']) => {
      setState((s) => ({
        ...s,
        reports: s.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
      showToast('Denúncia atualizada', `Status: ${status}.`, 'info');
    },
    [showToast]
  );

  const updateDisputeStatus = useCallback(
    (disputeId: string, status: AdminDispute['status']) => {
      setState((s) => ({
        ...s,
        disputes: s.disputes.map((d) => (d.id === disputeId ? { ...d, status } : d)),
      }));
      showToast('Disputa atualizada', `Status: ${status}.`, 'info');
    },
    [showToast]
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setState((s) => ({
        ...s,
        platformSettings: { ...s.platformSettings, ...patch },
      }));
      showToast('Configurações salvas', 'Parâmetros atualizados.');
    },
    [showToast]
  );

  const resetDemoData = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
    setState(createInitialState());
    showToast('Dados restaurados!', 'A demonstração voltou ao estado inicial.');
  }, [showToast]);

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

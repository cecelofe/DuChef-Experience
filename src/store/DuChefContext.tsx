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
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from '@/src/theme/tokens';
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

const STORAGE_KEY = '@duchef_v2_clean_v1';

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
  createBooking: (booking: Omit<Booking, 'id' | 'code' | 'createdAt' | 'status'>) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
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
  acceptProposalInChat: (conversationId: string, messageId: string) => void;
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

export function DuChefProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => createInitialState());
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState<ToastItem | null>(null);

  const showToast = useCallback(
    (title: string, message?: string, variant: ToastItem['variant'] = 'success') => {
      const id = `toast-${Date.now()}`;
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
          setState((prev) => ({
            ...prev,
            ...parsed,
            dishes: parsed.dishes?.length ? parsed.dishes : prev.dishes,
          }));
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
    (input: Omit<Booking, 'id' | 'code' | 'createdAt' | 'status'>): Booking => {
      const codeNum = Math.floor(870 + Math.random() * 120);
      const newBooking: Booking = {
        ...input,
        id: `bk-${Date.now()}`,
        code: `DC-2026-${codeNum}`,
        createdAt: new Date().toISOString().slice(0, 10),
        status: 'solicitado',
        reviewed: false,
      };
      setState((s) => {
        const chef = s.chefs.find((c) => c.id === input.chefId);
        const nextCoupons = input.couponCode
          ? s.coupons.map((c) =>
              c.code.toUpperCase() === input.couponCode?.toUpperCase()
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
              id: `not-${Date.now()}`,
              title: `Reserva ${newBooking.code} solicitada`,
              body: `${chef?.name ?? 'Chef'} recebeu seu pedido para ${newBooking.guests} pessoas.`,
              time: 'Agora',
              read: false,
              audience: 'all',
              route: `/booking/${newBooking.id}`,
            },
            ...s.notifications,
          ],
        };
      });
      showToast('Reserva confirmada (Demo)!', `Código ${newBooking.code} salvo sem cobrança real.`);
      return newBooking;
    },
    [showToast]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: BookingStatus) => {
      setState((s) => ({
        ...s,
        bookings: s.bookings.map((b) => (b.id === bookingId ? { ...b, status } : b)),
      }));
      showToast('Status atualizado', 'Reserva atualizada na demonstração.', 'info');
    },
    [showToast]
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
        id: `prop-${Date.now()}`,
        code: `ORC-2026-${Math.floor(400 + Math.random() * 500)}`,
        chefId: input.chefId,
        clientName: state.userProfile.name,
        serviceType: input.serviceType,
        date: input.date,
        time: input.time,
        guests: input.guests,
        address: input.address,
        dietaryNotes: input.dietaryNotes || 'Sem restrições.',
        estimatedTotal: input.estimatedTotal,
        chefNote: 'Aguardando proposta personalizada do chef.',
        status: 'solicitado',
        createdAt: new Date().toISOString().slice(0, 10),
      };
      setState((s) => ({
        ...s,
        proposals: [proposal, ...s.proposals],
      }));
      showToast('Orçamento solicitado!', `${proposal.code} enviado ao chef.`);
      return proposal;
    },
    [state.userProfile.name, showToast]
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
    (conversationId: string, messageId: string) => {
      setState((s) => ({
        ...s,
        conversations: s.conversations.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                messages: conv.messages.map((m) =>
                  m.id === messageId && m.proposalData
                    ? { ...m, proposalData: { ...m.proposalData, status: 'aceita' } }
                    : m
                ),
              }
            : conv
        ),
      }));
      showToast('Orçamento aceito!', 'Você pode concluir a contratação direto na tela do chef.');
    },
    [showToast]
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
      const code = `ORC-${Math.floor(1000 + Math.random() * 9000)}`;
      const proposal: QuoteProposal = {
        id: `prop-${Date.now()}`,
        code,
        chefId: input.chefId,
        clientName: input.clientName.trim() || 'Cliente Demo',
        serviceType: input.serviceType,
        date: input.date,
        time: input.time,
        guests: input.guests,
        address: 'Local a combinar no chat',
        dietaryNotes: 'A definir conforme preferência do cliente',
        estimatedTotal: input.estimatedTotal,
        chefNote: input.chefNote.trim() || 'Proposta personalizada enviada pelo chef.',
        status: 'enviada',
        createdAt: new Date().toISOString().slice(0, 10),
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
    [showToast]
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

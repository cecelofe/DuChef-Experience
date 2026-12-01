import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { CATEGORIES as SEED_CATEGORIES } from '@/src/data/categories';
import { CHEFS as SEED_CHEFS } from '@/src/data/chefs';
import { DISHES as SEED_DISHES } from '@/src/data/dishes';
import { EXPERIENCES as SEED_EXPERIENCES } from '@/src/data/experiences';
import {
  INITIAL_ADMIN_CLIENTS,
  INITIAL_BOOKINGS,
  INITIAL_CONVERSATIONS,
  INITIAL_COUPONS,
  INITIAL_DISPUTES,
  INITIAL_NOTIFICATIONS,
  INITIAL_PLATFORM_SETTINGS,
  INITIAL_PRO_SETTINGS,
  INITIAL_REPORTS,
  INITIAL_REVIEWS,
  INITIAL_USER_PROFILE,
  PRO_PLANS,
} from '@/src/data/seed';
import { darkPalette, lightPalette, ThemeMode, ThemePalette } from '@/src/theme/tokens';
import {
  AdminClient,
  AdminDispute,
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
  Review,
  ShoppingItem,
  UserProfile,
  UserRole,
} from '@/src/types/duchef';

const STORAGE_KEY = '@duchef_experience_360_v1';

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
  categories: Category[];
  reviews: Review[];
  bookings: Booking[];
  conversations: Conversation[];
  notifications: AppNotification[];
  coupons: Coupon[];
  adminClients: AdminClient[];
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
    favoriteChefIds: ['chef-1', 'chef-3', 'chef-4'],
    compareChefIds: [],
    chefs: SEED_CHEFS.map((c) => ({ ...c, menus: [...c.menus], availableDates: [...c.availableDates] })),
    categories: SEED_CATEGORIES.map((c) => ({ ...c })),
    reviews: INITIAL_REVIEWS.map((r) => ({ ...r })),
    bookings: INITIAL_BOOKINGS.map((b) => ({ ...b })),
    conversations: INITIAL_CONVERSATIONS.map((c) => ({ ...c, messages: [...c.messages] })),
    notifications: INITIAL_NOTIFICATIONS.map((n) => ({ ...n })),
    coupons: INITIAL_COUPONS.map((c) => ({ ...c })),
    adminClients: INITIAL_ADMIN_CLIENTS.map((c) => ({ ...c })),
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
  setThemeMode: (mode: ThemeMode) => void;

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
  conversations: Conversation[];
  notifications: AppNotification[];
  coupons: Coupon[];
  proPlans: ProPlan[];
  adminClients: AdminClient[];
  reports: AdminReport[];
  disputes: AdminDispute[];
  proSettings: ProSettings;
  platformSettings: PlatformSettings;

  favoriteChefIds: string[];
  toggleFavoriteChef: (chefId: string) => void;
  compareChefIds: string[];
  toggleCompareChef: (chefId: string) => void;
  clearCompareChefs: () => void;

  // Bookings & Reviews
  createBooking: (booking: Omit<Booking, 'id' | 'code' | 'createdAt' | 'status'>) => Booking;
  updateBookingStatus: (bookingId: string, status: BookingStatus) => void;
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
  pushNotification: (n: Omit<AppNotification, 'id' | 'time' | 'read'>) => void;

  // Pro Management
  updateProChefProfile: (chefId: string, patch: Partial<Chef>) => void;
  addMenuToChef: (chefId: string, menu: Omit<ChefMenu, 'id'>) => void;
  toggleChefDateAvailability: (chefId: string, isoDate: string) => void;
  requestSimulatedWithdrawal: (amount: number, bankLabel: string) => boolean;
  switchProPlan: (planId: string) => void;
  toggleShoppingItem: (itemId: string) => void;
  addShoppingItem: (item: Omit<ShoppingItem, 'id' | 'checked'>) => void;
  removeShoppingItem: (itemId: string) => void;

  // Admin Management
  setChefApproval: (chefId: string, status: Chef['approvalStatus'], verified?: boolean) => void;
  toggleCategoryActive: (categoryId: string) => void;
  toggleCouponActive: (code: string) => void;
  addCoupon: (coupon: Omit<Coupon, 'usageCount'>) => void;
  toggleReviewVisibility: (reviewId: string) => void;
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
      setToast((current) => (current?.id === toast.id ? null : current));
    }, 3400);
    return () => clearTimeout(timer);
  }, [toast]);

  // Hydrate persisted state from AsyncStorage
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
          }));
        }
      } catch {
        // Keep initial state if storage unavailable
      } finally {
        if (active) setHydrated(true);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  // Persist on changes after hydration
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

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setState((s) => ({ ...s, themeMode }));
  }, []);

  const setRole = useCallback((role: UserRole) => {
    setState((s) => ({ ...s, role }));
  }, []);

  const updateUserProfile = useCallback((patch: Partial<UserProfile>) => {
    setState((s) => ({ ...s, userProfile: { ...s.userProfile, ...patch } }));
  }, []);

  const toggleFavoriteChef = useCallback(
    (chefId: string) => {
      setState((s) => {
        const exists = s.favoriteChefIds.includes(chefId);
        const next = exists
          ? s.favoriteChefIds.filter((id) => id !== chefId)
          : [...s.favoriteChefIds, chefId];
        return { ...s, favoriteChefIds: next };
      });
    },
    []
  );

  const toggleCompareChef = useCallback(
    (chefId: string) => {
      setState((s) => {
        if (s.compareChefIds.includes(chefId)) {
          return { ...s, compareChefIds: s.compareChefIds.filter((id) => id !== chefId) };
        }
        if (s.compareChefIds.length >= 3) {
          showToast('Limite de comparação', 'Você pode comparar até 3 profissionais por vez.', 'warning');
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

  const pushNotification = useCallback((n: Omit<AppNotification, 'id' | 'time' | 'read'>) => {
    setState((s) => ({
      ...s,
      notifications: [
        {
          ...n,
          id: `not-${Date.now()}`,
          time: 'Agora',
          read: false,
        },
        ...s.notifications,
      ],
    }));
  }, []);

  const createBooking = useCallback(
    (input: Omit<Booking, 'id' | 'code' | 'createdAt' | 'status'>): Booking => {
      const codeNum = Math.floor(850 + Math.random() * 140);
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
              title: `Solicitação ${newBooking.code} enviada!`,
              body: `${chef?.name ?? 'Chef'} recebeu seu pedido para ${newBooking.guests} pessoas (modo demonstração).`,
              time: 'Agora',
              read: false,
              audience: 'all',
              type: 'booking',
              route: `/booking/${newBooking.id}`,
            },
            ...s.notifications,
          ],
        };
      });
      showToast('Contratação simulada confirmada!', `Código ${newBooking.code} criado sem cobrança real.`);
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
      const labels: Record<BookingStatus, string> = {
        solicitado: 'Solicitado',
        confirmado: 'Confirmado pelo Chef',
        preparo: 'Compras & Preparo',
        a_caminho: 'Chef a Caminho',
        em_andamento: 'Serviço em Andamento',
        concluido: 'Serviço Concluído',
        cancelado: 'Cancelado',
      };
      showToast('Status atualizado', labels[status], 'info');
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
      showToast('Avaliação publicada!', 'Obrigado por compartilhar sua experiência.');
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
            text: `Olá ${state.userProfile.name.split(' ')[0]}! Sou ${chef?.name ?? 'seu chef'}. Como posso personalizar sua experiência gastronômica?`,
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
      const msg: ChatMessage = {
        ...payload,
        id: `m-${Date.now()}`,
        timestamp: now,
        read: true,
      };
      setState((s) => ({
        ...s,
        conversations: s.conversations.map((conv) =>
          conv.id === conversationId
            ? {
                ...conv,
                lastUpdated: now,
                messages: [...conv.messages, msg],
              }
            : conv
        ),
      }));

      // Simulated contextual reply in demo mode
      setTimeout(() => {
        const replySender = payload.sender === 'client' ? 'pro' : 'client';
        const replyText =
          replySender === 'pro'
            ? payload.kind === 'image'
              ? 'Recebi a foto! Adorei a referência — já anotei para o nosso preparo.'
              : payload.kind === 'voice'
                ? 'Ouvi seu áudio com atenção! Pode deixar que ajusto tudo nos mínimos detalhes.'
                : 'Perfeito! Anotado aqui no seu roteiro. Qualquer ajuste de horários ou restrições, é só me chamar.'
            : payload.kind === 'proposal'
              ? 'Excelente proposta! Vou revisar com os convidados e já confirmo por aqui.'
              : 'Muito obrigado pelo retorno rápido! Combinado então.';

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
                    {
                      id: `m-auto-${Date.now()}`,
                      sender: replySender,
                      kind: 'text',
                      text: replyText,
                      timestamp: replyTime,
                      read: true,
                    },
                  ],
                }
              : conv
          ),
        }));
      }, 950);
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
      showToast('Proposta aceita!', 'Você pode concluir a reserva diretamente pelo fluxo de contratação.');
    },
    [showToast]
  );

  const markConversationRead = useCallback((conversationId: string) => {
    setState((s) => ({
      ...s,
      conversations: s.conversations.map((conv) =>
        conv.id === conversationId
          ? {
              ...conv,
              unreadCount: 0,
              messages: conv.messages.map((m) => ({ ...m, read: true })),
            }
          : conv
      ),
    }));
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((s) => ({
      ...s,
      notifications: s.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const updateProChefProfile = useCallback(
    (chefId: string, patch: Partial<Chef>) => {
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) => (c.id === chefId ? { ...c, ...patch } : c)),
      }));
      showToast('Perfil profissional atualizado', 'Alterações salvas localmente na demonstração.');
    },
    [showToast]
  );

  const addMenuToChef = useCallback(
    (chefId: string, menu: Omit<ChefMenu, 'id'>) => {
      const fullMenu: ChefMenu = { ...menu, id: `menu-${Date.now()}` };
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId ? { ...c, menus: [fullMenu, ...c.menus] } : c
        ),
      }));
      showToast('Cardápio publicado!', `"${menu.title}" já aparece no seu perfil público.`);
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
      showToast('Saque simulado solicitado!', 'Nenhuma transação financeira real foi realizada.');
      return true;
    },
    [state.proSettings.walletBalance, showToast]
  );

  const switchProPlan = useCallback(
    (planId: string) => {
      const plan = PRO_PLANS.find((p) => p.id === planId);
      setState((s) => ({
        ...s,
        proSettings: { ...s.proSettings, activePlanId: planId },
      }));
      showToast('Plano atualizado (Demo)', `Agora você está no plano ${plan?.name ?? planId}.`);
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
          shoppingList: [
            { ...item, id: `shop-${Date.now()}`, checked: false },
            ...s.proSettings.shoppingList,
          ],
        },
      }));
      showToast('Item adicionado', `${item.name} incluído na lista de compras.`);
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
    (chefId: string, status: Chef['approvalStatus'], verified?: boolean) => {
      setState((s) => ({
        ...s,
        chefs: s.chefs.map((c) =>
          c.id === chefId
            ? {
                ...c,
                approvalStatus: status,
                verified: verified !== undefined ? verified : status === 'approved',
              }
            : c
        ),
      }));
      showToast(
        'Perfil atualizado',
        status === 'approved'
          ? 'Profissional aprovado e visível no catálogo.'
          : status === 'suspended'
            ? 'Profissional suspenso da vitrine.'
            : 'Perfil movido para análise.'
      );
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
      showToast('Cupom criado!', `Código ${normalized} já está disponível no checkout.`);
    },
    [showToast]
  );

  const toggleReviewVisibility = useCallback((reviewId: string) => {
    setState((s) => ({
      ...s,
      reviews: s.reviews.map((r) => (r.id === reviewId ? { ...r, visible: !r.visible } : r)),
    }));
  }, []);

  const updateReportStatus = useCallback(
    (reportId: string, status: AdminReport['status']) => {
      setState((s) => ({
        ...s,
        reports: s.reports.map((r) => (r.id === reportId ? { ...r, status } : r)),
      }));
      showToast('Denúncia atualizada', `Status alterado para ${status}.`, 'info');
    },
    [showToast]
  );

  const updateDisputeStatus = useCallback(
    (disputeId: string, status: AdminDispute['status']) => {
      setState((s) => ({
        ...s,
        disputes: s.disputes.map((d) => (d.id === disputeId ? { ...d, status } : d)),
      }));
      showToast('Disputa atualizada', `Status alterado para ${status}.`, 'info');
    },
    [showToast]
  );

  const updatePlatformSettings = useCallback(
    (patch: Partial<PlatformSettings>) => {
      setState((s) => ({
        ...s,
        platformSettings: { ...s.platformSettings, ...patch },
      }));
      showToast('Configurações salvas', 'Parâmetros da plataforma atualizados na demonstração.');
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
    showToast('Dados restaurados!', 'Toda a demonstração voltou ao estado inicial.');
  }, [showToast]);

  const value: DuChefContextValue = {
    hydrated,
    themeMode: state.themeMode,
    palette,
    toggleTheme,
    setThemeMode,
    role: state.role,
    setRole,
    userProfile: state.userProfile,
    updateUserProfile,
    chefs: state.chefs,
    dishes: SEED_DISHES,
    experiences: SEED_EXPERIENCES,
    categories: state.categories,
    reviews: state.reviews,
    bookings: state.bookings,
    conversations: state.conversations,
    notifications: state.notifications,
    coupons: state.coupons,
    proPlans: PRO_PLANS,
    adminClients: state.adminClients,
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
    addReview,
    ensureConversationWithChef,
    sendMessage,
    acceptProposalInChat,
    markConversationRead,
    markAllNotificationsRead,
    pushNotification,
    updateProChefProfile,
    addMenuToChef,
    toggleChefDateAvailability,
    requestSimulatedWithdrawal,
    switchProPlan,
    toggleShoppingItem,
    addShoppingItem,
    removeShoppingItem,
    setChefApproval,
    toggleCategoryActive,
    toggleCouponActive,
    addCoupon,
    toggleReviewVisibility,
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

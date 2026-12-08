import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Dish, FulfillmentMode } from '@/src/types/duchef';
import { toCents } from '@/src/services/pricing';

const CART_STORAGE_KEY = '@duchef_v35_cart_demo';

export interface CartItem {
  dishId: string;
  chefId: string;
  name: string;
  image: string;
  unitPriceCents: number;
  quantity: number;
  notes?: string;
}

export interface CartOrder {
  code: string;
  createdAt: string;
  items: CartItem[];
  subtotalCents: number;
  deliveryFeeCents: number;
  serviceFeeCents: number;
  discountCents: number;
  totalCents: number;
  fulfillmentMode: FulfillmentMode;
  paymentMethod: 'cartao_simulado' | 'pix_simulado';
  notes: string;
}

export interface CartContextValue {
  hydrated: boolean;
  items: CartItem[];
  itemCount: number;
  subtotalCents: number;
  fulfillmentMode: FulfillmentMode;
  setFulfillmentMode: (mode: FulfillmentMode) => void;
  notes: string;
  setNotes: (notes: string) => void;
  addDish: (dish: Dish, quantity?: number) => void;
  removeItem: (dishId: string) => void;
  setQuantity: (dishId: string, quantity: number) => void;
  clearCart: () => void;
  lastOrderCode: string | null;
  markOrderPlaced: (code: string) => void;
  orders: CartOrder[];
  placeOrder: (order: Omit<CartOrder, 'createdAt'>) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface PersistedCart {
  items: CartItem[];
  fulfillmentMode: FulfillmentMode;
  notes: string;
  lastOrderCode: string | null;
  orders: CartOrder[];
}

function sanitizeItems(raw: unknown): CartItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is CartItem => {
      if (!item || typeof item !== 'object') return false;
      const candidate = item as Partial<CartItem>;
      return (
        typeof candidate.dishId === 'string' &&
        typeof candidate.chefId === 'string' &&
        typeof candidate.name === 'string' &&
        typeof candidate.unitPriceCents === 'number' &&
        Number.isFinite(candidate.unitPriceCents) &&
        candidate.unitPriceCents >= 0 &&
        typeof candidate.quantity === 'number'
      );
    })
    .map((item) => ({
      ...item,
      quantity: Math.min(20, Math.max(1, Math.round(item.quantity))),
      unitPriceCents: Math.max(0, Math.round(item.unitPriceCents)),
    }));
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [fulfillmentMode, setFulfillmentMode] = useState<FulfillmentMode>('entrega_chef');
  const [notes, setNotes] = useState('');
  const [lastOrderCode, setLastOrderCode] = useState<string | null>(null);
  const [orders, setOrders] = useState<CartOrder[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const hydratedRef = useRef(false);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(CART_STORAGE_KEY);
        if (raw && active) {
          const parsed = JSON.parse(raw) as Partial<PersistedCart>;
          setItems(sanitizeItems(parsed.items));
          if (
            parsed.fulfillmentMode === 'entrega_chef' ||
            parsed.fulfillmentMode === 'entrega_parceiro_demo' ||
            parsed.fulfillmentMode === 'retirada'
          ) {
            setFulfillmentMode(parsed.fulfillmentMode);
          }
          if (typeof parsed.notes === 'string') setNotes(parsed.notes.slice(0, 400));
          if (typeof parsed.lastOrderCode === 'string') setLastOrderCode(parsed.lastOrderCode);
          if (Array.isArray(parsed.orders)) {
            setOrders(
              parsed.orders
                .filter((order): order is CartOrder => {
                  if (!order || typeof order !== 'object') return false;
                  const candidate = order as Partial<CartOrder>;
                  return (
                    typeof candidate.code === 'string' &&
                    typeof candidate.totalCents === 'number' &&
                    Array.isArray(candidate.items)
                  );
                })
                .slice(0, 20)
            );
          }
        }
      } catch {
        // A demo cart must never block the app when storage is unavailable.
      } finally {
        if (active) {
          hydratedRef.current = true;
          setHydrated(true);
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydratedRef.current) return;
    const payload: PersistedCart = { items, fulfillmentMode, notes, lastOrderCode, orders };
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload)).catch(() => {});
  }, [items, fulfillmentMode, notes, lastOrderCode, orders]);

  const addDish = useCallback((dish: Dish, quantity = 1) => {
    const safeQty = Math.min(20, Math.max(1, Math.round(quantity)));
    setItems((prev) => {
      const existing = prev.find((item) => item.dishId === dish.id);
      if (existing) {
        return prev.map((item) =>
          item.dishId === dish.id
            ? { ...item, quantity: Math.min(20, item.quantity + safeQty) }
            : item
        );
      }
      return [
        ...prev,
        {
          dishId: dish.id,
          chefId: dish.chefId,
          name: dish.name,
          image: dish.image,
          unitPriceCents: Math.max(0, toCents(dish.priceEstimate)),
          quantity: safeQty,
        },
      ];
    });
  }, []);

  const removeItem = useCallback((dishId: string) => {
    setItems((prev) => prev.filter((item) => item.dishId !== dishId));
  }, []);

  const setQuantity = useCallback((dishId: string, quantity: number) => {
    const safeQty = Math.round(quantity);
    if (safeQty <= 0) {
      setItems((prev) => prev.filter((item) => item.dishId !== dishId));
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.dishId === dishId ? { ...item, quantity: Math.min(20, safeQty) } : item
      )
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setNotes('');
    setLastOrderCode(null);
  }, []);

  const markOrderPlaced = useCallback((code: string) => {
    setLastOrderCode(code);
    setItems([]);
  }, []);

  const placeOrder = useCallback((order: Omit<CartOrder, 'createdAt'>) => {
    const full: CartOrder = { ...order, createdAt: new Date().toISOString() };
    setOrders((prev) => [full, ...prev].slice(0, 20));
    setLastOrderCode(full.code);
    setItems([]);
    setNotes('');
  }, []);

  const subtotalCents = useMemo(
    () => items.reduce((acc, item) => acc + item.unitPriceCents * item.quantity, 0),
    [items]
  );
  const itemCount = useMemo(() => items.reduce((acc, item) => acc + item.quantity, 0), [items]);

  const value: CartContextValue = {
    hydrated,
    items,
    itemCount,
    subtotalCents,
    fulfillmentMode,
    setFulfillmentMode,
    notes,
    setNotes,
    addDish,
    removeItem,
    setQuantity,
    clearCart,
    lastOrderCode,
    markOrderPlaced,
    orders,
    placeOrder,
  };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}

import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { hapticImpact } from '../telegram';

const CART_STORAGE_KEY = 'shawarma_cart_v1';

export type CartMap = Record<number, number>;

interface CartContextValue {
  items: CartMap;
  totalQty: number;
  addItem: (itemId: number) => void;
  setQty: (itemId: number, qty: number) => void;
  removeItem: (itemId: number) => void;
  clearCart: () => void;
  pruneInvalid: (validItemIds: Set<number>) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function loadInitialCart(): CartMap {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: CartMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      const id = Number(k);
      const qty = Number(v);
      if (Number.isInteger(id) && id > 0 && Number.isInteger(qty) && qty > 0) {
        clean[id] = Math.min(qty, 50);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartMap>(loadInitialCart);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Игнорируем ошибку квоты localStorage
    }
  }, [items]);

  const setQty = useCallback((itemId: number, qty: number) => {
    setItems((prev) => {
      const next = { ...prev };
      if (qty <= 0) {
        delete next[itemId];
      } else {
        next[itemId] = Math.min(Math.floor(qty), 50);
      }
      return next;
    });
  }, []);

  const addItem = useCallback((itemId: number) => {
    hapticImpact('light');
    setItems((prev) => {
      const current = prev[itemId] ?? 0;
      if (current >= 50) return prev;
      return { ...prev, [itemId]: current + 1 };
    });
  }, []);

  const removeItem = useCallback((itemId: number) => {
    hapticImpact('light');
    setItems((prev) => {
      const current = prev[itemId] ?? 0;
      if (current <= 1) {
        const next = { ...prev };
        delete next[itemId];
        return next;
      }
      return { ...prev, [itemId]: current - 1 };
    });
  }, []);

  const clearCart = useCallback(() => {
    setItems({});
  }, []);

  const pruneInvalid = useCallback((validItemIds: Set<number>) => {
    setItems((prev) => {
      let changed = false;
      const next: CartMap = {};
      for (const [k, v] of Object.entries(prev)) {
        const id = Number(k);
        if (validItemIds.has(id)) {
          next[id] = v;
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, []);

  const totalQty = Object.values(items).reduce((sum, q) => sum + q, 0);

  return (
    <CartContext.Provider
      value={{ items, totalQty, addItem, setQty, removeItem, clearCart, pruneInvalid }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart должен использоваться внутри CartProvider');
  }
  return ctx;
}

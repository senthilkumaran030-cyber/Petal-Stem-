'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { trackAddToCart } from '@/lib/analytics';

export interface CartItem {
  product_id: string;
  slug: string;
  name: string;
  category_name: string;
  size_label: string;
  unit_price_inr: number;
  quantity: number;
  image_slug?: string;
  image_url?: string;
  placeholder_label?: string | null;
  gift_note?: string;
}

interface StoreContextValue {
  cart: CartItem[];
  wishlist: string[]; // product_ids
  cartCount: number;
  cartPulse: boolean;
  toastMessage: string | null;
  addToCart: (item: CartItem) => void;
  updateQuantity: (productId: string, sizeLabel: string, quantity: number) => void;
  removeFromCart: (productId: string, sizeLabel: string) => void;
  clearCart: () => void;
  toggleWishlist: (productId: string, productName?: string) => void;
  isWishlisted: (productId: string) => boolean;
  dismissToast: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

const CART_STORAGE_KEY = 'petal_stem_cart_v1';
const WISHLIST_STORAGE_KEY = 'petal_stem_wishlist_v1';

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [cartPulse, setCartPulse] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    try {
      const savedCart = localStorage.getItem(CART_STORAGE_KEY);
      if (savedCart) setCart(JSON.parse(savedCart));
      const savedWish = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (savedWish) setWishlist(JSON.parse(savedWish));
    } catch {
      // ignore corrupted storage
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore quota error
    }
  }, [cart, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlist));
    } catch {
      // ignore quota error
    }
  }, [wishlist, hydrated]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = setTimeout(() => setToastMessage(null), 3200);
    return () => clearTimeout(t);
  }, [toastMessage]);

  const addToCart = useCallback(
    (incoming: CartItem) => {
      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.product_id === incoming.product_id && i.size_label === incoming.size_label
        );
        if (idx >= 0) {
          const updated = [...prev];
          updated[idx] = {
            ...updated[idx],
            quantity: Math.min(30, updated[idx].quantity + incoming.quantity),
            gift_note: incoming.gift_note || updated[idx].gift_note,
          };
          return updated;
        }
        return [...prev, incoming];
      });
      setCartPulse(true);
      setTimeout(() => setCartPulse(false), 600);
      showToast(`Added ${incoming.name} (${incoming.size_label}) to your basket`);
      trackAddToCart({
        item_id: incoming.product_id,
        item_name: incoming.name,
        item_category: incoming.category_name,
        item_variant: incoming.size_label,
        price: incoming.unit_price_inr,
        quantity: incoming.quantity,
      });
    },
    [showToast]
  );

  const updateQuantity = useCallback((productId: string, sizeLabel: string, quantity: number) => {
    setCart((prev) =>
      quantity <= 0
        ? prev.filter((i) => !(i.product_id === productId && i.size_label === sizeLabel))
        : prev.map((i) =>
            i.product_id === productId && i.size_label === sizeLabel
              ? { ...i, quantity: Math.min(30, quantity) }
              : i
          )
    );
  }, []);

  const removeFromCart = useCallback((productId: string, sizeLabel: string) => {
    setCart((prev) => prev.filter((i) => !(i.product_id === productId && i.size_label === sizeLabel)));
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleWishlist = useCallback(
    (productId: string, productName?: string) => {
      setWishlist((prev) => {
        const exists = prev.includes(productId);
        const next = exists ? prev.filter((id) => id !== productId) : [...prev, productId];
        showToast(
          exists
            ? `Removed ${productName || 'item'} from wishlist`
            : `Saved ${productName || 'item'} to wishlist`
        );
        return next;
      });
    },
    [showToast]
  );

  const isWishlisted = useCallback((productId: string) => wishlist.includes(productId), [wishlist]);

  const cartCount = useMemo(() => cart.reduce((sum, i) => sum + i.quantity, 0), [cart]);

  const value = useMemo(
    () => ({
      cart,
      wishlist,
      cartCount,
      cartPulse,
      toastMessage,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
      toggleWishlist,
      isWishlisted,
      dismissToast: () => setToastMessage(null),
    }),
    [cart, wishlist, cartCount, cartPulse, toastMessage, addToCart, updateQuantity, removeFromCart, clearCart, toggleWishlist, isWishlisted]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}

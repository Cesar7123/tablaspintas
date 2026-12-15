"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ProductItem } from "@/lib/api";

export const CART_MAX_PRODUCTS = 20;
export const CART_MAX_QUANTITY = 50;

/** Datos sólo para mostrar. El total real lo calcula el backend al crear el pedido. */
export type CartSnapshot = {
  title: string;
  price_mxn: number;
  image_url: string | null;
  servings_min: number;
  servings_max: number;
};

export type CartItem = {
  product_id: string;
  quantity: number;
  snapshot: CartSnapshot;
};

export type AddResult = "added" | "updated" | "full";

type CartState = {
  items: CartItem[];
  add: (product: ProductItem, quantity?: number) => AddResult;
  setQuantity: (productId: string, quantity: number) => void;
  remove: (productId: string) => void;
  clear: () => void;
};

const clampQuantity = (value: number) =>
  Math.min(CART_MAX_QUANTITY, Math.max(1, Math.floor(Number(value) || 1)));

// Storage no-op para SSR: el carrito sólo se lee/escribe en el navegador.
const noopStorage = {
  getItem: () => null,
  setItem: () => undefined,
  removeItem: () => undefined,
};

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],

      add: (product, quantity = 1) => {
        const current = get().items;
        const existing = current.find((item) => item.product_id === product.id);
        if (!existing && current.length >= CART_MAX_PRODUCTS) return "full";

        const snapshot: CartSnapshot = {
          title: product.title,
          price_mxn: product.price_mxn,
          image_url: product.image_url,
          servings_min: product.servings_min,
          servings_max: product.servings_max,
        };

        if (existing) {
          set({
            items: current.map((item) =>
              item.product_id === product.id
                ? {
                    ...item,
                    snapshot,
                    quantity: clampQuantity(item.quantity + quantity),
                  }
                : item,
            ),
          });
          return "updated";
        }

        set({
          items: [
            ...current,
            { product_id: product.id, quantity: clampQuantity(quantity), snapshot },
          ],
        });
        return "added";
      },

      setQuantity: (productId, quantity) =>
        set({
          items: get().items.map((item) =>
            item.product_id === productId ? { ...item, quantity: clampQuantity(quantity) } : item,
          ),
        }),

      remove: (productId) =>
        set({ items: get().items.filter((item) => item.product_id !== productId) }),

      clear: () => set({ items: [] }),
    }),
    {
      name: "tablas-pintas-cart",
      storage: createJSONStorage(() =>
        typeof window === "undefined" ? noopStorage : window.localStorage,
      ),
      // Evita mismatch de hidratación: el estado persistido se carga en un useEffect.
      skipHydration: true,
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

/** Selector: unidades totales en el carrito (suma de cantidades). */
export const selectCartCount = (state: Pick<CartState, "items">) =>
  state.items.reduce((total, item) => total + item.quantity, 0);

/** Llamar en useEffect para cargar el carrito persistido sólo en el cliente. */
export function hydrateCart() {
  return Promise.resolve(useCartStore.persist.rehydrate());
}

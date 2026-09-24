import { create } from 'zustand';
import type { CartItemView } from '@/types';

interface CartState {
  items: CartItemView[];
  isDrawerOpen: boolean;
  setItems: (items: CartItemView[]) => void;
  optimisticAdd: (item: CartItemView) => void;
  optimisticUpdateQty: (productId: string, quantity: number) => void;
  optimisticRemove: (productId: string) => void;
  openDrawer: () => void;
  closeDrawer: () => void;
  totalCents: () => number;
  totalItems: () => number;
}

/**
 * Client-side cart state used for optimistic UI. Server mutations (via React Query)
 * update this store immediately, then reconcile with the server response on settle.
 */
export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isDrawerOpen: false,

  setItems: (items) => set({ items }),

  optimisticAdd: (newItem) =>
    set((state) => {
      const existing = state.items.find((i) => i.productId === newItem.productId);
      if (existing) {
        return {
          items: state.items.map((i) =>
            i.productId === newItem.productId
              ? { ...i, quantity: i.quantity + newItem.quantity }
              : i,
          ),
        };
      }
      return { items: [...state.items, newItem] };
    }),

  optimisticUpdateQty: (productId, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((i) => i.productId !== productId)
          : state.items.map((i) => (i.productId === productId ? { ...i, quantity } : i)),
    })),

  optimisticRemove: (productId) =>
    set((state) => ({ items: state.items.filter((i) => i.productId !== productId) })),

  openDrawer: () => set({ isDrawerOpen: true }),
  closeDrawer: () => set({ isDrawerOpen: false }),

  totalCents: () => get().items.reduce((sum, i) => sum + i.priceCents * i.quantity, 0),
  totalItems: () => get().items.reduce((sum, i) => sum + i.quantity, 0),
}));

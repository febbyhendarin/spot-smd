import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CartItem } from '@/lib/types';

interface CartState {
  items: CartItem[];
  merchantId: string | null;
  addItem: (item: CartItem) => void;
  removeItem: (menuItemId: string) => void;
  updateQuantity: (menuItemId: string, quantity: number) => void;
  updateNotes: (menuItemId: string, notes: string) => void;
  clearCart: () => void;
  getSubtotal: () => number;
  getItemCount: () => number;
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      merchantId: null,

      addItem: (item) => {
        const state = get();
        // If different merchant, clear cart
        if (state.merchantId && state.merchantId !== item.merchant.id) {
          set({ items: [item], merchantId: item.merchant.id });
          return;
        }
        const existing = state.items.find(i => i.menuItem.id === item.menuItem.id);
        if (existing) {
          set({
            items: state.items.map(i =>
              i.menuItem.id === item.menuItem.id
                ? { ...i, quantity: i.quantity + item.quantity }
                : i
            ),
            merchantId: item.merchant.id,
          });
        } else {
          set({
            items: [...state.items, item],
            merchantId: item.merchant.id,
          });
        }
      },

      removeItem: (menuItemId) => {
        const items = get().items.filter(i => i.menuItem.id !== menuItemId);
        set({ items, merchantId: items.length > 0 ? get().merchantId : null });
      },

      updateQuantity: (menuItemId, quantity) => {
        if (quantity <= 0) {
          get().removeItem(menuItemId);
          return;
        }
        set({
          items: get().items.map(i =>
            i.menuItem.id === menuItemId ? { ...i, quantity } : i
          ),
        });
      },

      updateNotes: (menuItemId, notes) => {
        set({
          items: get().items.map(i =>
            i.menuItem.id === menuItemId ? { ...i, notes } : i
          ),
        });
      },

      clearCart: () => set({ items: [], merchantId: null }),

      getSubtotal: () => get().items.reduce((sum, item) => sum + item.menuItem.price * item.quantity, 0),

      getItemCount: () => get().items.reduce((sum, item) => sum + item.quantity, 0),
    }),
    {
      name: 'spot-cart-store',
    }
  )
);

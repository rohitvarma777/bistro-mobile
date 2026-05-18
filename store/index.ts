import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { api } from '@/lib/apiClient';

// ---- Types ----

export interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthState {
  user: User | null;
  accessToken: string | null;
  refreshToken: string | null;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  refreshTokens: () => Promise<void>;
  clearError: () => void;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image?: string;
  categoryId: string;
}

export interface CartItem {
  id: string;
  menuItemId: string;
  quantity: number;
  priceAtAddTime: number;
  menuItem: MenuItem;
}

interface CartState {
  items: CartItem[];
  total: number;
  addItem: (menuItemId: string, quantity: number) => Promise<void>;
  removeItem: (menuItemId: string) => Promise<void>;
  updateQuantity: (menuItemId: string, quantity: number) => Promise<void>;
  clearCart: () => Promise<void>;
  syncCart: () => Promise<void>;
}

// ---- Auth Store ----

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      isLoading: false,
      error: null,

      clearError: () => set({ error: null }),

      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/login', { email, password });
          set({
            user: response.data.user,
            accessToken: response.data.accessToken,
            refreshToken: response.data.refreshToken,
          });
        } catch (error: any) {
          const msg = error.response?.data?.error || error.message || 'Login failed';
          set({ error: msg });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      register: async (name, email, password) => {
        set({ isLoading: true, error: null });
        try {
          const response = await api.post('/auth/register', { name, email, password });
          set({
            user: response.data.user,
            accessToken: response.data.accessToken,
            refreshToken: response.data.refreshToken,
          });
        } catch (error: any) {
          const msg = error.response?.data?.error || error.message || 'Registration failed';
          set({ error: msg });
          throw error;
        } finally {
          set({ isLoading: false });
        }
      },

      logout: () => set({ user: null, accessToken: null, refreshToken: null }),

      refreshTokens: async () => {
        const { refreshToken, user } = get();
        if (!refreshToken) throw new Error('No refresh token');

        try {
          const response = await api.post('/auth/refresh', { refreshToken });
          set({
            accessToken: response.data.accessToken,
            refreshToken: response.data.refreshToken,
            user: response.data.user ?? user,
          });
        } catch (error) {
          set({ user: null, accessToken: null, refreshToken: null });
          throw error;
        }
      },
    }),
    {
      name: 'auth-store',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        user: state.user,
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
      }),
    }
  )
);

// ---- Cart Store ----

function computeTotal(items: CartItem[]): number {
  return items.reduce((sum, i) => sum + i.quantity * i.priceAtAddTime, 0);
}

export const useCartStore = create<CartState>((set, get) => ({
  items: [],
  total: 0,

  addItem: async (menuItemId, quantity) => {
    const snapshot = get().items;
    // Optimistic: bump quantity if exists, else add placeholder
    const existing = snapshot.find(i => i.menuItemId === menuItemId);
    const optimistic = existing
      ? snapshot.map(i => i.menuItemId === menuItemId ? { ...i, quantity: i.quantity + quantity } : i)
      : [...snapshot, { id: 'tmp', menuItemId, quantity, priceAtAddTime: 0, menuItem: { id: menuItemId } as MenuItem }];
    set({ items: optimistic, total: computeTotal(optimistic) });

    try {
      await api.post('/cart/items', { menuItemId, quantity });
      await get().syncCart();
    } catch (error) {
      set({ items: snapshot, total: computeTotal(snapshot) });
      throw error;
    }
  },

  removeItem: async (menuItemId) => {
    const snapshot = get().items;
    const optimistic = snapshot.filter(i => i.menuItemId !== menuItemId);
    set({ items: optimistic, total: computeTotal(optimistic) });

    try {
      await api.delete(`/cart/items/${menuItemId}`);
      await get().syncCart();
    } catch (error) {
      set({ items: snapshot, total: computeTotal(snapshot) });
      throw error;
    }
  },

  updateQuantity: async (menuItemId, quantity) => {
    if (quantity < 1) return get().removeItem(menuItemId);

    const snapshot = get().items;
    const optimistic = snapshot.map(i =>
      i.menuItemId === menuItemId ? { ...i, quantity } : i
    );
    set({ items: optimistic, total: computeTotal(optimistic) });

    try {
      await api.put(`/cart/items/${menuItemId}`, { quantity });
      await get().syncCart();
    } catch (error) {
      set({ items: snapshot, total: computeTotal(snapshot) });
      throw error;
    }
  },

  clearCart: async () => {
    const snapshot = get().items;
    set({ items: [], total: 0 });
    try {
      await api.delete('/cart');
    } catch (error) {
      set({ items: snapshot, total: computeTotal(snapshot) });
      throw error;
    }
  },

  syncCart: async () => {
    try {
      const response = await api.get('/cart');
      const items: CartItem[] = response.data?.items ?? [];
      set({ items, total: computeTotal(items) });
    } catch {
      // Silently ignore — stale local state is better than crashing
    }
  },
}));

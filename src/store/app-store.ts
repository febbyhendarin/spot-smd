import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { AppPage, User, AppSettings } from '@/lib/types';

interface AppState {
  // Navigation
  currentPage: AppPage;
  previousPage: AppPage | null;
  navigate: (page: AppPage) => void;
  goBack: () => void;

  // Auth
  isAuthenticated: boolean;
  user: User | null;
  token: string | null;
  login: (user: User, token: string) => void;
  logout: () => void;

  // UI
  sidebarOpen: boolean;
  setSidebarOpen: (open: boolean) => void;

  // App settings
  appSettings: AppSettings | null;
  setAppSettings: (settings: AppSettings) => void;

  // Customer zone
  customerZoneCityId: string | null;
  customerZoneCityName: string | null;
  setCustomerZone: (id: string | null, name: string | null) => void;

  // Selected items for navigation
  selectedMerchantId: string | null;
  setSelectedMerchantId: (id: string | null) => void;
  selectedOrderId: string | null;
  setSelectedOrderId: (id: string | null) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      currentPage: 'landing',
      previousPage: null,
      navigate: (page) => set({ previousPage: get().currentPage, currentPage: page }),
      goBack: () => {
        const prev = get().previousPage;
        if (prev) set({ currentPage: prev, previousPage: null });
      },

      isAuthenticated: false,
      user: null,
      token: null,
      login: (user, token) => set({ isAuthenticated: true, user, token }),
      logout: () => set({ isAuthenticated: false, user: null, token: null, currentPage: 'landing', previousPage: null }),

      sidebarOpen: true,
      setSidebarOpen: (open) => set({ sidebarOpen: open }),

      appSettings: null,
      setAppSettings: (settings) => set({ appSettings: settings }),

      customerZoneCityId: null,
      customerZoneCityName: null,
      setCustomerZone: (id, name) => set({ customerZoneCityId: id, customerZoneCityName: name }),

      selectedMerchantId: null,
      setSelectedMerchantId: (id) => set({ selectedMerchantId: id }),
      selectedOrderId: null,
      setSelectedOrderId: (id) => set({ selectedOrderId: id }),
    }),
    {
      name: 'spot-app-store',
      partialize: (state) => ({
        token: state.token,
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        currentPage: state.currentPage,
        customerZoneCityId: state.customerZoneCityId,
        customerZoneCityName: state.customerZoneCityName,
      }),
    }
  )
);

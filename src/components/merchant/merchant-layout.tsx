'use client';

import { MerchantDashboard } from './merchant-dashboard';
import { MerchantMenu } from './merchant-menu';
import { MerchantOrders } from './merchant-orders';
import { MerchantAnalytics } from './merchant-analytics';
import { MerchantWallet } from './merchant-wallet';
import { MerchantSettings } from './merchant-settings';
import { useAppStore } from '@/store/app-store';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { LayoutDashboard, Utensils, ShoppingBag, BarChart3, Wallet, Settings, LogOut } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const merchantNav = [
  { page: 'merchant-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'merchant-menu', label: 'Menu', icon: Utensils },
  { page: 'merchant-orders', label: 'Pesanan', icon: ShoppingBag },
  { page: 'merchant-analytics', label: 'Analitik', icon: BarChart3 },
  { page: 'merchant-wallet', label: 'Dompet', icon: Wallet },
  { page: 'merchant-settings', label: 'Pengaturan', icon: Settings },
];

// Mobile bottom navigation - hidden on desktop (sidebar handles desktop nav)
const bottomNavItems = [
  { page: 'merchant-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'merchant-orders', label: 'Pesanan', icon: ShoppingBag },
  { page: 'merchant-menu', label: 'Menu', icon: Utensils },
  { page: 'merchant-wallet', label: 'Dompet', icon: Wallet },
  { page: 'merchant-analytics', label: 'Analitik', icon: BarChart3 },
  { page: 'merchant-settings', label: 'Pengaturan', icon: Settings },
];

function MobileBottomNav({ currentPage, navigate }: { currentPage: string; navigate: (page: string) => void }) {
  const isMobile = useIsMobile();
  if (!isMobile) return null;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 md:hidden bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.06)]"
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}>
      <div className="flex items-center justify-around h-16">
        {bottomNavItems.map((item) => {
          const isActive = currentPage === item.page;
          return (
            <button
              key={item.page}
              onClick={() => navigate(item.page)}
              className={`flex flex-col items-center justify-center gap-0.5 min-w-[56px] min-h-[44px] px-1 py-1 rounded-lg transition-colors ${
                isActive
                  ? 'text-orange-600 bg-orange-50'
                  : 'text-gray-500 hover:text-gray-700 active:text-gray-900'
              }`}
            >
              <item.icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
              <span className="text-[10px] font-medium leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function MerchantLayout() {
  const { currentPage, navigate, logout } = useAppStore();

  return (
    <SidebarProvider>
      <Sidebar className="border-r">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('merchant-dashboard')}>
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <span className="font-bold text-lg text-orange-600">SPOT</span>
              <p className="text-xs text-muted-foreground">Merchant Panel</p>
            </div>
          </div>
        </SidebarHeader>
        <Separator />
        <SidebarContent className="p-2">
          <SidebarMenu>
            {merchantNav.map(item => (
              <SidebarMenuItem key={item.page}>
                <SidebarMenuButton
                  isActive={currentPage === item.page}
                  onClick={() => navigate(item.page)}
                >
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <div className="p-2 mt-auto">
          <SidebarMenuButton onClick={logout} className="text-red-500 hover:text-red-600">
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </SidebarMenuButton>
        </div>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <span className="font-medium">
            {merchantNav.find(n => n.page === currentPage)?.label || 'Dashboard'}
          </span>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-gray-50 min-h-[calc(100vh-3.5rem)] pb-20 md:pb-6">
          {currentPage === 'merchant-dashboard' && <MerchantDashboard />}
          {currentPage === 'merchant-menu' && <MerchantMenu />}
          {currentPage === 'merchant-orders' && <MerchantOrders />}
          {currentPage === 'merchant-analytics' && <MerchantAnalytics />}
          {currentPage === 'merchant-wallet' && <MerchantWallet />}
          {currentPage === 'merchant-settings' && <MerchantSettings />}
        </main>
        {/* Mobile Bottom Navigation */}
        <MobileBottomNav currentPage={currentPage} navigate={navigate} />
      </SidebarInset>
    </SidebarProvider>
  );
}

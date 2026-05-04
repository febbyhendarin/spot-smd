'use client';

import { MerchantDashboard } from './merchant-dashboard';
import { MerchantMenu } from './merchant-menu';
import { MerchantOrders } from './merchant-orders';
import { MerchantAnalytics } from './merchant-analytics';
import { MerchantWallet } from './merchant-wallet';
import { MerchantSettings } from './merchant-settings';
import { MerchantChat } from './merchant-chat';
import { useAppStore } from '@/store/app-store';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { LayoutDashboard, Utensils, ShoppingBag, BarChart3, Wallet, Settings, MessageCircle, LogOut } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const merchantNav = [
  { page: 'merchant-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'merchant-menu', label: 'Menu', icon: Utensils },
  { page: 'merchant-orders', label: 'Pesanan', icon: ShoppingBag },
  { page: 'merchant-analytics', label: 'Analitik', icon: BarChart3 },
  { page: 'merchant-wallet', label: 'Wallet', icon: Wallet },
  { page: 'merchant-settings', label: 'Pengaturan', icon: Settings },
  { page: 'merchant-chat', label: 'Chat', icon: MessageCircle },
];

export function MerchantLayout() {
  const { currentPage, navigate, logout } = useAppStore();

  return (
    <SidebarProvider>
      <Sidebar className="border-r">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('merchant-dashboard')}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <span className="font-bold text-lg text-blue-600">SPOT</span>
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
        <main className="flex-1 p-4 md:p-6 bg-gray-50 min-h-[calc(100vh-3.5rem)]">
          {currentPage === 'merchant-dashboard' && <MerchantDashboard />}
          {currentPage === 'merchant-menu' && <MerchantMenu />}
          {currentPage === 'merchant-orders' && <MerchantOrders />}
          {currentPage === 'merchant-analytics' && <MerchantAnalytics />}
          {currentPage === 'merchant-wallet' && <MerchantWallet />}
          {currentPage === 'merchant-settings' && <MerchantSettings />}
          {currentPage === 'merchant-chat' && <MerchantChat />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

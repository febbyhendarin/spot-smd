'use client';

import { AdminDashboard } from './admin-dashboard';
import { AdminUsers } from './admin-users';
import { AdminMerchants } from './admin-merchants';
import { AdminOrders } from './admin-orders';
import { AdminReports } from './admin-reports';
import { AdminFraud } from './admin-fraud';
import { AdminSettings } from './admin-settings';
import { AdminZones } from './admin-zones';
import { AdminCommission } from './admin-commission';
import { AdminWallets } from './admin-wallet';
import { useAppStore } from '@/store/app-store';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { LayoutDashboard, Users, Store, ShoppingBag, BarChart3, Shield, Settings, MapPin, Percent, LogOut, Wallet } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const adminNav = [
  { page: 'admin-dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { page: 'admin-users', label: 'Kelola User', icon: Users },
  { page: 'admin-merchants', label: 'Kelola Merchant', icon: Store },
  { page: 'admin-orders', label: 'Pesanan', icon: ShoppingBag },
  { page: 'admin-reports', label: 'Laporan', icon: BarChart3 },
  { page: 'admin-fraud', label: 'Fraud & Log', icon: Shield },
  { page: 'admin-zones', label: 'Zona Lokasi', icon: MapPin },
  { page: 'admin-commission', label: 'Komisi & Biaya', icon: Percent },
  { page: 'admin-wallet', label: 'Kelola Dompet', icon: Wallet },
  { page: 'admin-settings', label: 'Pengaturan', icon: Settings },
];

export function AdminLayout() {
  const { currentPage, navigate, logout } = useAppStore();

  return (
    <SidebarProvider>
      <Sidebar className="border-r">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('admin-dashboard')}>
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <span className="font-bold text-lg text-orange-600">SPOT</span>
              <p className="text-xs text-muted-foreground">Admin Panel</p>
            </div>
          </div>
        </SidebarHeader>
        <Separator />
        <SidebarContent className="p-2">
          <SidebarMenu>
            {adminNav.map(item => (
              <SidebarMenuItem key={item.page}>
                <SidebarMenuButton isActive={currentPage === item.page} onClick={() => navigate(item.page)}>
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
          <span className="font-medium">{adminNav.find(n => n.page === currentPage)?.label || 'Dashboard'}</span>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-gray-50 min-h-[calc(100vh-3.5rem)]">
          {currentPage === 'admin-dashboard' && <AdminDashboard />}
          {currentPage === 'admin-users' && <AdminUsers />}
          {currentPage === 'admin-merchants' && <AdminMerchants />}
          {currentPage === 'admin-orders' && <AdminOrders />}
          {currentPage === 'admin-reports' && <AdminReports />}
          {currentPage === 'admin-fraud' && <AdminFraud />}
          {currentPage === 'admin-zones' && <AdminZones />}
          {currentPage === 'admin-commission' && <AdminCommission />}
          {currentPage === 'admin-wallet' && <AdminWallets />}
          {currentPage === 'admin-settings' && <AdminSettings />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

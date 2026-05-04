'use client';

import { DriverHome } from './driver-home';
import { DriverOrders } from './driver-orders';
import { DriverDelivery } from './driver-delivery';
import { DriverEarnings } from './driver-earnings';
import { DriverChat } from './driver-chat';
import { DriverProfile } from './driver-profile';
import { useAppStore } from '@/store/app-store';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Home, ShoppingBag, Truck, DollarSign, MessageCircle, LogOut, UserCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const driverNav = [
  { page: 'driver-home', label: 'Beranda', icon: Home },
  { page: 'driver-orders', label: 'Pesanan Masuk', icon: ShoppingBag },
  { page: 'driver-delivery', label: 'Pengiriman', icon: Truck },
  { page: 'driver-earnings', label: 'Pendapatan', icon: DollarSign },
  { page: 'driver-chat', label: 'Chat', icon: MessageCircle },
];

export function DriverLayout() {
  const { currentPage, navigate, logout } = useAppStore();

  return (
    <SidebarProvider>
      <Sidebar className="border-r">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('driver-home')}>
            <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <span className="font-bold text-lg text-blue-600">SPOT</span>
              <p className="text-xs text-muted-foreground">Driver Panel</p>
            </div>
          </div>
        </SidebarHeader>
        <Separator />
        <SidebarContent className="p-2">
          <SidebarMenu>
            {driverNav.map(item => (
              <SidebarMenuItem key={item.page}>
                <SidebarMenuButton isActive={currentPage === item.page} onClick={() => navigate(item.page)}>
                  <item.icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            ))}
          </SidebarMenu>
        </SidebarContent>
        <div className="p-2 mt-auto space-y-1">
          <SidebarMenuButton onClick={() => navigate('driver-profile')} isActive={currentPage === 'driver-profile'}>
            <UserCircle className="h-4 w-4" />
            <span>Profil</span>
          </SidebarMenuButton>
          <SidebarMenuButton onClick={logout} className="text-red-500 hover:text-red-600">
            <LogOut className="h-4 w-4" />
            <span>Logout</span>
          </SidebarMenuButton>
        </div>
      </Sidebar>
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4">
          <SidebarTrigger />
          <span className="font-medium">{driverNav.find(n => n.page === currentPage)?.label || (currentPage === 'driver-profile' ? 'Profil' : 'Beranda')}</span>
        </header>
        <main className="flex-1 p-4 md:p-6 bg-gray-50 min-h-[calc(100vh-3.5rem)]">
          {currentPage === 'driver-home' && <DriverHome />}
          {currentPage === 'driver-orders' && <DriverOrders />}
          {currentPage === 'driver-delivery' && <DriverDelivery />}
          {currentPage === 'driver-earnings' && <DriverEarnings />}
          {currentPage === 'driver-chat' && <DriverChat />}
          {currentPage === 'driver-profile' && <DriverProfile />}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}

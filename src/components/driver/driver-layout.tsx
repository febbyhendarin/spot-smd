'use client';

import { DriverHome } from './driver-home';
import { DriverOrders } from './driver-orders';
import { DriverDelivery } from './driver-delivery';
import { DriverEarnings } from './driver-earnings';
import { DriverProfile } from './driver-profile';
import { useAppStore } from '@/store/app-store';
import { useIsMobile } from '@/hooks/use-mobile';
import { SidebarProvider, Sidebar, SidebarContent, SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { Home, ShoppingBag, Truck, DollarSign, LogOut, UserCircle } from 'lucide-react';
import { Separator } from '@/components/ui/separator';

const driverNav = [
  { page: 'driver-home', label: 'Beranda', icon: Home },
  { page: 'driver-orders', label: 'Pesanan Masuk', icon: ShoppingBag },
  { page: 'driver-delivery', label: 'Pengiriman', icon: Truck },
  { page: 'driver-earnings', label: 'Pendapatan', icon: DollarSign },
];

const bottomNavItems = [
  { page: 'driver-home', label: 'Beranda', icon: Home },
  { page: 'driver-orders', label: 'Pesanan', icon: ShoppingBag },
  { page: 'driver-delivery', label: 'Antar', icon: Truck },
  { page: 'driver-earnings', label: 'Saldo', icon: DollarSign },
  { page: 'driver-profile', label: 'Profil', icon: UserCircle },
];

export function DriverLayout() {
  const { currentPage, navigate, logout } = useAppStore();
  const isMobile = useIsMobile();

  return (
    <SidebarProvider>
      <Sidebar className="border-r">
        <SidebarHeader className="p-4">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('driver-home')}>
            <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">S</span>
            </div>
            <div>
              <span className="font-bold text-lg text-orange-600">SPOT</span>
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
          <SidebarTrigger className={isMobile ? 'hidden' : ''} />
          <span className="font-medium">{driverNav.find(n => n.page === currentPage)?.label || (currentPage === 'driver-profile' ? 'Profil' : 'Beranda')}</span>
        </header>
        <main className="flex-1 p-3 sm:p-4 md:p-6 bg-gray-50 min-h-[calc(100vh-3.5rem)] pb-20 md:pb-6">
          {currentPage === 'driver-home' && <DriverHome />}
          {currentPage === 'driver-orders' && <DriverOrders />}
          {currentPage === 'driver-delivery' && <DriverDelivery />}
          {currentPage === 'driver-earnings' && <DriverEarnings />}
          {currentPage === 'driver-profile' && <DriverProfile />}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 pb-safe shadow-[0_-2px_10px_rgba(0,0,0,0.05)]">
          <div className="flex items-stretch justify-around h-16">
            {bottomNavItems.map(item => {
              const isActive = currentPage === item.page;
              return (
                <button
                  key={item.page}
                  onClick={() => navigate(item.page)}
                  className={`relative flex flex-col items-center justify-center flex-1 min-w-0 gap-0.5 transition-colors active:scale-95 ${
                    isActive
                      ? 'text-orange-600'
                      : 'text-gray-400 active:text-gray-600'
                  }`}
                  aria-label={item.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? 'stroke-[2.5]' : ''}`} strokeWidth={isActive ? 2.5 : 1.5} />
                  <span className="text-[10px] font-medium leading-tight truncate max-w-full px-1">
                    {item.label}
                  </span>
                  {isActive && (
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full bg-orange-600" />
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      </SidebarInset>
    </SidebarProvider>
  );
}

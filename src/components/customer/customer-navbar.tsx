'use client';

import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/app-store';
import { MapPin, LogOut, Truck } from 'lucide-react';

export function CustomerNavbar() {
  const { navigate, logout, customerZoneCityName, currentPage } = useAppStore();

  const cityName = customerZoneCityName || 'Pilih Kota';

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-3 sm:px-4">
        <div className="flex items-center justify-between h-14 sm:h-16">
          {/* Left - Logo & City */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('customer-home')}>
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="font-bold text-xl text-blue-600 hidden sm:block">SPOT</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="gap-1 text-xs sm:text-sm min-h-[36px] sm:min-h-0 max-w-[140px] sm:max-w-none"
              onClick={() => navigate('customer-profile')}
            >
              <MapPin className="h-3.5 w-3.5 flex-shrink-0" />
              <span className="truncate">{cityName}</span>
            </Button>
          </div>

          {/* Center - Kurir */}
          <Button
            variant="ghost"
            size="sm"
            className={`gap-1.5 text-xs sm:text-sm font-medium ${currentPage === 'customer-kurir' ? 'text-blue-600 bg-blue-50' : 'text-gray-600 hover:text-blue-600'}`}
            onClick={() => navigate('customer-kurir')}
          >
            <Truck className="h-4 w-4" />
            <span className="hidden sm:inline">Kurir</span>
          </Button>

          {/* Right - Actions (desktop only for most, mobile minimal) */}
          <div className="flex items-center gap-1 sm:gap-2">
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout" className="hidden sm:flex">
              <LogOut className="h-5 w-5 text-gray-400" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}

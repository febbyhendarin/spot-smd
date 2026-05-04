'use client';

import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/app-store';
import { MapPin, LogOut } from 'lucide-react';

export function CustomerNavbar() {
  const { navigate, logout, customerZoneCityName, appSettings } = useAppStore();

  const cityName = customerZoneCityName || 'Pilih Kota';
  const appName = appSettings?.appName || 'SPOT';
  const logo = appSettings?.logo || '';
  const slogan = appSettings?.slogan || '';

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
              <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center flex-shrink-0 overflow-hidden">
                {logo ? (
                  <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
                ) : (
                  <span className="text-white font-bold text-sm">{appName.charAt(0) || 'S'}</span>
                )}
              </div>
              <div className="flex flex-col leading-tight">
                <span className="font-bold text-base sm:text-xl text-orange-600">{appName}</span>
                {slogan && (
                  <span className="text-[10px] sm:text-xs text-gray-400 leading-tight hidden sm:block line-clamp-1 max-w-[180px]">{slogan}</span>
                )}
              </div>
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

          {/* Right - Actions (desktop only) */}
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

'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { api } from '@/lib/api';
import {
  Search, ShoppingCart, Clock, User, MapPin, Menu, X, Home, LogOut
} from 'lucide-react';

export function CustomerNavbar() {
  const { navigate, logout } = useAppStore();
  const { getItemCount } = useCartStore();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    api.get<{ profile: any }>('/auth/me').then((data) => {
      setProfile(data.profile);
    }).catch(() => {});
  }, []);

  const itemCount = getItemCount();
  const cityName = profile?.zoneCity?.name || 'Pilih Kota';

  const handleLogout = () => {
    logout();
  };

  return (
    <header className="sticky top-0 z-50 bg-white border-b shadow-sm">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Left - Logo & City */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => navigate('customer-home')}>
              <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-sm">S</span>
              </div>
              <span className="font-bold text-xl text-blue-600 hidden sm:block">SPOT</span>
            </div>
            <Button variant="outline" size="sm" className="gap-1 text-sm" onClick={() => navigate('customer-profile')}>
              <MapPin className="h-3.5 w-3.5" />
              <span className="max-w-[100px] truncate">{cityName}</span>
            </Button>
          </div>

          {/* Center - Search */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Cari makanan atau restoran..."
                className="pl-9 bg-gray-50 border-gray-200"
                onFocus={() => navigate('customer-search')}
              />
            </div>
          </div>

          {/* Right - Actions */}
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => navigate('customer-search')}>
              <Search className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('customer-cart')}>
              <ShoppingCart className="h-5 w-5" />
              {itemCount > 0 && (
                <Badge className="absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 bg-blue-600 text-white text-xs">
                  {itemCount}
                </Badge>
              )}
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate('customer-order-history')}>
              <Clock className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={() => navigate('customer-profile')}>
              <User className="h-5 w-5" />
            </Button>
            <Button variant="ghost" size="icon" onClick={handleLogout} title="Logout">
              <LogOut className="h-5 w-5 text-gray-400" />
            </Button>
            <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}>
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden pb-4 space-y-2">
            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => { navigate('customer-home'); setMobileMenuOpen(false); }}>
              <Home className="h-4 w-4" /> Home
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => { navigate('customer-search'); setMobileMenuOpen(false); }}>
              <Search className="h-4 w-4" /> Cari
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => { navigate('customer-cart'); setMobileMenuOpen(false); }}>
              <ShoppingCart className="h-4 w-4" /> Keranjang {itemCount > 0 && `(${itemCount})`}
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => { navigate('customer-order-history'); setMobileMenuOpen(false); }}>
              <Clock className="h-4 w-4" /> Pesanan Saya
            </Button>
            <Button variant="ghost" className="w-full justify-start gap-2" onClick={() => { navigate('customer-profile'); setMobileMenuOpen(false); }}>
              <User className="h-4 w-4" /> Profil
            </Button>
          </div>
        )}
      </div>
    </header>
  );
}

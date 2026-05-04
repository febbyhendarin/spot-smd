'use client';

import { CustomerHome } from './customer-home';
import { CustomerSearch } from './customer-search';
import { CustomerMerchantDetail } from './customer-merchant-detail';
import { CustomerCart } from './customer-cart';
import { CustomerCheckout } from './customer-checkout';
import { CustomerOrderTracking } from './customer-order-tracking';
import { CustomerOrderHistory } from './customer-order-history';
import { CustomerProfile } from './customer-profile';
import { CustomerNavbar } from './customer-navbar';
import { CustomerKurir } from './customer-kurir';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { Home, Search, Clock, User, ShoppingCart, Truck } from 'lucide-react';

export function CustomerLayout() {
  const { currentPage, navigate } = useAppStore();
  const { getItemCount } = useCartStore();
  const itemCount = getItemCount();

  const NAV_ITEMS = [
    { page: 'customer-home', label: 'Home', icon: Home },
    { page: 'customer-search', label: 'Cari', icon: Search },
    { page: 'customer-cart', label: 'Keranjang', icon: ShoppingCart, badge: itemCount },
    { page: 'customer-kurir', label: 'Kurir', icon: Truck },
    { page: 'customer-order-history', label: 'Pesanan', icon: Clock },
    { page: 'customer-profile', label: 'Profil', icon: User },
  ] as const;

  // Pages where the bottom nav should be hidden (they have their own fixed bottom bars)
  const hideBottomNav = currentPage === 'customer-checkout' || currentPage === 'customer-cart' || currentPage === 'customer-kurir';

  return (
    <div className="min-h-screen min-h-[100dvh] flex flex-col bg-gray-50">
      <CustomerNavbar />
      <main className="flex-1 pb-20 md:pb-0">
        {currentPage === 'customer-home' && <CustomerHome />}
        {currentPage === 'customer-search' && <CustomerSearch />}
        {currentPage === 'customer-merchant-detail' && <CustomerMerchantDetail />}
        {currentPage === 'customer-cart' && <CustomerCart />}
        {currentPage === 'customer-checkout' && <CustomerCheckout />}
        {currentPage === 'customer-order-tracking' && <CustomerOrderTracking />}
        {currentPage === 'customer-order-history' && <CustomerOrderHistory />}
        {currentPage === 'customer-profile' && <CustomerProfile />}
        {currentPage === 'customer-kurir' && <CustomerKurir />}
      </main>

      {/* Mobile Bottom Navigation */}
      {!hideBottomNav && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-200 shadow-[0_-2px_10px_rgba(0,0,0,0.08)]">
          <div className="flex items-center justify-around h-16 pb-safe">
            {NAV_ITEMS.map(({ page, label, icon: Icon, badge }) => {
              const isActive = currentPage === page;
              return (
                <button
                  key={page}
                  onClick={() => navigate(page)}
                  className={`flex flex-col items-center justify-center min-w-[52px] min-h-[44px] gap-0.5 relative transition-colors ${
                    isActive ? 'text-blue-600' : 'text-gray-500 hover:text-gray-700'
                  }`}
                >
                  <div className="relative">
                    <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 2} />
                    {badge !== undefined && badge > 0 && (
                      <span className="absolute -top-1.5 -right-2 h-4 min-w-[16px] px-1 flex items-center justify-center rounded-full bg-blue-600 text-white text-[10px] font-bold">
                        {badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] leading-tight ${isActive ? 'font-semibold' : 'font-medium'}`}>
                    {label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}

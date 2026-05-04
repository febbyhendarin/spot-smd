'use client';

import { CustomerHome } from './customer-home';
import { CustomerSearch } from './customer-search';
import { CustomerMerchantDetail } from './customer-merchant-detail';
import { CustomerCart } from './customer-cart';
import { CustomerCheckout } from './customer-checkout';
import { CustomerOrderTracking } from './customer-order-tracking';
import { CustomerOrderHistory } from './customer-order-history';
import { CustomerProfile } from './customer-profile';
import { CustomerChat } from './customer-chat';
import { CustomerNavbar } from './customer-navbar';
import { useAppStore } from '@/store/app-store';

export function CustomerLayout() {
  const { currentPage } = useAppStore();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <CustomerNavbar />
      <main className="flex-1">
        {currentPage === 'customer-home' && <CustomerHome />}
        {currentPage === 'customer-search' && <CustomerSearch />}
        {currentPage === 'customer-merchant-detail' && <CustomerMerchantDetail />}
        {currentPage === 'customer-cart' && <CustomerCart />}
        {currentPage === 'customer-checkout' && <CustomerCheckout />}
        {currentPage === 'customer-order-tracking' && <CustomerOrderTracking />}
        {currentPage === 'customer-order-history' && <CustomerOrderHistory />}
        {currentPage === 'customer-profile' && <CustomerProfile />}
        {currentPage === 'customer-chat' && <CustomerChat />}
      </main>
    </div>
  );
}

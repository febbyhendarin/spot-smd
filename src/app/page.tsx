'use client';

import { useEffect } from 'react';
import { useAppStore } from '@/store/app-store';
import { LandingPage } from '@/components/landing/landing-page';
import { CustomerLayout } from '@/components/customer/customer-layout';
import { MerchantLayout } from '@/components/merchant/merchant-layout';
import { DriverLayout } from '@/components/driver/driver-layout';
import { AdminLayout } from '@/components/admin/admin-layout';

export default function HomePage() {
  const { currentPage, isAuthenticated, user } = useAppStore();

  useEffect(() => {
    // Fetch app settings on mount
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        if (data.settings) {
          useAppStore.getState().setAppSettings(data.settings);
        }
      })
      .catch(() => {});
  }, []);

  // Landing page (not authenticated or on landing page)
  if (!isAuthenticated || currentPage === 'landing') {
    return <LandingPage />;
  }

  // Role-based dashboard
  switch (user?.role) {
    case 'CUSTOMER':
      return <CustomerLayout />;
    case 'MERCHANT':
      return <MerchantLayout />;
    case 'DRIVER':
      return <DriverLayout />;
    case 'ADMIN':
      return <AdminLayout />;
    default:
      return <LandingPage />;
  }
}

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
    // GET /api/settings returns a flat map like { taxRate: "10", serviceFee: "5000", ... }
    // Need to build an AppSettings object for the store
    fetch('/api/settings')
      .then(res => res.json())
      .then(data => {
        // Support both flat response and { settings: {...} } wrapper
        const s = data.settings || data;
        if (s && typeof s === 'object') {
          useAppStore.getState().setAppSettings({
            appName: s.appName || s.app_name || 'SPOT',
            slogan: s.slogan || '',
            companyName: s.companyName || s.company_name || '',
            logo: s.logo || '',
            whatsapp: s.whatsapp || '',
            driverCommission: parseFloat(s.driverCommission || s.driver_commission || '20'),
            merchantCommission: parseFloat(s.merchantCommission || s.merchant_commission || '15'),
            taxRate: parseFloat(s.taxRate || s.tax_rate || '10'),
            serviceFee: parseFloat(s.serviceFee || s.service_fee_rate || '5000'),
          });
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

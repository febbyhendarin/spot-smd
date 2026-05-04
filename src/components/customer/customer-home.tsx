'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { MerchantProfile, Promo } from '@/lib/types';
import type { Order } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import {
  Search, Star, Clock, ChevronRight, Gift, Utensils, MapPin, Package, Truck, ChefHat, CheckCircle, XCircle,
} from 'lucide-react';

const CATEGORIES = [
  { name: 'Sembreak', emoji: '🥐' },
  { name: 'Nasi Goreng', emoji: '🍛' },
  { name: 'Bakso', emoji: '🍜' },
  { name: 'Ayam', emoji: '🍗' },
  { name: 'Mie', emoji: '🍝' },
  { name: 'Minuman', emoji: '🥤' },
];

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function getActiveOrderIcon(status: string) {
  switch (status) {
    case 'PENDING': return <Clock className="h-5 w-5 text-yellow-500" />;
    case 'ACCEPTED_MERCHANT': return <Package className="h-5 w-5 text-orange-500" />;
    case 'PREPARING': return <ChefHat className="h-5 w-5 text-orange-500" />;
    case 'READY': return <Package className="h-5 w-5 text-green-500" />;
    case 'PICKED_UP': return <Truck className="h-5 w-5 text-indigo-500" />;
    default: return <Clock className="h-5 w-5 text-gray-400" />;
  }
}

function getStatusLabel(status: string): string {
  const found = ORDER_STATUSES.find(s => s.value === status);
  return found?.label || status;
}

export function CustomerHome() {
  const { user, navigate, setSelectedMerchantId, setSelectedOrderId, customerZoneCityId, customerZoneCityName, setCustomerZone, appSettings } = useAppStore();
  const appName = appSettings?.appName || 'SPOT';
  const slogan = appSettings?.slogan || '';
  const logo = appSettings?.logo || '';

  const [promos, setPromos] = useState<Promo[]>([]);
  const [merchants, setMerchants] = useState<MerchantProfile[]>([]);
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // 1) Fetch profile first to get zoneCityId
        const profileData = await api.get<{ profile: any }>('/auth/me').catch(() => ({ profile: null }));
        if (profileData.profile) {
          setProfile(profileData.profile);
          if (profileData.profile.zoneCityId && profileData.profile.zoneCity?.name) {
            setCustomerZone(profileData.profile.zoneCityId, profileData.profile.zoneCity.name);
          }
        }

        // 2) Determine the zoneCityId to use for filtering
        const zoneId = profileData.profile?.zoneCityId || customerZoneCityId || '';

        // 3) Fetch promos, merchants, and active orders in parallel
        const [promosData, merchantsData, ordersData] = await Promise.all([
          api.get<Promo[]>('/promos').catch(() => []),
          api.get<{ merchants: MerchantProfile[] }>(`/merchants?zoneCityId=${zoneId}&limit=50`).catch(() => ({ merchants: [] })),
          api.get<{ orders: Order[] }>('/orders').catch(() => ({ orders: [] })),
        ]);

        const activePromos = (promosData || [])
          .filter((p: Promo) => p.isActive !== false)
          .slice(0, 3);
        setPromos(activePromos);
        setMerchants(merchantsData.merchants || []);

        // Filter active orders (not delivered/cancelled)
        const active = (ordersData?.orders || []).filter(
          (o: Order) => !['DELIVERED', 'CANCELLED'].includes(o.status)
        );
        setActiveOrders(active);
      } catch {
        // silent
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleCategoryClick = (categoryName: string) => {
    useAppStore.getState().navigate('customer-search');
    sessionStorage.setItem('spot-search-query', categoryName);
  };

  const handleMerchantClick = (merchant: MerchantProfile) => {
    setSelectedMerchantId(merchant.id);
    navigate('customer-merchant-detail');
  };

  const displayCity = customerZoneCityName || profile?.zoneCity?.name;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 sm:py-6 space-y-5 sm:space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-orange-600 to-orange-500 rounded-2xl p-4 sm:p-6 text-white relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute -top-6 -right-6 w-32 h-32 rounded-full bg-white/10 blur-xl" />
        <div className="absolute bottom-2 right-16 w-20 h-20 rounded-full bg-orange-400/20 blur-lg" />

        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-1">
            {logo ? (
              <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center overflow-hidden flex-shrink-0">
                <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
              </div>
            ) : null}
            <h1 className="text-xl sm:text-2xl font-bold">Selamat Datang, {user?.name?.split(' ')[0] || 'User'}! 👋</h1>
          </div>
          {slogan && (
            <p className="text-orange-100 text-sm mt-1 line-clamp-1">{slogan}</p>
          )}
          <Button
            className="mt-3 sm:mt-4 bg-white text-orange-600 hover:bg-orange-50 gap-2 shadow-md min-h-11 sm:min-h-0"
            onClick={() => navigate('customer-search')}
          >
            <Search className="h-4 w-4" />
            Cari makanan atau restoran...
          </Button>
        </div>
      </div>

      {/* Active Orders Section */}
      {!loading && activeOrders.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-bold flex items-center gap-2">
              <Truck className="h-5 w-5 text-orange-600" />
              Pesanan Aktif
            </h2>
            <Button variant="ghost" size="sm" className="text-orange-600 text-sm min-h-9" onClick={() => navigate('customer-order-history')}>
              Lihat Semua
            </Button>
          </div>
          <div className="space-y-3">
            {activeOrders.map((order) => (
              <Card
                key={order.id}
                className="hover:shadow-md transition-shadow cursor-pointer border-orange-200 bg-gradient-to-r from-orange-50/50 to-white active:scale-[0.99] transition-transform"
                onClick={() => {
                  setSelectedOrderId(order.id);
                  navigate('customer-order-tracking');
                }}
              >
                <CardContent className="p-3 sm:p-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center flex-shrink-0">
                      {getActiveOrderIcon(order.status)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-gray-900">#{order.orderNumber.slice(-6)}</span>
                        <span className="text-xs font-medium text-orange-600">{getStatusLabel(order.status)}</span>
                      </div>
                      <p className="text-sm text-gray-600 truncate mt-0.5">{order.merchant?.name || 'Merchant'}</p>
                      <p className="text-sm font-semibold text-orange-600 mt-0.5">{formatCurrency(order.total)}</p>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Quick Access: Pesanan Saya */}
      {!loading && activeOrders.length === 0 && (
        <button
          className="w-full flex items-center gap-3 p-3 sm:p-4 bg-white rounded-xl border hover:border-orange-300 hover:shadow-sm transition-all min-h-[56px] active:scale-[0.99]"
          onClick={() => navigate('customer-order-history')}
        >
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-orange-50 flex items-center justify-center flex-shrink-0">
            <Clock className="h-5 w-5 text-orange-600" />
          </div>
          <div className="flex-1 text-left">
            <p className="text-sm font-semibold text-gray-900">Pesanan Saya</p>
            <p className="text-xs text-gray-500">Lihat riwayat dan status pesanan</p>
          </div>
          <ChevronRight className="h-5 w-5 text-gray-400" />
        </button>
      )}

      {/* City Filter Indicator */}
      {displayCity && (
        <div className="flex items-center gap-2 px-1">
          <Badge variant="outline" className="bg-orange-50 border-orange-200 text-orange-700 gap-1.5 py-1">
            <MapPin className="h-3 w-3" />
            Menampilkan merchant di <strong>{displayCity}</strong>
          </Badge>
        </div>
      )}

      {/* Promo Cards */}
      {!loading && promos.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Gift className="h-5 w-5 text-orange-600" />
              Promo Spesial
            </h2>
          </div>
          <div className="flex gap-3 overflow-x-auto pb-2 -mx-4 px-4 snap-x snap-mandatory">
            {promos.map((promo) => (
              <Card key={promo.id} className="min-w-[280px] snap-start border-orange-200 bg-gradient-to-br from-orange-50 to-white flex-shrink-0">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant="outline" className="border-orange-400 text-orange-600 font-bold text-xs mb-2">
                        {promo.code}
                      </Badge>
                      <p className="text-sm text-gray-700 font-medium">{promo.description || 'Promo spesial'}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        {promo.discountType === 'PERCENTAGE'
                          ? `Diskon ${promo.discountValue}%`
                          : `Diskon ${formatCurrency(promo.discountValue)}`}
                        {promo.minOrder > 0 && ` • Min. ${formatCurrency(promo.minOrder)}`}
                      </p>
                    </div>
                    <div className="text-3xl">🎁</div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {loading && (
        <div className="flex gap-3 overflow-x-auto pb-2">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="min-w-[280px] h-[120px] rounded-xl flex-shrink-0" />
          ))}
        </div>
      )}

      {/* Popular Categories */}
      <div>
        <h2 className="text-base sm:text-lg font-bold mb-3 flex items-center gap-2">
          <Utensils className="h-5 w-5 text-orange-600" />
          Kategori Populer
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 sm:gap-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              className="flex flex-col items-center gap-1.5 p-2 sm:p-3 rounded-xl bg-white border hover:border-orange-300 hover:shadow-sm transition-all active:scale-95 min-h-[72px] sm:min-h-0"
              onClick={() => handleCategoryClick(cat.name)}
            >
              <span className="text-2xl sm:text-3xl">{cat.emoji}</span>
              <span className="text-[11px] sm:text-xs font-medium text-gray-700 text-center leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Nearby Merchants */}
      <div>
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base sm:text-lg font-bold">
            {displayCity ? `Restoran di ${displayCity}` : 'Restoran Terdekat'}
          </h2>
          {!displayCity && (
            <Button variant="ghost" size="sm" className="text-orange-600 text-sm min-h-9" onClick={() => navigate('customer-profile')}>
              Pilih Kota
            </Button>
          )}
        </div>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-[120px] rounded-xl" />
            ))}
          </div>
        ) : merchants.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-4xl mb-2">🏪</p>
            <p className="text-gray-500">
              {displayCity
                ? 'Belum ada restoran di kota ini'
                : 'Pilih kota terlebih dahulu untuk melihat restoran'}
            </p>
            <Button variant="link" className="text-orange-600 mt-2" onClick={() => navigate('customer-profile')}>
              {displayCity ? 'Ganti Kota' : 'Pilih Kota'}
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {merchants.map((merchant) => (
              <Card
                key={merchant.id}
                className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden active:scale-[0.99] transition-transform"
                onClick={() => handleMerchantClick(merchant)}
              >
                <CardContent className="p-3 sm:p-4">
                  <div className="flex gap-3 sm:gap-4">
                    {/* Merchant Logo */}
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-lg bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
                      {merchant.logo ? (
                        <img src={merchant.logo} alt={merchant.name} className="w-full h-full object-cover" />
                      ) : (
                        <span className="text-3xl">🍽️</span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-semibold text-gray-900 truncate">{merchant.name}</h3>
                        {merchant.isOpen ? (
                          <Badge className="bg-green-100 text-green-700 text-xs flex-shrink-0">Buka</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-xs flex-shrink-0">Tutup</Badge>
                        )}
                      </div>
                      <p className="text-sm text-gray-500 mt-1 line-clamp-1">{merchant.description || 'Restoran'}</p>
                      <div className="flex items-center gap-3 mt-2 text-xs text-gray-500">
                        <span className="flex items-center gap-1 text-yellow-600">
                          <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                          {merchant.rating?.toFixed(1) || '0.0'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          15-30 min
                        </span>
                        {merchant.zoneCity && (
                          <span className="text-orange-500">{merchant.zoneCity.name}</span>
                        )}
                      </div>
                    </div>
                    <ChevronRight className="h-5 w-5 text-gray-400 self-center flex-shrink-0" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

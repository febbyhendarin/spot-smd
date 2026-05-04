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
import {
  Search, Star, Clock, ChevronRight, Gift, Utensils,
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

export function CustomerHome() {
  const { user, navigate, setSelectedMerchantId } = useAppStore();
  const [promos, setPromos] = useState<Promo[]>([]);
  const [merchants, setMerchants] = useState<MerchantProfile[]>([]);
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [profileData, promosData, merchantsData] = await Promise.all([
          api.get<{ profile: any }>('/auth/me').catch(() => ({ profile: null })),
          api.get<{ promos: Promo[] }>('/promos').catch(() => ({ promos: [] })),
          api.get<{ merchants: MerchantProfile[] }>('/merchants?zoneCityId=' + (profile?.zoneCityId || '')).catch(() => ({ merchants: [] })),
        ]);
        if (profileData.profile) setProfile(profileData.profile);
        const activePromos = promosData.promos?.filter(p => p.isActive !== false).slice(0, 3) || [];
        setPromos(activePromos);
        // If we now have zoneCityId and merchants are empty, refetch
        if (!merchantsData.merchants?.length && profileData.profile?.zoneCityId) {
          const mRes = await api.get<{ merchants: MerchantProfile[] }>(`/merchants?zoneCityId=${profileData.profile.zoneCityId}`);
          setMerchants(mRes.merchants || []);
        } else {
          setMerchants(merchantsData.merchants || []);
        }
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
    // Store the search query in a temporary location - use sessionStorage
    sessionStorage.setItem('spot-search-query', categoryName);
  };

  const handleMerchantClick = (merchant: MerchantProfile) => {
    setSelectedMerchantId(merchant.id);
    navigate('customer-merchant-detail');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      {/* Welcome Banner */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-500 rounded-2xl p-6 text-white">
        <h1 className="text-2xl font-bold">Selamat Datang, {user?.name?.split(' ')[0] || 'User'}! 👋</h1>
        <p className="text-blue-100 mt-1">
          <span className="flex items-center gap-1">
            📍 {profile?.zoneCity?.name || user?.name || 'Pilih kota Anda'}
          </span>
        </p>
        <Button
          className="mt-4 bg-white text-blue-600 hover:bg-blue-50 gap-2"
          onClick={() => navigate('customer-search')}
        >
          <Search className="h-4 w-4" />
          Cari makanan atau restoran...
        </Button>
      </div>

      {/* Promo Cards */}
      {!loading && promos.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Gift className="h-5 w-5 text-blue-600" />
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
        <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
          <Utensils className="h-5 w-5 text-blue-600" />
          Kategori Populer
        </h2>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.name}
              className="flex flex-col items-center gap-2 p-3 rounded-xl bg-white border hover:border-blue-300 hover:shadow-sm transition-all active:scale-95"
              onClick={() => handleCategoryClick(cat.name)}
            >
              <span className="text-3xl">{cat.emoji}</span>
              <span className="text-xs font-medium text-gray-700 text-center leading-tight">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Nearby Merchants */}
      <div>
        <h2 className="text-lg font-bold mb-3">Restoran Terdekat</h2>
        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} className="h-[120px] rounded-xl" />
            ))}
          </div>
        ) : merchants.length === 0 ? (
          <Card className="p-8 text-center">
            <p className="text-4xl mb-2">🏪</p>
            <p className="text-gray-500">Belum ada restoran di kota Anda</p>
            <Button variant="link" className="text-blue-600 mt-2" onClick={() => navigate('customer-profile')}>
              Pilih kota lain
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {merchants.map((merchant) => (
              <Card
                key={merchant.id}
                className="hover:shadow-md transition-shadow cursor-pointer overflow-hidden"
                onClick={() => handleMerchantClick(merchant)}
              >
                <CardContent className="p-4">
                  <div className="flex gap-4">
                    {/* Image placeholder */}
                    <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-blue-100 to-blue-50 flex items-center justify-center flex-shrink-0">
                      <span className="text-3xl">🍽️</span>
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

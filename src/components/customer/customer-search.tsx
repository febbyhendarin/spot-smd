'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { MerchantProfile } from '@/lib/types';
import { Search, ArrowLeft, Star, Clock, ChevronRight, SlidersHorizontal, MapPin } from 'lucide-react';

const SORT_OPTIONS = [
  { value: 'nearest', label: 'Terdekat' },
  { value: 'popular', label: 'Terpopuler' },
  { value: 'rating', label: 'Rating Tertinggi' },
];

export function CustomerSearch() {
  const { navigate, setSelectedMerchantId, customerZoneCityId, customerZoneCityName, setCustomerZone } = useAppStore();
  const [query, setQuery] = useState(() => sessionStorage.getItem('spot-search-query') || '');
  const [merchants, setMerchants] = useState<MerchantProfile[]>([]);
  const [loading, setLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [sortBy, setSortBy] = useState('nearest');
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [zoneCityId, setZoneCityId] = useState<string>('');
  const [zoneCityName, setZoneCityName] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize: get stored search + fetch user zone
  useEffect(() => {
    const stored = sessionStorage.getItem('spot-search-query');
    if (stored) {
      setQuery(stored);
      sessionStorage.removeItem('spot-search-query');
    }

    // Get zone from store or API
    const initZone = async () => {
      let zid = customerZoneCityId;
      let zname = customerZoneCityName;

      if (!zid) {
        try {
          const data = await api.get<{ profile: any }>('/auth/me');
          if (data.profile?.zoneCityId) {
            zid = data.profile.zoneCityId;
            zname = data.profile.zoneCity?.name;
            setCustomerZone(zid, zname);
          }
        } catch {}
      }

      if (zid) {
        setZoneCityId(zid);
        setZoneCityName(zname || '');
      }
      inputRef.current?.focus();
    };

    initZone();
  }, []);

  const searchMerchants = useCallback(async (searchQuery: string) => {
    if (!searchQuery.trim()) {
      setMerchants([]);
      setHasSearched(false);
      return;
    }
    setLoading(true);
    setHasSearched(true);
    try {
      // Always filter by customer's active city
      const zid = zoneCityId || customerZoneCityId || '';
      let url = `/merchants?search=${encodeURIComponent(searchQuery)}`;
      if (zid) url += `&zoneCityId=${zid}`;
      url += '&limit=50';

      const data = await api.get<{ merchants: MerchantProfile[] }>(url);
      let results = data.merchants || [];

      // Sort
      if (sortBy === 'rating') {
        results = [...results].sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (sortBy === 'popular') {
        results = [...results].sort((a, b) => (b.totalOrders || 0) - (a.totalOrders || 0));
      }

      setMerchants(results);
    } catch {
      setMerchants([]);
    } finally {
      setLoading(false);
    }
  }, [zoneCityId, customerZoneCityId, sortBy]);

  // Debounced search
  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      searchMerchants(query);
    }, 300);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [query, searchMerchants]);

  // Re-search when sort changes
  useEffect(() => {
    if (hasSearched && query) {
      searchMerchants(query);
    }
  }, [sortBy]);

  const handleMerchantClick = (merchant: MerchantProfile) => {
    setSelectedMerchantId(merchant.id);
    navigate('customer-merchant-detail');
  };

  const handleCategoryFilter = (category: string) => {
    if (activeCategory === category) {
      setActiveCategory(null);
      setQuery('');
    } else {
      setActiveCategory(category);
      setQuery(category);
    }
  };

  const displayCity = zoneCityName || customerZoneCityName;

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
      {/* Search Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
          <Input
            ref={inputRef}
            placeholder="Cari makanan atau restoran..."
            className="pl-9"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Zone indicator */}
      {displayCity && (
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="bg-orange-50 border-orange-200 text-orange-700 gap-1 py-0.5 text-xs">
            <MapPin className="h-3 w-3" />
            {displayCity}
          </Badge>
        </div>
      )}

      {/* Filters */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4">
        {['Sembreak', 'Nasi Goreng', 'Bakso', 'Ayam', 'Mie', 'Minuman'].map(cat => (
          <Button
            key={cat}
            variant={activeCategory === cat ? 'default' : 'outline'}
            size="sm"
            className="flex-shrink-0"
            onClick={() => handleCategoryFilter(cat)}
          >
            {cat}
          </Button>
        ))}
        <div className="flex-shrink-0 ml-auto">
          <div className="relative">
            <SlidersHorizontal className="absolute left-2 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-500 pointer-events-none" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="text-sm border rounded-md pl-8 pr-3 py-1.5 bg-white appearance-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-orange-500"
            >
              {SORT_OPTIONS.map(opt => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Results */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => (
            <Skeleton key={i} className="h-[120px] rounded-xl" />
          ))}
        </div>
      ) : hasSearched && merchants.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🔍</div>
          <h3 className="text-lg font-semibold text-gray-700">Tidak ada hasil</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Coba cari dengan kata kunci lain
            {displayCity && ` di ${displayCity}`}
          </p>
        </div>
      ) : !hasSearched ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">🍽️</div>
          <h3 className="text-lg font-semibold text-gray-700">Temukan Makanan Favorit</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Ketik nama makanan atau restoran untuk mulai mencari
            {displayCity && ` di ${displayCity}`}
          </p>
        </div>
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
                  <div className="w-20 h-20 rounded-lg bg-gradient-to-br from-orange-100 to-orange-50 flex items-center justify-center flex-shrink-0 overflow-hidden">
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
  );
}

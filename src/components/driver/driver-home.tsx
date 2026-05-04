'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import type { DriverProfile, Wallet, Order } from '@/lib/types';
import {
  Package,
  DollarSign,
  Star,
  ShoppingBag,
  MapPin,
  ChevronRight,
  Clock,
  Navigation,
} from 'lucide-react';

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);

const formatTime = (seconds: number) => {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} menit`;
  const hrs = Math.floor(mins / 60);
  const rem = mins % 60;
  return `${hrs} jam ${rem} menit`;
};

const formatDistance = (meters: number) => {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
};

interface MeResponse {
  user: { id: string; name: string; email: string; phone?: string; avatar?: string; role: string };
  profile: DriverProfile | null;
  wallet: Wallet | null;
}

interface OrdersResponse {
  orders: Order[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

export function DriverHome() {
  const { navigate } = useAppStore();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [showConfirmOnline, setShowConfirmOnline] = useState(false);
  const [pendingOnline, setPendingOnline] = useState(false);

  const [todayOrders, setTodayOrders] = useState<Order[]>([]);
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);

  const fetchProfile = useCallback(async () => {
    try {
      const data = await api.get<MeResponse>('/auth/me');
      setProfile(data.profile);
      setWallet(data.wallet);
    } catch {
      toast.error('Gagal memuat profil driver');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      const [todayRes, availableRes] = await Promise.all([
        api.get<OrdersResponse>('/orders?limit=50'),
        api.get<{ orders: Order[] }>('/driver/orders'),
      ]);

      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const today = todayRes.orders.filter(
        (o) => new Date(o.createdAt) >= todayStart && o.status !== 'CANCELLED'
      );
      setTodayOrders(today);
      setAvailableOrders(availableRes.orders);
    } catch {
      // silently ignore - orders are secondary info
    }
  }, []);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    if (profile?.isOnline) {
      fetchOrders();
      const interval = setInterval(fetchOrders, 5000);
      return () => clearInterval(interval);
    }
  }, [profile?.isOnline, fetchOrders]);

  const handleToggle = (checked: boolean) => {
    if (checked) {
      setPendingOnline(true);
      setShowConfirmOnline(true);
    } else {
      toggleOnline(false);
    }
  };

  const toggleOnline = async (isOnline: boolean) => {
    setToggling(true);
    try {
      await api.put('/auth/me', { isOnline });
      setProfile((prev) => (prev ? { ...prev, isOnline } : prev));
      toast.success(isOnline ? 'Anda sekarang Online' : 'Anda sekarang Offline');
      if (isOnline) {
        fetchOrders();
      }
    } catch {
      toast.error('Gagal mengubah status');
    } finally {
      setToggling(false);
      setShowConfirmOnline(false);
      setPendingOnline(false);
    }
  };

  const todayDelivered = todayOrders.filter((o) => o.status === 'DELIVERED').length;
  const todayEarnings = todayOrders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((sum, o) => sum + o.deliveryFee, 0);

  const isOnline = profile?.isOnline ?? false;

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-32 w-full rounded-xl" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-5xl mx-auto">
      {/* Online/Offline Toggle */}
      <Card className={`border-2 transition-colors ${isOnline ? 'border-green-200 bg-gradient-to-r from-green-50 to-white' : 'border-red-200 bg-gradient-to-r from-red-50 to-white'}`}>
        <CardContent className="p-4 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 sm:gap-4 min-w-0">
              <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-full flex items-center justify-center shrink-0 ${isOnline ? 'bg-green-100' : 'bg-red-100'}`}>
                <div className={`w-5 h-5 sm:w-6 sm:h-6 rounded-full ${isOnline ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
              </div>
              <div className="min-w-0">
                <h2 className="text-base sm:text-lg font-bold text-gray-900">
                  {isOnline ? 'Anda sedang Online' : 'Anda sedang Offline'}
                </h2>
                <p className="text-xs sm:text-sm text-gray-500">
                  {isOnline ? 'Pesanan baru akan muncul di sini' : 'Aktifkan untuk menerima pesanan'}
                </p>
              </div>
            </div>
            <Switch
              checked={isOnline}
              onCheckedChange={handleToggle}
              disabled={toggling}
              className="scale-[1.4] sm:scale-125 shrink-0"
            />
          </div>
        </CardContent>
      </Card>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <Card className="hover:shadow-md transition-shadow cursor-pointer active:scale-[0.98]" onClick={() => navigate('driver-delivery')}>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                <Package className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Pengiriman Hari Ini</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{todayDelivered}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow cursor-pointer active:scale-[0.98]" onClick={() => navigate('driver-earnings')}>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-green-100 flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Pendapatan Hari Ini</p>
                <p className="text-lg sm:text-2xl font-bold text-gray-900 truncate">{formatCurrency(todayEarnings)}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-yellow-100 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Rating</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">
                  {profile?.rating ? profile.rating.toFixed(1) : '-'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-purple-100 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Total Pesanan</p>
                <p className="text-xl sm:text-2xl font-bold text-gray-900">{profile?.totalOrders ?? 0}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Online Status Content */}
      {isOnline ? (
        <Card>
          <CardHeader className="pb-3 px-4 sm:px-6">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base sm:text-lg">Pesanan Tersedia</CardTitle>
              <Badge variant="secondary" className="bg-orange-100 text-orange-700 text-xs">
                {availableOrders.length} pesanan
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="px-4 sm:px-6">
            {availableOrders.length === 0 ? (
              <div className="text-center py-8 sm:py-12">
                <div className="w-14 h-14 sm:w-16 sm:h-16 mx-auto bg-orange-50 rounded-full flex items-center justify-center mb-3 sm:mb-4">
                  <MapPin className="w-7 h-7 sm:w-8 sm:h-8 text-orange-400" />
                </div>
                <p className="text-gray-500 font-medium text-sm sm:text-base">Belum ada pesanan baru</p>
                <p className="text-xs sm:text-sm text-gray-400 mt-1">Pesanan baru akan muncul di sini secara otomatis</p>
              </div>
            ) : (
              <div className="space-y-2 sm:space-y-3 max-h-96 overflow-y-auto -mx-1">
                {availableOrders.slice(0, 5).map((order) => (
                  <div
                    key={order.id}
                    className="flex items-center justify-between p-3 sm:p-4 bg-gray-50 rounded-xl hover:bg-orange-50 active:bg-orange-100 transition-colors cursor-pointer"
                    onClick={() => navigate('driver-orders')}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 sm:gap-2 mb-0.5 sm:mb-1">
                        <span className="font-semibold text-sm text-gray-900 truncate">
                          {order.merchant?.name || 'Merchant'}
                        </span>
                        <Badge variant="outline" className="text-[10px] sm:text-xs shrink-0">
                          {order.orderNumber}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-3 sm:gap-4 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {order.estimatedTime ? formatTime(order.estimatedTime) : '-'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Navigation className="w-3 h-3" />
                          {order.estimatedDistance ? formatDistance(order.estimatedDistance) : '-'}
                        </span>
                        <span className="font-medium text-green-600">
                          +{formatCurrency(order.deliveryFee)}
                        </span>
                      </div>
                      <p className="text-xs text-gray-400 mt-0.5 sm:mt-1 truncate">
                        {order.destinationAddress}
                      </p>
                    </div>
                    <ChevronRight className="w-5 h-5 text-gray-400 shrink-0" />
                  </div>
                ))}
                {availableOrders.length > 5 && (
                  <button
                    className="w-full text-center text-sm text-orange-600 font-medium py-2 hover:text-orange-700 active:text-orange-800"
                    onClick={() => navigate('driver-orders')}
                  >
                    Lihat semua {availableOrders.length} pesanan
                  </button>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-8 sm:p-12 text-center">
            <div className="w-16 h-16 sm:w-20 sm:h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-3 sm:mb-4">
              <Package className="w-8 h-8 sm:w-10 sm:h-10 text-gray-300" />
            </div>
            <p className="text-gray-500 font-medium text-base sm:text-lg">Anda sedang Offline</p>
            <p className="text-xs sm:text-sm text-gray-400 mt-2">
              Aktifkan toggle di atas untuk mulai menerima pesanan baru
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quick Info */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 sm:gap-4">
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Saldo Wallet</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900 truncate">
                  {formatCurrency(wallet?.balance ?? 0)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3 sm:p-4">
            <div className="flex items-center gap-2 sm:gap-3">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-lg bg-orange-100 flex items-center justify-center shrink-0">
                <Navigation className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] sm:text-xs text-gray-500 font-medium">Kendaraan</p>
                <p className="text-lg sm:text-xl font-bold text-gray-900">{profile?.vehicleType || '-'}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Dialog */}
      <AlertDialog open={showConfirmOnline} onOpenChange={setShowConfirmOnline}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mulai Menerima Pesanan?</AlertDialogTitle>
            <AlertDialogDescription>
              Dengan mengaktifkan mode Online, Anda akan menerima notifikasi pesanan baru
              dari pelanggan di area Anda. Pastikan Anda siap untuk mengambil dan mengantar pesanan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={toggling}>Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => toggleOnline(true)}
              disabled={toggling}
              className="bg-green-600 hover:bg-green-700"
            >
              {toggling ? 'Mengaktifkan...' : 'Ya, Saya Siap'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

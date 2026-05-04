'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { Order, DriverProfile } from '@/lib/types';
import {
  MapPin,
  Navigation,
  Clock,
  Package,
  CheckCircle,
  XCircle,
  ShoppingBag,
  Store,
  User,
  Wifi,
  WifiOff,
  RefreshCw,
  AlertTriangle,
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
  profile: DriverProfile | null;
}

interface DriverOrdersResponse {
  orders: Order[];
}

const statusLabels: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Menunggu', color: 'bg-yellow-100 text-yellow-800' },
  ACCEPTED_MERCHANT: { label: 'Diterima Merchant', color: 'bg-blue-100 text-blue-800' },
  PREPARING: { label: 'Disiapkan', color: 'bg-orange-100 text-orange-800' },
  READY: { label: 'Siap Diambil', color: 'bg-green-100 text-green-800' },
  PICKED_UP: { label: 'Dalam Pengiriman', color: 'bg-indigo-100 text-indigo-800' },
  DELIVERED: { label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Dibatalkan', color: 'bg-red-100 text-red-800' },
};

export function DriverOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [hasActiveOrder, setHasActiveOrder] = useState(false);

  const fetchProfile = useCallback(async () => {
    try {
      const data = await api.get<MeResponse>('/auth/me');
      setIsOnline(data.profile?.isOnline ?? false);
    } catch {
      // ignore
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    if (!isOnline) {
      setLoading(false);
      return;
    }
    try {
      const [ordersRes, activeRes] = await Promise.all([
        api.get<DriverOrdersResponse>('/driver/orders'),
        api.get<{ orders: Order[] }>('/orders?limit=100'),
      ]);
      setOrders(ordersRes.orders);
      // Check if driver already has an active assigned order
      const myActiveOrders = (activeRes.orders || []).filter(
        (o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
      );
      setHasActiveOrder(myActiveOrders.length > 0);
    } catch {
      // ignore - will retry on interval
    } finally {
      setLoading(false);
    }
  }, [isOnline]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (!isOnline) return;
    const interval = setInterval(fetchOrders, 3000);
    return () => clearInterval(interval);
  }, [isOnline, fetchOrders]);

  const handleAccept = async (orderId: string) => {
    setAccepting(orderId);
    try {
      await api.post('/driver/orders', { orderId });
      toast.success('Pesanan berhasil diterima!');
      fetchOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menerima pesanan';
      toast.error(msg);
    } finally {
      setAccepting(null);
    }
  };

  const handleReject = async (orderId: string) => {
    setRejecting(orderId);
    try {
      await api.put('/driver/orders', { orderId });
      toast.info('Pesanan ditolak');
      fetchOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menolak pesanan';
      toast.error(msg);
    } finally {
      setRejecting(null);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  // Offline state
  if (!isOnline) {
    return (
      <div className="max-w-3xl mx-auto">
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-red-50 rounded-full flex items-center justify-center mb-4">
              <WifiOff className="w-10 h-10 text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Anda sedang Offline</h3>
            <p className="text-gray-500">Anda harus Online untuk melihat pesanan baru</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-blue-600" />
          <h1 className="text-xl font-bold text-gray-900">Pesanan Masuk</h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-sm text-green-600">
            <Wifi className="w-4 h-4" />
            <span className="font-medium">Online</span>
          </div>
          <Badge variant="secondary" className="bg-blue-100 text-blue-700">
            {orders.length} pesanan
          </Badge>
        </div>
      </div>

      {/* Auto-refresh indicator */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <RefreshCw className="w-3 h-3 animate-spin" />
        <span>Auto-refresh setiap 3 detik</span>
      </div>

      {/* Active Order Warning */}
      {hasActiveOrder && (
        <div className="flex items-center gap-3 bg-amber-50 border border-amber-200 rounded-xl p-4">
          <div className="h-10 w-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-amber-800">
              Sedang Mengantar Pesanan
            </p>
            <p className="text-xs text-amber-600 mt-0.5">
              Anda hanya bisa menerima 1 pesanan pada satu waktu. Selesaikan pesanan saat ini terlebih dahulu.
            </p>
          </div>
        </div>
      )}

      {/* Orders List */}
      {orders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-blue-50 rounded-full flex items-center justify-center mb-4">
              <Package className="w-10 h-10 text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Tidak ada pesanan baru saat ini</h3>
            <p className="text-gray-500 text-sm">
              Pesanan baru dari pelanggan akan muncul di sini secara otomatis
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const statusInfo = statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' };
            const itemCount = order.items?.length ?? 0;
            const estimatedEarning = Math.round(order.deliveryFee * 0.8); // driver gets 80% of delivery fee

            return (
              <Card key={order.id} className="overflow-hidden border hover:shadow-md transition-shadow">
                {/* Order Header */}
                <div className="bg-gradient-to-r from-blue-50 to-white px-4 py-3 border-b">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-blue-700 text-sm">{order.orderNumber}</span>
                      <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
                    </div>
                    <span className="text-sm font-bold text-green-600">
                      ~{formatCurrency(estimatedEarning)}
                    </span>
                  </div>
                </div>

                <CardContent className="p-4 space-y-3">
                  {/* Pickup */}
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <Store className="w-4 h-4 text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Penjemputan</p>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {order.merchant?.name || 'Merchant'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{order.pickupAddress}</p>
                    </div>
                  </div>

                  {/* Connector line */}
                  <div className="flex gap-3">
                    <div className="w-4 flex flex-col items-center">
                      <div className="w-0.5 h-4 bg-gray-200" />
                    </div>
                  </div>

                  {/* Destination */}
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <MapPin className="w-4 h-4 text-red-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Tujuan</p>
                      <p className="text-xs text-gray-500 mb-0.5">Pelanggan</p>
                      <p className="text-sm font-medium text-gray-900 truncate">{order.destinationAddress}</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Order Items Summary */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                      Item Pesanan
                    </p>
                    <div className="max-h-24 overflow-y-auto space-y-1">
                      {order.items?.slice(0, 5).map((item) => (
                        <div key={item.id} className="flex justify-between text-xs text-gray-600">
                          <span className="truncate">
                            {item.quantity}x {item.menuItem?.name || 'Item'}
                          </span>
                          <span className="shrink-0 ml-2">{formatCurrency(item.price * item.quantity)}</span>
                        </div>
                      ))}
                      {itemCount > 5 && (
                        <p className="text-xs text-blue-600">+{itemCount - 5} item lainnya</p>
                      )}
                    </div>
                  </div>

                  {/* Route Info */}
                  <div className="flex items-center gap-4 text-xs text-gray-500 bg-gray-50 rounded-lg p-3">
                    <span className="flex items-center gap-1">
                      <Navigation className="w-3.5 h-3.5" />
                      {order.estimatedDistance ? formatDistance(order.estimatedDistance) : '-'}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {order.estimatedTime ? formatTime(order.estimatedTime) : '-'}
                    </span>
                    <span className="flex items-center gap-1">
                      <User className="w-3.5 h-3.5" />
                      {order.customer?.user?.name || 'Pelanggan'}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-3 pt-1">
                    <Button
                      variant="destructive"
                      className="flex-1"
                      onClick={() => handleReject(order.id)}
                      disabled={rejecting === order.id || accepting === order.id}
                    >
                      {rejecting === order.id ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4 mr-2" />
                      )}
                      Tolak
                    </Button>
                    <Button
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => handleAccept(order.id)}
                      disabled={accepting === order.id || rejecting === order.id || hasActiveOrder}
                    >
                      {accepting === order.id ? (
                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-2" />
                      )}
                      {hasActiveOrder ? 'Pesanan Aktif' : order.status === 'READY' ? 'Ambil Pesanan' : 'Terima'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

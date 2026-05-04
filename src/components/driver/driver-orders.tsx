'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { getWhatsAppUrl } from '@/lib/utils';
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
  ACCEPTED_MERCHANT: { label: 'Diterima Merchant', color: 'bg-orange-100 text-orange-800' },
  PREPARING: { label: 'Disiapkan', color: 'bg-orange-100 text-orange-800' },
  READY: { label: 'Siap Diambil', color: 'bg-green-100 text-green-800' },
  PICKED_UP: { label: 'Dalam Pengiriman', color: 'bg-indigo-100 text-indigo-800' },
  DELIVERED: { label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Dibatalkan', color: 'bg-red-100 text-red-800' },
};

const courierStatusLabels: Record<string, { label: string; color: string }> = {
  PENDING: { label: 'Menunggu', color: 'bg-yellow-100 text-yellow-800' },
  ACCEPTED_MERCHANT: { label: 'Diterima Driver', color: 'bg-orange-100 text-orange-800' },
  PICKED_UP: { label: 'Diambil', color: 'bg-indigo-100 text-indigo-800' },
  DELIVERED: { label: 'Selesai', color: 'bg-emerald-100 text-emerald-800' },
  CANCELLED: { label: 'Batal', color: 'bg-red-100 text-red-800' },
};

export function DriverOrders() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [hasActiveOrder, setHasActiveOrder] = useState(false);
  const [driverCommissionFlat, setDriverCommissionFlat] = useState(2000);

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
      const [ordersRes, activeRes, settingsRes] = await Promise.all([
        api.get<DriverOrdersResponse>('/driver/orders'),
        api.get<{ orders: Order[] }>('/orders?limit=100'),
        api.get<Record<string, string>>('/settings').catch(() => ({})),
      ]);
      if (settingsRes.driver_commission) {
        setDriverCommissionFlat(parseFloat(settingsRes.driver_commission));
      }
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
    <div className="space-y-3 sm:space-y-4 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-orange-600" />
          <h1 className="text-lg sm:text-xl font-bold text-gray-900">Pesanan Masuk</h1>
        </div>
        <div className="flex items-center gap-1.5 sm:gap-2">
          <div className="flex items-center gap-1.5 text-xs sm:text-sm text-green-600">
            <Wifi className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            <span className="font-medium hidden sm:inline">Online</span>
          </div>
          <Badge variant="secondary" className="bg-orange-100 text-orange-700 text-xs">
            {orders.length}
          </Badge>
        </div>
      </div>

      {/* Auto-refresh indicator */}
      <div className="flex items-center gap-2 text-xs text-gray-400">
        <RefreshCw className="w-3 h-3 animate-spin" />
        <span>Auto-refresh setiap 3 detik</span>
      </div>

      {/* Active Order Warning - hide new orders */}
      {hasActiveOrder ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-amber-50 rounded-full flex items-center justify-center mb-4">
              <AlertTriangle className="w-10 h-10 text-amber-500" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Pesanan Baru Disembunyikan</h3>
            <p className="text-gray-500 text-sm">
              Anda sedang mengantar 1 pesanan. Selesaikan pesanan saat ini terlebih dahulu, baru pesanan baru akan muncul kembali.
            </p>
          </CardContent>
        </Card>
      ) : orders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-orange-50 rounded-full flex items-center justify-center mb-4">
              <Package className="w-10 h-10 text-orange-400" />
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
            const isCourierOrder = order.orderNumber.startsWith('SPOT-KR-');
            const statusInfo = isCourierOrder
              ? (courierStatusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' })
              : (statusLabels[order.status] || { label: order.status, color: 'bg-gray-100 text-gray-800' });
            const itemCount = order.items?.length ?? 0;
            const estimatedEarning = Math.max(0, Math.round(order.deliveryFee - driverCommissionFlat)); // driver gets deliveryFee minus flat commission

            return (
              <Card key={order.id} className="overflow-hidden border hover:shadow-md transition-shadow active:shadow-sm">
                {/* Order Header */}
                <div className="bg-gradient-to-r from-orange-50 to-white px-3 sm:px-4 py-2.5 sm:py-3 border-b">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
                      <span className="font-bold text-orange-700 text-xs sm:text-sm">{order.orderNumber}</span>
                      <Badge className={`${statusInfo.color} text-[10px] sm:text-xs`}>{statusInfo.label}</Badge>
                    </div>
                    <span className="text-xs sm:text-sm font-bold text-green-600 shrink-0">
                      ~{formatCurrency(estimatedEarning)}
                    </span>
                  </div>
                </div>

                <CardContent className="p-3 sm:p-4 space-y-2.5 sm:space-y-3">
                  {/* Courier badge */}
                  {order.orderNumber.startsWith('SPOT-KR-') && (
                    <Badge className="bg-amber-100 text-amber-800 text-xs w-fit">
                      📦 Pesanan Kurir
                    </Badge>
                  )}

                  {/* Pickup */}
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      {order.orderNumber.startsWith('SPOT-KR-') ? (
                        <MapPin className="w-4 h-4 text-orange-500" />
                      ) : (
                        <Store className="w-4 h-4 text-orange-500" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Penjemputan</p>
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {order.orderNumber.startsWith('SPOT-KR-')
                          ? (order.pickupAddress || 'Lokasi Pengambilan')
                          : (order.merchant?.name || 'Merchant')}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{order.pickupAddress}</p>
                      {!order.orderNumber.startsWith('SPOT-KR-') && order.merchant?.user?.phone && (
                        <a
                          href={getWhatsAppUrl(order.merchant.user.phone, `Halo, saya driver untuk pesanan #${order.orderNumber}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-green-600 hover:text-green-800 mt-1 font-medium"
                        >
                          <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          WA Merchant
                        </a>
                      )}
                      {order.orderNumber.startsWith('SPOT-KR-') && order.customer?.user?.phone && (
                        <a
                          href={getWhatsAppUrl(order.customer.user.phone, `Halo, saya driver untuk pesanan kurir #${order.orderNumber}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs text-green-600 hover:text-green-800 mt-1 font-medium"
                        >
                          <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                          WA Pengirim
                        </a>
                      )}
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

                  {/* Order Items Summary / Courier Notes */}
                  {order.orderNumber.startsWith('SPOT-KR-') ? (
                    <div>
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">
                        Detail Barang
                      </p>
                      <p className="text-sm text-gray-600">
                        {order.notes?.replace('[KURIR] ', '') || 'Tidak ada detail'}
                      </p>
                    </div>
                  ) : (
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
                          <p className="text-xs text-orange-600">+{itemCount - 5} item lainnya</p>
                        )}
                        {itemCount === 0 && (
                          <p className="text-xs text-gray-400">Tidak ada item</p>
                        )}
                      </div>
                    </div>
                  )}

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
                      {order.customer?.user?.phone && (
                        <a
                          href={getWhatsAppUrl(order.customer.user.phone, `Halo, saya driver untuk pesanan #${order.orderNumber}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="text-green-600 hover:text-green-800"
                        >
                          <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                        </a>
                      )}
                    </span>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 sm:gap-3 pt-1">
                    <Button
                      variant="destructive"
                      className="flex-1 min-h-[44px] sm:min-h-0 text-sm sm:text-base"
                      onClick={() => handleReject(order.id)}
                      disabled={rejecting === order.id || accepting === order.id}
                    >
                      {rejecting === order.id ? (
                        <RefreshCw className="w-4 h-4 mr-1.5 sm:mr-2 animate-spin" />
                      ) : (
                        <XCircle className="w-4 h-4 mr-1.5 sm:mr-2" />
                      )}
                      Tolak
                    </Button>
                    <Button
                      className="flex-1 min-h-[44px] sm:min-h-0 bg-green-600 hover:bg-green-700 text-white text-sm sm:text-base"
                      onClick={() => handleAccept(order.id)}
                      disabled={accepting === order.id || rejecting === order.id || hasActiveOrder}
                    >
                      {accepting === order.id ? (
                        <RefreshCw className="w-4 h-4 mr-1.5 sm:mr-2 animate-spin" />
                      ) : (
                        <CheckCircle className="w-4 h-4 mr-1.5 sm:mr-2" />
                      )}
                      {isCourierOrder ? 'Terima Pesanan Kurir' : order.status === 'READY' ? 'Ambil Pesanan' : 'Terima'}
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

'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import type { Order } from '@/lib/types';
import {
  MapPin,
  Store,
  Package,
  CheckCircle2,
  Truck,
  Phone,
  MessageCircle,
  Clock,
  Navigation,
  ShoppingBag,
  User,
  CircleDot,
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

const formatDateTime = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('id-ID', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
};

interface OrdersResponse {
  orders: Order[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

// Status timeline steps for driver view
const statusSteps = [
  { key: 'READY', label: 'Siap Diambil', icon: Package },
  { key: 'PICKED_UP', label: 'Dalam Pengiriman', icon: Truck },
  { key: 'DELIVERED', label: 'Selesai Diantar', icon: CheckCircle2 },
];

const allStatuses = ['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED'] as const;
const statusOrderMap: Record<string, number> = {};
allStatuses.forEach((s, i) => { statusOrderMap[s] = i; });

export function DriverDelivery() {
  const { navigate, setSelectedOrderId } = useAppStore();
  const [activeOrders, setActiveOrders] = useState<Order[]>([]);
  const [completedOrders, setCompletedOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const [activeRes, completedRes] = await Promise.all([
        api.get<OrdersResponse>('/orders?status=READY&limit=20'),
        api.get<OrdersResponse>('/orders?status=PICKED_UP&limit=20'),
      ]);

      setActiveOrders([...activeRes.orders, ...completedRes.orders]);

      // Also fetch recently delivered for context
      const deliveredRes = await api.get<OrdersResponse>('/orders?status=DELIVERED&limit=5');
      setCompletedOrders(deliveredRes.orders);
    } catch {
      toast.error('Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    const interval = setInterval(fetchOrders, 5000);
    return () => clearInterval(interval);
  }, [fetchOrders]);

  const handleStatusUpdate = async (orderId: string, status: string) => {
    setActionLoading(orderId);
    try {
      await api.post(`/orders/${orderId}/status`, { status });
      toast.success(
        status === 'PICKED_UP'
          ? 'Pesanan berhasil diambil!'
          : 'Pesanan berhasil diselesaikan!'
      );
      fetchOrders();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah status';
      toast.error(msg);
    } finally {
      setActionLoading(null);
    }
  };

  const openChat = (orderId: string) => {
    setSelectedOrderId(orderId);
    navigate('driver-chat');
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl mx-auto">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-80 w-full rounded-xl" />
      </div>
    );
  }

  const hasActive = activeOrders.length > 0;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Truck className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold text-gray-900">Pengiriman Aktif</h1>
        {hasActive && (
          <Badge className="bg-green-100 text-green-700 ml-2">
            {activeOrders.length} aktif
          </Badge>
        )}
      </div>

      {/* Active Deliveries */}
      {!hasActive ? (
        <Card>
          <CardContent className="py-16 text-center">
            <div className="w-20 h-20 mx-auto bg-blue-50 rounded-full flex items-center justify-center mb-4">
              <Truck className="w-10 h-10 text-blue-400" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Tidak ada pengiriman aktif</h3>
            <p className="text-gray-500 text-sm">
              Pesanan yang sedang Anda antar akan muncul di sini
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {activeOrders.map((order) => {
            const currentStepIdx = statusOrderMap[order.status] ?? 0;
            const readyStepIdx = statusOrderMap['READY'] ?? 3;
            const pickedUpStepIdx = statusOrderMap['PICKED_UP'] ?? 4;
            const deliveredStepIdx = statusOrderMap['DELIVERED'] ?? 5;

            return (
              <Card key={order.id} className="overflow-hidden border-2 border-blue-100">
                {/* Order Header */}
                <div className="bg-gradient-to-r from-blue-600 to-blue-500 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Package className="w-4 h-4 text-white" />
                      <span className="font-bold text-white text-sm">{order.orderNumber}</span>
                    </div>
                    <Badge className="bg-white/20 text-white border-0">
                      {order.status === 'READY' ? 'Siap Diambil' : 'Dalam Pengiriman'}
                    </Badge>
                  </div>
                  <p className="text-blue-100 text-xs mt-1">
                    {formatDateTime(order.createdAt)}
                  </p>
                </div>

                <CardContent className="p-4 space-y-4">
                  {/* Status Timeline */}
                  <div className="flex items-center gap-0">
                    {statusSteps.map((step, idx) => {
                      const stepIdx = statusOrderMap[step.key] ?? 0;
                      const isCompleted = currentStepIdx >= stepIdx;
                      const isCurrent = currentStepIdx === stepIdx;
                      const Icon = step.icon;

                      return (
                        <div key={step.key} className="flex items-center flex-1">
                          <div className="flex flex-col items-center">
                            <div
                              className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                                isCompleted
                                  ? 'bg-blue-600 text-white'
                                  : 'bg-gray-100 text-gray-400'
                              } ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}
                            >
                              <Icon className="w-5 h-5" />
                            </div>
                            <span className={`text-xs mt-1 text-center font-medium ${isCompleted ? 'text-blue-600' : 'text-gray-400'}`}>
                              {step.label}
                            </span>
                          </div>
                          {idx < statusSteps.length - 1 && (
                            <div
                              className={`flex-1 h-1 mx-1 rounded-full mt-[-16px] ${
                                currentStepIdx > stepIdx ? 'bg-blue-600' : 'bg-gray-200'
                              }`}
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <Separator />

                  {/* Pickup */}
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${order.status === 'READY' ? 'bg-green-100 animate-pulse' : 'bg-blue-50'}`}>
                        <Store className={`w-4 h-4 ${order.status === 'READY' ? 'text-green-600' : 'text-blue-500'}`} />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Penjemputan</p>
                      <p className="text-sm font-medium text-gray-900">
                        {order.merchant?.name || 'Merchant'}
                      </p>
                      <p className="text-xs text-gray-500 truncate">{order.pickupAddress}</p>
                    </div>
                    {order.status === 'READY' && (
                      <Button
                        size="sm"
                        className="bg-green-600 hover:bg-green-700 text-white shrink-0"
                        onClick={() => handleStatusUpdate(order.id, 'PICKED_UP')}
                        disabled={actionLoading === order.id}
                      >
                        {actionLoading === order.id ? (
                          <CircleDot className="w-4 h-4 animate-spin" />
                        ) : (
                          <Package className="w-4 h-4 mr-1" />
                        )}
                        Ambil Pesanan
                      </Button>
                    )}
                  </div>

                  {/* Route connector */}
                  <div className="flex gap-3">
                    <div className="w-8 flex flex-col items-center">
                      <div className="w-0.5 h-6 bg-dashed border-l-2 border-dashed border-gray-200" />
                      <Navigation className="w-3.5 h-3.5 text-gray-300 my-1" />
                      <div className="w-0.5 h-6 border-l-2 border-dashed border-gray-200" />
                    </div>
                    <div className="flex-1 flex items-center">
                      <div className="flex gap-3 text-xs text-gray-500 bg-gray-50 rounded-lg px-3 py-2 w-full">
                        <span className="flex items-center gap-1">
                          <Navigation className="w-3 h-3" />
                          {order.estimatedDistance ? formatDistance(order.estimatedDistance) : '-'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {order.estimatedTime ? formatTime(order.estimatedTime) : '-'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Destination */}
                  <div className="flex gap-3">
                    <div className="mt-0.5">
                      <div className="w-8 h-8 rounded-full bg-red-50 flex items-center justify-center">
                        <MapPin className="w-4 h-4 text-red-500" />
                      </div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide">Tujuan</p>
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <User className="w-3 h-3 text-gray-400" />
                        <p className="text-xs text-gray-600 font-medium">
                          {order.customer?.user?.name || 'Pelanggan'}
                        </p>
                        {order.customer?.user?.phone && (
                          <a
                            href={`tel:${order.customer.user.phone}`}
                            className="text-blue-500 hover:text-blue-600"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Phone className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <p className="text-sm font-medium text-gray-900 truncate">{order.destinationAddress}</p>
                    </div>
                  </div>

                  <Separator />

                  {/* Order Items */}
                  <div>
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-2">Item Pesanan</p>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {order.items?.map((item) => (
                        <div key={item.id} className="flex justify-between text-sm">
                          <span className="text-gray-700">
                            <span className="text-gray-400 mr-1">{item.quantity}x</span>
                            {item.menuItem?.name || 'Item'}
                          </span>
                          <span className="text-gray-600 font-medium">{formatCurrency(item.price * item.quantity)}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <Separator />

                  {/* Total */}
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-500">Total Pesanan</span>
                    <span className="text-lg font-bold text-gray-900">{formatCurrency(order.total)}</span>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex gap-3">
                    {order.status === 'PICKED_UP' && (
                      <Button
                        className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                        size="lg"
                        onClick={() => handleStatusUpdate(order.id, 'DELIVERED')}
                        disabled={actionLoading === order.id}
                      >
                        {actionLoading === order.id ? (
                          <CircleDot className="w-4 h-4 mr-2 animate-spin" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                        )}
                        Selesai Diantar
                      </Button>
                    )}
                    <Button
                      variant="outline"
                      className="flex-1"
                      size="lg"
                      onClick={() => openChat(order.id)}
                    >
                      <MessageCircle className="w-4 h-4 mr-2" />
                      Chat
                    </Button>
                    {order.customer?.user?.phone && (
                      <a href={`tel:${order.customer.user.phone}`}>
                        <Button variant="outline" size="lg" className="w-full md:w-auto">
                          <Phone className="w-4 h-4 mr-2" />
                          Telepon
                        </Button>
                      </a>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Recently Completed */}
      {completedOrders.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-gray-900 mb-3 flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-green-500" />
            Terakhir Selesai
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {completedOrders.map((order) => (
              <Card key={order.id} className="hover:shadow-sm transition-shadow">
                <CardContent className="p-3 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center shrink-0">
                      <CheckCircle2 className="w-4 h-4 text-green-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">{order.orderNumber}</p>
                      <p className="text-xs text-gray-500 truncate">{order.merchant?.name}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-bold text-green-600">+{formatCurrency(order.deliveryFee)}</p>
                    <p className="text-xs text-gray-400">{formatDateTime(order.createdAt)}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

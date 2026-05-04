'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import {
  ArrowLeft, MapPin, Clock, Phone, MessageSquare,
  Check, Circle, Truck, Package, ChefHat,
} from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

const STATUS_ICONS: Record<string, React.ReactNode> = {
  PENDING: <Circle className="h-4 w-4" />,
  ACCEPTED_MERCHANT: <Package className="h-4 w-4" />,
  PREPARING: <ChefHat className="h-4 w-4" />,
  READY: <Package className="h-4 w-4" />,
  PICKED_UP: <Truck className="h-4 w-4" />,
  DELIVERED: <Check className="h-4 w-4" />,
  CANCELLED: <Circle className="h-4 w-4" />,
};

export function CustomerOrderTracking() {
  const { selectedOrderId, navigate, setSelectedOrderId } = useAppStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!selectedOrderId) {
      navigate('customer-order-history');
      return;
    }
    async function fetchOrder() {
      setLoading(true);
      try {
        const data = await api.get<{ order: Order }>(`/orders/${selectedOrderId}`);
        setOrder(data.order);
      } catch {
        toast.error('Gagal memuat pesanan');
        navigate('customer-order-history');
      } finally {
        setLoading(false);
      }
    }
    fetchOrder();

    // Poll every 10 seconds
    const interval = setInterval(async () => {
      try {
        const data = await api.get<{ order: Order }>(`/orders/${selectedOrderId}`);
        setOrder(data.order);
      } catch { /* silent */ }
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedOrderId, navigate]);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-8 w-48" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  if (!order) return null;

  const currentStatusIdx = ORDER_STATUSES.findIndex(s => s.value === order.status);
  const isCancelled = order.status === 'CANCELLED';
  const canChat = order.status !== 'DELIVERED' && order.status !== 'CANCELLED';

  const getETA = () => {
    if (order.estimatedTime) {
      const mins = Math.round(order.estimatedTime / 60);
      return `${mins} menit`;
    }
    if (order.status === 'PICKED_UP') return '10-20 menit';
    if (order.status === 'PREPARING') return '20-30 menit';
    return 'Estimasi akan muncul setelah pesanan diterima';
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-order-history')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">Lacak Pesanan</h1>
          <p className="text-sm text-gray-500">#{order.orderNumber}</p>
        </div>
      </div>

      {/* Map Placeholder */}
      <div className="rounded-xl overflow-hidden mb-4 bg-blue-50 relative h-48">
        {(order.pickupLat && order.pickupLng) && (
          <iframe
            width="100%"
            height="100%"
            style={{ border: 0 }}
            loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${Math.min(order.pickupLng, order.destinationLng || order.pickupLng) - 0.01},${Math.min(order.pickupLat, order.destinationLat || order.pickupLat) - 0.01},${Math.max(order.pickupLng, order.destinationLng || order.pickupLng) + 0.01},${Math.max(order.pickupLat, order.destinationLat || order.pickupLat) + 0.01}&layer=mapnik&marker=${order.pickupLat},${order.pickupLng}${order.destinationLat ? `&marker=${order.destinationLat},${order.destinationLng}` : ''}`}
          />
        )}
        {!order.pickupLat && (
          <div className="flex items-center justify-center h-full text-gray-400">
            <MapPin className="h-8 w-8 mr-2" />
            Peta tidak tersedia
          </div>
        )}
        {canChat && (
          <Button
            className="absolute bottom-3 right-3 bg-blue-600 hover:bg-blue-700 rounded-full gap-1 shadow-lg"
            size="sm"
            onClick={() => {
              setSelectedOrderId(order.id);
              navigate('customer-chat');
            }}
          >
            <MessageSquare className="h-4 w-4" />
            Chat
          </Button>
        )}
      </div>

      {/* ETA */}
      <Card className="mb-4 bg-blue-50 border-blue-200">
        <CardContent className="p-4 flex items-center gap-3">
          <Clock className="h-8 w-8 text-blue-600" />
          <div>
            <p className="font-semibold text-blue-900">Estimasi Waktu Pengiriman</p>
            <p className="text-sm text-blue-700">{getETA()}</p>
          </div>
        </CardContent>
      </Card>

      {/* Status Timeline */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Status Pesanan</CardTitle>
        </CardHeader>
        <CardContent>
          {isCancelled ? (
            <div className="flex items-center gap-3 p-3 bg-red-50 rounded-lg">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center">
                <Circle className="h-5 w-5 text-red-600" />
              </div>
              <div>
                <p className="font-semibold text-red-700">Pesanan Dibatalkan</p>
                <p className="text-sm text-red-500">Pesanan ini telah dibatalkan</p>
              </div>
            </div>
          ) : (
            <div className="space-y-0">
              {ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').map((status, idx) => {
                const isCompleted = idx <= currentStatusIdx && currentStatusIdx >= 0;
                const isCurrent = idx === currentStatusIdx;
                return (
                  <div key={status.value} className="flex gap-3">
                    <div className="flex flex-col items-center">
                      <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${
                        isCompleted ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-400'
                      } ${isCurrent ? 'ring-4 ring-blue-100' : ''}`}>
                        {isCompleted ? <Check className="h-4 w-4" /> : STATUS_ICONS[status.value]}
                      </div>
                      {idx < ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').length - 1 && (
                        <div className={`w-0.5 h-8 ${isCompleted ? 'bg-blue-600' : 'bg-gray-200'}`} />
                      )}
                    </div>
                    <div className="pb-6">
                      <p className={`text-sm font-medium ${isCurrent ? 'text-blue-600' : isCompleted ? 'text-gray-700' : 'text-gray-400'}`}>
                        {status.label}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Addresses */}
      <Card className="mb-4">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-blue-600 mt-1.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Lokasi Pengambilan</p>
              <p className="text-sm text-gray-700 mt-0.5">{order.pickupAddress}</p>
            </div>
          </div>
          <div className="ml-1.5 border-l-2 border-dashed border-gray-300 h-6" />
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-green-600 mt-1.5 flex-shrink-0" />
            <div>
              <p className="text-xs text-gray-500 uppercase font-medium">Alamat Pengiriman</p>
              <p className="text-sm text-gray-700 mt-0.5">{order.destinationAddress}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Driver Info */}
      {order.driver && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-2xl">
                🏍️
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{order.driver.user?.name || 'Driver'}</h3>
                <p className="text-sm text-gray-500">
                  {order.driver.vehicleType} {order.driver.vehiclePlate ? `• ${order.driver.vehiclePlate}` : ''}
                </p>
                <div className="flex items-center gap-1 mt-1">
                  <span className="text-yellow-500 text-sm">★</span>
                  <span className="text-sm text-gray-600">{order.driver.rating?.toFixed(1) || '0.0'}</span>
                </div>
              </div>
              {order.driver.user?.phone && (
                <Button variant="outline" size="sm" className="gap-1">
                  <Phone className="h-4 w-4" />
                  Hubungi
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Order Items Summary */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Detail Pesanan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {order.items?.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span className="text-gray-600">
                {item.quantity}x {item.menuItem?.name || 'Menu'}
              </span>
              <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
            </div>
          ))}
          <Separator className="my-2" />
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Subtotal</span>
            <span>{formatCurrency(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Ongkos Kirim</span>
            <span>{formatCurrency(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Pajak</span>
            <span>{formatCurrency(order.tax)}</span>
          </div>
          {order.serviceFee > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Biaya Layanan</span>
              <span>{formatCurrency(order.serviceFee)}</span>
            </div>
          )}
          {order.danaTalangan > 0 && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Dana Talangan</span>
              <span>{formatCurrency(order.danaTalangan)}</span>
            </div>
          )}
          <Separator />
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span className="text-blue-600">{formatCurrency(order.total)}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-500">Metode Pembayaran</span>
            <Badge variant="outline" className="text-xs">
              {order.paymentMethod === 'WALLET' ? '💳 Wallet' : '💵 Tunai'}
            </Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

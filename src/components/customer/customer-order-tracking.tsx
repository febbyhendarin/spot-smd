'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from '@/components/ui/dialog';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { ORDER_STATUSES, COURIER_ORDER_STATUSES } from '@/lib/constants';
import { getWhatsAppUrl } from '@/lib/utils';
import {
  ArrowLeft, MapPin, Clock, Phone,
  Check, Circle, Truck, Package, ChefHat,
  XCircle, Loader2, Star, Send,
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

const CANCELLABLE_STATUSES = ['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY'];

// Star Rating Component
function StarRating({ value, onChange, size = 'md' }: { value: number; onChange?: (v: number) => void; size?: 'sm' | 'md' | 'lg' }) {
  const [hover, setHover] = useState(0);
  const starSize = size === 'lg' ? 'h-10 w-10' : size === 'sm' ? 'h-5 w-5' : 'h-7 w-7';

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          className="transition-transform hover:scale-110 active:scale-95"
          onMouseEnter={() => onChange && setHover(star)}
          onMouseLeave={() => onChange && setHover(0)}
          onClick={() => onChange?.(star)}
          disabled={!onChange}
        >
          <Star
            className={`${starSize} ${
              star <= (hover || value)
                ? 'fill-yellow-400 text-yellow-400'
                : 'fill-gray-200 text-gray-200'
            } transition-colors`}
          />
        </button>
      ))}
    </div>
  );
}

export function CustomerOrderTracking() {
  const { selectedOrderId, navigate } = useAppStore();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Rating state
  const [ratingDialogOpen, setRatingDialogOpen] = useState(false);
  const [merchantRating, setMerchantRating] = useState(0);
  const [driverRating, setDriverRating] = useState(0);
  const [merchantReview, setMerchantReview] = useState('');
  const [driverReview, setDriverReview] = useState('');
  const [submittingRating, setSubmittingRating] = useState(false);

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

    const interval = setInterval(async () => {
      try {
        const data = await api.get<{ order: Order }>(`/orders/${selectedOrderId}`);
        setOrder(data.order);
      } catch { /* silent */ }
    }, 10000);

    return () => clearInterval(interval);
  }, [selectedOrderId, navigate]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setCancelling(true);
    try {
      await api.put(`/orders/${order.id}`, { status: 'CANCELLED', note: 'Dibatalkan oleh customer' });
      setOrder({ ...order, status: 'CANCELLED' });
      toast.success('Pesanan berhasil dibatalkan');
      setCancelDialogOpen(false);
    } catch (err: any) {
      toast.error(err.message || 'Gagal membatalkan pesanan');
    } finally {
      setCancelling(false);
    }
  };

  const openRatingDialog = () => {
    setMerchantRating(0);
    setDriverRating(0);
    setMerchantReview('');
    setDriverReview('');
    setRatingDialogOpen(true);
  };

  const handleSubmitRating = async () => {
    if (!order) return;
    const isCourier = order.orderNumber.startsWith('SPOT-KR-') || !order.merchantId;
    const needsMerchantRating = !isCourier && merchantRating === 0;
    const needsDriverRating = driverRating === 0;

    if (needsMerchantRating && needsDriverRating) {
      toast.error('Berikan rating minimal untuk merchant atau driver');
      return;
    }

    setSubmittingRating(true);
    try {
      await api.post(`/orders/${order.id}/rate`, {
        merchantRating: isCourier ? undefined : merchantRating || undefined,
        driverRating: driverRating || undefined,
      });
      setOrder({ ...order, ratedByCustomer: true });
      setRatingDialogOpen(false);
      toast.success('Terima kasih! Rating Anda berhasil disimpan');
    } catch (err: any) {
      toast.error(err.message || 'Gagal mengirim rating');
    } finally {
      setSubmittingRating(false);
    }
  };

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

  const isCourier = order.orderNumber.startsWith('SPOT-KR-') || !order.merchantId;
  const isDelivered = order.status === 'DELIVERED';
  const canRate = isDelivered && !order.ratedByCustomer;
  const displayStatuses = isCourier ? COURIER_ORDER_STATUSES : ORDER_STATUSES;
  const currentStatusIdx = displayStatuses.findIndex(s => s.value === order.status);
  const isCancelled = order.status === 'CANCELLED';
  const canCancel = CANCELLABLE_STATUSES.includes(order.status);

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
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-order-history')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-xl font-bold">
              {isCourier ? 'Lacak Kurir' : 'Lacak Pesanan'}
            </h1>
            {isCourier && (
              <Badge className="bg-orange-100 text-orange-700 border-orange-200 text-xs">📦 Kurir</Badge>
            )}
          </div>
          <p className="text-sm text-gray-500">#{order.orderNumber}</p>
        </div>
        {canCancel && (
          <Button
            variant="outline"
            size="sm"
            className="border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 gap-1.5 min-h-9 text-xs sm:text-sm"
            onClick={() => setCancelDialogOpen(true)}
          >
            <XCircle className="h-4 w-4" />
            Batalkan
          </Button>
        )}
      </div>

      {/* Map Placeholder */}
      <div className="rounded-xl overflow-hidden mb-4 bg-orange-50 relative h-40 sm:h-48">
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
      </div>

      {/* ETA */}
      {!isCancelled && !isDelivered && (
        <Card className="mb-4 bg-orange-50 border-orange-200">
          <CardContent className="p-3 sm:p-4 flex items-center gap-3">
            <Clock className="h-8 w-8 text-orange-600" />
            <div>
              <p className="font-semibold text-orange-900">
                {isCourier ? 'Estimasi Waktu Pengantaran' : 'Estimasi Waktu Pengiriman'}
              </p>
              <p className="text-sm text-orange-700">{getETA()}</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Delivered Success Banner */}
      {isDelivered && (
        <Card className="mb-4 bg-green-50 border-green-200">
          <CardContent className="p-4 text-center space-y-2">
            <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto">
              <Check className="h-7 w-7 text-green-600" />
            </div>
            <p className="font-bold text-green-800 text-lg">Pesanan Selesai!</p>
            <p className="text-sm text-green-600">Pesanan #{order.orderNumber} telah berhasil diselesaikan</p>
            {canRate && (
              <Button
                className="mt-2 bg-yellow-500 hover:bg-yellow-600 text-white gap-2"
                onClick={openRatingDialog}
              >
                <Star className="h-4 w-4 fill-current" />
                Beri Rating
              </Button>
            )}
            {order.ratedByCustomer && (
              <p className="text-sm text-green-600 flex items-center justify-center gap-1">
                <Star className="h-4 w-4 fill-yellow-400 text-yellow-400" />
                Terima kasih atas rating Anda
              </p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Status Timeline */}
      <Card className="mb-4">
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">Status Pesanan</CardTitle>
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
          ) : isCourier ? (
            <div className="overflow-x-auto -mx-2 px-2 pb-1">
              <div className="flex items-start min-w-max gap-0">
                {COURIER_ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').map((status, idx) => {
                  const courierIdx = COURIER_ORDER_STATUSES.findIndex(s => s.value === order.status);
                  const isCompleted = idx <= courierIdx && courierIdx >= 0;
                  const isCurrent = idx === courierIdx;
                  const isLast = idx === COURIER_ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').length - 1;
                  return (
                    <div key={status.value} className="flex items-center">
                      <div className="flex flex-col items-center" style={{ minWidth: '76px' }}>
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent ? 'ring-4 ring-orange-100 scale-110' : ''}`}>
                          {isCompleted ? <Check className="h-4 w-4" /> : STATUS_ICONS[status.value]}
                        </div>
                        <span className={`text-[11px] mt-1.5 text-center font-medium leading-tight ${
                          isCurrent ? 'text-orange-600' : isCompleted ? 'text-gray-700' : 'text-gray-400'
                        }`}>
                          {status.label}
                        </span>
                      </div>
                      {!isLast && (
                        <div className={`h-1 w-6 mx-1 rounded-full mt-[-14px] ${
                          isCompleted ? 'bg-orange-600' : 'bg-gray-200'
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-2 px-2 pb-1">
              <div className="flex items-start min-w-max gap-0">
                {ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').map((status, idx) => {
                  const isCompleted = idx <= currentStatusIdx && currentStatusIdx >= 0;
                  const isCurrent = idx === currentStatusIdx;
                  const isLast = idx === ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').length - 1;
                  return (
                    <div key={status.value} className="flex items-center">
                      <div className="flex flex-col items-center" style={{ minWidth: '68px' }}>
                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all ${
                          isCompleted
                            ? 'bg-orange-600 text-white'
                            : 'bg-gray-100 text-gray-400'
                        } ${isCurrent ? 'ring-4 ring-orange-100 scale-110' : ''}`}>
                          {isCompleted ? <Check className="h-4 w-4" /> : STATUS_ICONS[status.value]}
                        </div>
                        <span className={`text-[11px] mt-1.5 text-center font-medium leading-tight ${
                          isCurrent ? 'text-orange-600' : isCompleted ? 'text-gray-700' : 'text-gray-400'
                        }`}>
                          {status.label}
                        </span>
                      </div>
                      {!isLast && (
                        <div className={`h-1 w-6 mx-1 rounded-full mt-[-14px] ${
                          isCompleted ? 'bg-orange-600' : 'bg-gray-200'
                        }`} />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Addresses */}
      <Card className="mb-4">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-start gap-3">
            <div className="w-3 h-3 rounded-full bg-orange-600 mt-1.5 flex-shrink-0" />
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

      {/* Courier Item Info */}
      {isCourier && order.notes && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 mb-2">
              <Package className="h-5 w-5 text-orange-600" />
              <h3 className="font-semibold">Detail Barang</h3>
            </div>
            <p className="text-sm text-gray-700">{order.notes.replace('[KURIR] ', '')}</p>
          </CardContent>
        </Card>
      )}

      {/* Merchant Info (only for food orders) */}
      {!isCourier && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-amber-100 flex items-center justify-center text-2xl overflow-hidden flex-shrink-0">
                {order.merchant?.logo ? (
                  <img src={order.merchant.logo} alt={order.merchant?.name || 'Merchant'} className="w-full h-full object-cover" />
                ) : (
                  <span>🏪</span>
                )}
              </div>
              <div className="flex-1">
                <h3 className="font-semibold">{order.merchant?.name || 'Merchant'}</h3>
                <p className="text-sm text-gray-500 truncate">{order.pickupAddress}</p>
              </div>
              {order.merchant?.user?.phone ? (
                <a
                  href={getWhatsAppUrl(order.merchant.user.phone, `Halo, saya customer dari pesanan #${order.orderNumber}`)}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5">
                    <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                    WhatsApp
                  </Button>
                </a>
              ) : (
                <p className="text-xs text-gray-400 italic">No. WhatsApp belum diatur</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Driver Info */}
      {order.driver && (
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-full bg-orange-100 flex items-center justify-center text-2xl overflow-hidden flex-shrink-0">
                {order.driver.user?.avatar ? (
                  <img
                    src={order.driver.user.avatar}
                    alt={order.driver.user?.name || 'Driver'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <>
                    <span className="text-lg">🏍️</span>
                  </>
                )}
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
              <div className="flex gap-2 sm:gap-3">
                {order.driver.user?.phone && (
                  <a href={`tel:${order.driver.user.phone}`}>
                    <Button variant="outline" size="sm" className="gap-1 min-h-11">
                      <Phone className="h-4 w-4" />
                      Hubungi
                    </Button>
                  </a>
                )}
                {order.driver.user?.phone && (
                  <a
                    href={getWhatsAppUrl(order.driver.user.phone, `Halo driver, saya customer dari pesanan #${order.orderNumber}`)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5 min-h-11">
                      <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      WhatsApp
                    </Button>
                  </a>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Order Detail / Cost Breakdown */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base sm:text-lg">Detail Pesanan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {!isCourier && order.items && order.items.length > 0 && (
            <>
              {order.items.map((item) => (
                <div key={item.id} className="flex justify-between text-sm">
                  <span className="text-gray-600">
                    {item.quantity}x {item.menuItem?.name || 'Menu'}
                  </span>
                  <span className="font-medium">{formatCurrency(item.price * item.quantity)}</span>
                </div>
              ))}
              <Separator className="my-2" />
            </>
          )}

          {isCourier && order.notes && (
            <>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600">📦 {order.notes.replace('[KURIR] ', '')}</span>
                <span className="text-gray-400">—</span>
              </div>
              <Separator className="my-2" />
            </>
          )}

          {!isCourier && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span>{formatCurrency(order.subtotal)}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Ongkos Kirim</span>
            <span>{formatCurrency(order.deliveryFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Pajak</span>
            <span>{formatCurrency(order.tax)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Biaya Layanan</span>
            <span>{formatCurrency(order.serviceFee)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-600">Dana Talangan</span>
            <span className={order.danaTalangan > 0 ? 'text-amber-600 font-medium' : ''}>{order.danaTalangan > 0 ? formatCurrency(order.danaTalangan) : 'Rp0'}</span>
          </div>
          <Separator />
          <div className="flex justify-between font-bold text-base">
            <span>Total</span>
            <span className="text-orange-600">{formatCurrency(order.total)}</span>
          </div>
          <div className="flex justify-between text-sm mt-1">
            <span className="text-gray-500">Metode Pembayaran</span>
            <Badge variant="outline" className="text-xs">
              {order.paymentMethod === 'WALLET' ? '💳 Wallet' : '💵 Tunai'}
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Rating Floating Button for Delivered Orders */}
      {canRate && (
        <div className="fixed bottom-20 right-4 z-40">
          <Button
            className="bg-yellow-500 hover:bg-yellow-600 text-white rounded-full h-14 w-14 shadow-lg shadow-yellow-500/30 flex items-center justify-center p-0"
            onClick={openRatingDialog}
          >
            <Star className="h-6 w-6 fill-current" />
          </Button>
        </div>
      )}

      {/* Cancel Order Dialog */}
      <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              Batalkan Pesanan?
            </AlertDialogTitle>
            <AlertDialogDescription>
              Apakah Anda yakin ingin membatalkan pesanan <strong>#{order.orderNumber}</strong>? 
              {order.paymentStatus === 'PAID' && (
                <span className="text-green-600 font-medium"> Dana Anda akan dikembalikan ke wallet.</span>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={cancelling}>Tidak, Kembali</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleCancelOrder}
              disabled={cancelling}
              className="bg-red-600 hover:bg-red-700 text-white"
            >
              {cancelling ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  Membatalkan...
                </>
              ) : (
                'Ya, Batalkan'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Rating Dialog */}
      <Dialog open={ratingDialogOpen} onOpenChange={setRatingDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Star className="h-5 w-5 fill-yellow-400 text-yellow-400" />
              Beri Rating Pesanan
            </DialogTitle>
            <DialogDescription>
              Bagikan pengalaman Anda untuk pesanan #{order.orderNumber}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 py-2">
            {/* Merchant Rating (food orders only) */}
            {!isCourier && order.merchant && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {order.merchant.logo ? (
                      <img src={order.merchant.logo} alt={order.merchant.name} className="w-full h-full object-cover" />
                    ) : (
                      <span>🏪</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{order.merchant.name}</p>
                    <p className="text-xs text-gray-500">Merchant</p>
                  </div>
                </div>
                <div className="pl-1">
                  <p className="text-xs text-gray-500 mb-1.5">Rating Merchant</p>
                  <StarRating value={merchantRating} onChange={setMerchantRating} />
                </div>
                {merchantRating > 0 && (
                  <Textarea
                    placeholder="Tulis review untuk merchant (opsional)..."
                    className="text-sm resize-none"
                    rows={2}
                    value={merchantReview}
                    onChange={(e) => setMerchantReview(e.target.value)}
                  />
                )}
              </div>
            )}

            {/* Driver Rating */}
            {order.driver && (
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center overflow-hidden flex-shrink-0">
                    {order.driver.user?.avatar ? (
                      <img src={order.driver.user.avatar} alt={order.driver.user?.name || 'Driver'} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm">🏍️</span>
                    )}
                  </div>
                  <div>
                    <p className="font-semibold text-sm">{order.driver.user?.name || 'Driver'}</p>
                    <p className="text-xs text-gray-500">
                      {order.driver.vehicleType} {order.driver.vehiclePlate ? `• ${order.driver.vehiclePlate}` : ''}
                    </p>
                  </div>
                </div>
                <div className="pl-1">
                  <p className="text-xs text-gray-500 mb-1.5">Rating Driver</p>
                  <StarRating value={driverRating} onChange={setDriverRating} />
                </div>
                {driverRating > 0 && (
                  <Textarea
                    placeholder="Tulis review untuk driver (opsional)..."
                    className="text-sm resize-none"
                    rows={2}
                    value={driverReview}
                    onChange={(e) => setDriverReview(e.target.value)}
                  />
                )}
              </div>
            )}
          </div>

          <DialogFooter className="flex-col sm:flex-row gap-2">
            <Button
              variant="outline"
              onClick={() => setRatingDialogOpen(false)}
              disabled={submittingRating}
              className="mt-0"
            >
              Nanti Saja
            </Button>
            <Button
              onClick={handleSubmitRating}
              disabled={submittingRating}
              className="bg-yellow-500 hover:bg-yellow-600 text-white gap-2"
            >
              {submittingRating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Mengirim...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Kirim Rating
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

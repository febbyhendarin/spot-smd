'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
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
import { MapPicker } from '@/components/shared/map-picker';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { Order } from '@/lib/types';
import { COURIER_ORDER_STATUSES } from '@/lib/constants';
import { getWhatsAppUrl } from '@/lib/utils';
import { ArrowLeft, MapPin, Truck, Navigation, Loader2, Home, CheckCircle, Package, Clock, Phone, RefreshCw, Wallet } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

function getStatusBadge(status: string) {
  const found = COURIER_ORDER_STATUSES.find(s => s.value === status);
  if (!found) return <Badge variant="secondary">{status}</Badge>;
  return <Badge className={found.color}>{found.label}</Badge>;
}

function formatTime(dateStr: string): string {
  const date = new Date(dateStr);
  return date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function CustomerKurir() {
  const { navigate, setSelectedOrderId } = useAppStore();

  // Active courier orders
  const [courierOrders, setCourierOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersPolling, setOrdersPolling] = useState(false);

  // Pickup address
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupLat, setPickupLat] = useState<number | null>(null);
  const [pickupLng, setPickupLng] = useState<number | null>(null);

  // Destination address
  const [destAddress, setDestAddress] = useState('');
  const [destLat, setDestLat] = useState<number | null>(null);
  const [destLng, setDestLng] = useState<number | null>(null);

  // Default address from profile
  const [defaultAddress, setDefaultAddress] = useState('');
  const [defaultLat, setDefaultLat] = useState<number | null>(null);
  const [defaultLng, setDefaultLng] = useState<number | null>(null);

  // Map picker state
  const [mapPickerTarget, setMapPickerTarget] = useState<'pickup' | 'destination' | null>(null);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  // Delivery info
  const [itemName, setItemName] = useState('');
  const [itemWeight, setItemWeight] = useState('');
  const [notes, setNotes] = useState('');

  // Dana Talangan
  const [danaTalangan, setDanaTalangan] = useState('');

  // Fee calculation
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [tax, setTax] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);
  const [total, setTotal] = useState(0);
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMinutes: number } | null>(null);
  const [calculatingFee, setCalculatingFee] = useState(false);

  // Settings (tax rate, service fee rate)
  const [taxRate, setTaxRate] = useState(10);
  const [serviceFeeRate, setServiceFeeRate] = useState(2500);

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Checkout confirmation dialog
  const [checkoutDialogOpen, setCheckoutDialogOpen] = useState(false);

  // Track if pickup is using the customer's default address
  const isPickupDefault = defaultAddress && pickupAddress === defaultAddress && pickupLat === defaultLat && pickupLng === defaultLng;

  const useDefaultForPickup = () => {
    if (defaultAddress) setPickupAddress(defaultAddress);
    if (defaultLat) setPickupLat(defaultLat);
    if (defaultLng) setPickupLng(defaultLng);
  };

  // Fetch active courier orders
  const fetchCourierOrders = useCallback(async () => {
    try {
      const data = await api.get<{ orders: Order[] }>('/orders?role=customer&limit=50');
      const allOrders = data.orders || [];
      const active = allOrders.filter(o =>
        (o.orderNumber.startsWith('SPOT-KR-') || (o.notes && o.notes.startsWith('[KURIR]'))) &&
        ['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP'].includes(o.status)
      );
      setCourierOrders(active);
    } catch { /* silent */ }
  }, []);

  // Load data on mount
  useEffect(() => {
    setOrdersLoading(true);

    async function loadAll() {
      try {
        const data = await api.get<{ profile: any }>('/auth/me');
        const p = data.profile;
        if (p?.address) {
          setDefaultAddress(p.address);
          setPickupAddress(p.address);
        }
        if (p?.latitude) { setDefaultLat(p.latitude); setPickupLat(p.latitude); }
        if (p?.longitude) { setDefaultLng(p.longitude); setPickupLng(p.longitude); }
      } catch { /* ignore */ }

      // Fetch settings for tax rate and service fee rate
      try {
        const settingsData = await api.get<Record<string, string>>('/settings');
        const tr = parseFloat(settingsData?.['taxRate'] || settingsData?.['tax_rate'] || '10');
        const sr = parseFloat(settingsData?.['service_fee_rate'] || '2500');
        setTaxRate(tr);
        setServiceFeeRate(sr);
      } catch {
        // Use defaults
      }

      await fetchCourierOrders();
      setOrdersLoading(false);
    }
    loadAll();
  }, [fetchCourierOrders]);

  // Poll courier orders every 10s
  useEffect(() => {
    const interval = setInterval(async () => {
      setOrdersPolling(true);
      await fetchCourierOrders();
      setOrdersPolling(false);
    }, 10000);
    return () => clearInterval(interval);
  }, [fetchCourierOrders]);

  // Calculate delivery fee when both coordinates are set
  useEffect(() => {
    if (pickupLat && pickupLng && destLat && destLng) {
      setCalculatingFee(true);
      api.get<{ distance: number; duration: number; fee: number; distanceKm: number; durationMinutes: number }>(
        `/osrm?origin=${pickupLat},${pickupLng}&destination=${destLat},${destLng}`
      ).then(data => {
        setDeliveryFee(data.fee || 0);
        setRouteInfo({
          distanceKm: data.distanceKm || 0,
          durationMinutes: data.durationMinutes || 0,
        });
      }).catch(() => {
        setDeliveryFee(5000);
        setRouteInfo(null);
      }).finally(() => {
        setCalculatingFee(false);
      });
    } else {
      setDeliveryFee(0);
      setRouteInfo(null);
    }
  }, [pickupLat, pickupLng, destLat, destLng]);

  // Calculate tax, service fee and total
  useEffect(() => {
    const t = Math.round(deliveryFee * (taxRate / 100));
    const sf = Math.round(serviceFeeRate);
    const dt = Math.max(0, parseInt(danaTalangan) || 0);
    setTax(t);
    setServiceFee(sf);
    setTotal(deliveryFee + t + sf + dt);
  }, [deliveryFee, taxRate, serviceFeeRate, danaTalangan]);

  const isUsingDefaultAddress = defaultAddress && destAddress === defaultAddress && destLat === defaultLat && destLng === defaultLng;

  const useDefaultAddress = () => {
    if (defaultAddress) setDestAddress(defaultAddress);
    if (defaultLat) setDestLat(defaultLat);
    if (defaultLng) setDestLng(defaultLng);
  };

  const handleMapSelect = (data: { address: string; lat: number; lng: number }) => {
    if (mapPickerTarget === 'pickup') {
      setPickupAddress(data.address);
      setPickupLat(data.lat);
      setPickupLng(data.lng);
    } else {
      setDestAddress(data.address);
      setDestLat(data.lat);
      setDestLng(data.lng);
    }
  };

  const openMapPicker = (target: 'pickup' | 'destination') => {
    setMapPickerTarget(target);
    setMapPickerOpen(true);
  };

  const openCheckout = () => {
    if (!pickupLat || !pickupLng) {
      toast.error('Pilih alamat pengambilan di peta');
      return;
    }
    if (!destLat || !destLng) {
      toast.error('Pilih alamat tujuan di peta');
      return;
    }
    if (!itemName.trim()) {
      toast.error('Masukkan nama barang');
      return;
    }
    setCheckoutDialogOpen(true);
  };

  const handleConfirmCheckout = async () => {
    setCheckoutDialogOpen(false);
    setSubmitting(true);
    try {
      const dt = Math.max(0, parseInt(danaTalangan) || 0);
      const orderData = {
        pickupAddress,
        pickupLat,
        pickupLng,
        destinationAddress: destAddress,
        destinationLat: destLat,
        destinationLng: destLng,
        notes: `[KURIR] ${itemName}${itemWeight ? ` - ${itemWeight}kg` : ''}${notes ? ` - ${notes}` : ''}`,
        paymentMethod: 'CASH',
        danaTalangan: dt,
      };

      await api.post('/orders/courier', orderData);
      await fetchCourierOrders();
      setSuccess(true);
      toast.success('Permintaan kurir berhasil dibuat!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal membuat permintaan kurir');
    } finally {
      setSubmitting(false);
    }
  };

  const handleViewOrder = (order: Order) => {
    setSelectedOrderId(order.id);
    navigate('customer-order-tracking');
  };

  if (success) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-4">
          <CheckCircle className="h-10 w-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Kurir Dipesan!</h2>
        <p className="text-gray-500 mt-2">Driver akan segera menuju lokasi pengambilan Anda</p>
        <Button
          className="mt-6 bg-orange-600 hover:bg-orange-700"
          onClick={() => { setSuccess(false); }}
        >
          Buat Pesanan Kurir Lagi
        </Button>
        <Button
          variant="outline"
          className="mt-2"
          onClick={() => navigate('customer-home')}
        >
          Kembali ke Home
        </Button>
      </div>
    );
  }

  const hasPickupCoords = !!(pickupLat && pickupLng);
  const hasDestCoords = !!(destLat && destLng);
  const dtValue = Math.max(0, parseInt(danaTalangan) || 0);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-orange-100 flex items-center justify-center">
            <Truck className="h-5 w-5 text-orange-600" />
          </div>
          <div className="flex-1">
            <h1 className="text-lg sm:text-xl font-bold">SPOT Kurir</h1>
            <p className="text-xs text-gray-500">Antar barang ke tujuan</p>
          </div>
          {/* Refresh button for orders */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9"
            onClick={fetchCourierOrders}
            disabled={ordersPolling}
            title="Refresh"
          >
            <RefreshCw className={`h-4 w-4 ${ordersPolling ? 'animate-spin' : ''}`} />
          </Button>
        </div>
      </div>

      {/* Active Courier Orders */}
      <div className="space-y-3 mb-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-gray-700 flex items-center gap-1.5">
            <Clock className="h-4 w-4 text-orange-600" />
            Pesanan Kurir Aktif
          </h2>
          {courierOrders.length > 0 && (
            <Badge variant="secondary" className="text-xs">{courierOrders.length}</Badge>
          )}
        </div>

        {ordersLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-[120px] rounded-xl" />
            <Skeleton className="h-[120px] rounded-xl" />
          </div>
        ) : courierOrders.length === 0 ? (
          <Card className="border-dashed">
            <CardContent className="p-4 text-center">
              <Truck className="h-8 w-8 text-gray-300 mx-auto mb-1.5" />
              <p className="text-sm text-gray-400">Belum ada pesanan kurir aktif</p>
              <p className="text-xs text-gray-400 mt-0.5">Buat pesanan kurir baru di bawah</p>
            </CardContent>
          </Card>
        ) : (
          courierOrders.map((order) => (
            <Card key={order.id} className="overflow-hidden border-l-4 border-l-orange-500">
              <CardContent className="p-3 sm:p-4 space-y-3">
                {/* Order header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-900">#{order.orderNumber}</span>
                    {getStatusBadge(order.status)}
                  </div>
                  <span className="text-xs text-gray-400">{formatTime(order.createdAt)}</span>
                </div>

                {/* Route summary */}
                <div className="space-y-1.5">
                  <div className="flex items-start gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-orange-600 mt-1 flex-shrink-0" />
                    <p className="text-xs text-gray-600 line-clamp-1">{order.pickupAddress}</p>
                  </div>
                  <div className="ml-1 border-l border-dashed border-gray-300 h-3" />
                  <div className="flex items-start gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-green-600 mt-1 flex-shrink-0" />
                    <p className="text-xs text-gray-600 line-clamp-1">{order.destinationAddress}</p>
                  </div>
                </div>

                {/* Item info from notes */}
                {order.notes && (
                  <div className="flex items-center gap-1.5 text-xs text-gray-500">
                    <Package className="h-3.5 w-3.5" />
                    <span className="truncate">{order.notes.replace('[KURIR] ', '')}</span>
                  </div>
                )}

                {/* Cost summary */}
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3 text-gray-500">
                    <span>Ongkir {formatCurrency(order.deliveryFee)}</span>
                    {order.tax > 0 && <span>Pajak {formatCurrency(order.tax)}</span>}
                    {order.serviceFee > 0 && <span>Layanan {formatCurrency(order.serviceFee)}</span>}
                    {order.danaTalangan > 0 && <span className="text-amber-600">Talangan {formatCurrency(order.danaTalangan)}</span>}
                  </div>
                  <span className="font-bold text-orange-600">{formatCurrency(order.total)}</span>
                </div>

                {/* Status timeline */}
                {order.status !== 'CANCELLED' && (
                  <div className="flex items-center gap-1 overflow-x-auto py-1">
                    {COURIER_ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').map((s, idx) => {
                      const curIdx = COURIER_ORDER_STATUSES.findIndex(cs => cs.value === order.status);
                      const done = idx <= curIdx && curIdx >= 0;
                      const active = idx === curIdx;
                      return (
                        <div key={s.value} className="flex items-center flex-shrink-0">
                          <div className="flex flex-col items-center" style={{ minWidth: '52px' }}>
                            <div className={`w-5 h-5 rounded-full flex items-center justify-center text-[9px] ${
                              done ? 'bg-orange-600 text-white' : 'bg-gray-200 text-gray-400'
                            } ${active ? 'ring-2 ring-orange-200' : ''}`}>
                              {done ? '✓' : (idx + 1)}
                            </div>
                            <span className={`text-[9px] mt-0.5 text-center leading-tight ${
                              active ? 'text-orange-600 font-semibold' : done ? 'text-gray-600' : 'text-gray-400'
                            }`}>
                              {s.label}
                            </span>
                          </div>
                          {idx < COURIER_ORDER_STATUSES.filter(s => s.value !== 'CANCELLED').length - 1 && (
                            <div className={`w-4 h-0.5 mx-0.5 mt-[-8px] ${done ? 'bg-orange-600' : 'bg-gray-200'}`} />
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Driver info + WhatsApp */}
                {order.driver ? (
                  <div className="flex items-center gap-3 p-2.5 bg-emerald-50 rounded-lg border border-emerald-200">
                    <div className="w-10 h-10 rounded-full bg-emerald-100 flex items-center justify-center text-xl flex-shrink-0 overflow-hidden">
                      {order.driver.user?.avatar ? (
                        <img src={order.driver.user.avatar} alt={order.driver.user?.name || 'Driver'} className="w-full h-full object-cover" />
                      ) : (
                        '🏍️'
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-emerald-800">{order.driver.user?.name || 'Driver'}</p>
                      <p className="text-xs text-emerald-600">
                        {order.driver.vehicleType} {order.driver.vehiclePlate ? `• ${order.driver.vehiclePlate}` : ''}
                      </p>
                    </div>
                    <div className="flex gap-1.5 flex-shrink-0">
                      {order.driver.user?.phone && (
                        <a href={`tel:${order.driver.user.phone}`}>
                          <Button variant="outline" size="sm" className="h-9 gap-1 text-xs border-emerald-200 text-emerald-700 hover:bg-emerald-100">
                            <Phone className="h-3.5 w-3.5" />
                            <span className="hidden sm:inline">Telepon</span>
                          </Button>
                        </a>
                      )}
                      {order.driver.user?.phone && (
                        <a
                          href={getWhatsAppUrl(order.driver.user.phone, `Halo driver, saya customer dari pesanan kurir #${order.orderNumber}`)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          <Button size="sm" className="h-9 gap-1.5 text-xs bg-green-600 hover:bg-green-700 text-white">
                            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                            WhatsApp
                          </Button>
                        </a>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2.5 p-2.5 bg-amber-50 rounded-lg border border-amber-200">
                    <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center flex-shrink-0">
                      <Clock className="h-5 w-5 text-amber-600" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-amber-800">Menunggu Driver</p>
                      <p className="text-xs text-amber-600">Driver belum ditugaskan untuk pesanan ini</p>
                    </div>
                  </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs text-gray-500 h-8"
                    onClick={() => handleViewOrder(order)}
                  >
                    Lihat Detail
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <Separator className="my-4" />

      <div className="space-y-4">
        {/* Pickup Address */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-orange-600" />
              Alamat Pengambilan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {defaultAddress && !isPickupDefault && (
              <button
                onClick={useDefaultForPickup}
                className="w-full flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-orange-200 bg-orange-50 hover:bg-orange-100 hover:border-orange-300 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-orange-600 flex items-center justify-center flex-shrink-0">
                  <Home className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-orange-700">Gunakan Alamat Saya</p>
                    <Badge variant="outline" className="text-[10px] bg-orange-100 border-orange-200 text-orange-600 h-4 px-1.5">
                      Default
                    </Badge>
                  </div>
                  <p className="text-xs text-orange-600 truncate">{defaultAddress}</p>
                </div>
              </button>
            )}
            {pickupAddress ? (
              <div className={`p-3 rounded-lg border ${isPickupDefault ? 'border-2 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-start gap-2">
                  {isPickupDefault ? (
                    <div className="w-7 h-7 rounded-full bg-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Home className="h-3.5 w-3.5 text-white" />
                    </div>
                  ) : (
                    <MapPin className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    {isPickupDefault && (
                      <p className="text-xs font-semibold text-orange-600 mb-0.5">Alamat Saya</p>
                    )}
                    <p className="text-sm text-gray-700 line-clamp-2">{pickupAddress}</p>
                    {hasPickupCoords && (
                      <p className="text-xs text-gray-400 mt-1 font-mono">{pickupLat!.toFixed(6)}, {pickupLng!.toFixed(6)}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 text-center">
                <MapPin className="h-6 w-6 text-gray-300 mx-auto mb-1" />
                <p className="text-sm text-gray-400">Belum ada alamat pengambilan</p>
              </div>
            )}
            <Button
              variant="outline"
              className="w-full gap-2 h-11 text-sm"
              onClick={() => openMapPicker('pickup')}
            >
              <MapPin className="h-4 w-4 text-orange-600" />
              Pilih dari Peta
            </Button>
          </CardContent>
        </Card>

        {/* Destination Address */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-green-600" />
              Alamat Tujuan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {defaultAddress && !isUsingDefaultAddress && (
              <button
                onClick={useDefaultAddress}
                className="w-full flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-orange-200 bg-orange-50 hover:bg-orange-100 hover:border-orange-300 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-orange-600 flex items-center justify-center flex-shrink-0">
                  <Home className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-orange-700">Gunakan Alamat Saya</p>
                    <Badge variant="outline" className="text-[10px] bg-orange-100 border-orange-200 text-orange-600 h-4 px-1.5">
                      Default
                    </Badge>
                  </div>
                  <p className="text-xs text-orange-600 truncate">{defaultAddress}</p>
                </div>
              </button>
            )}

            {destAddress ? (
              <div className={`p-3 rounded-lg border ${isUsingDefaultAddress ? 'border-2 border-orange-300 bg-orange-50' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-start gap-2">
                  {isUsingDefaultAddress ? (
                    <div className="w-7 h-7 rounded-full bg-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Home className="h-3.5 w-3.5 text-white" />
                    </div>
                  ) : (
                    <Navigation className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    {isUsingDefaultAddress && (
                      <p className="text-xs font-semibold text-orange-600 mb-0.5">Alamat Saya</p>
                    )}
                    <p className="text-sm text-gray-700 line-clamp-2">{destAddress}</p>
                    {hasDestCoords && (
                      <p className="text-xs text-gray-400 mt-1 font-mono">{destLat!.toFixed(6)}, {destLng!.toFixed(6)}</p>
                    )}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-4 rounded-lg border border-dashed border-gray-300 bg-gray-50 text-center">
                <MapPin className="h-6 w-6 text-gray-300 mx-auto mb-1" />
                <p className="text-sm text-gray-400">Belum ada alamat tujuan</p>
              </div>
            )}
            <Button
              variant="outline"
              className="w-full gap-2 h-11 text-sm"
              onClick={() => openMapPicker('destination')}
            >
              <MapPin className="h-4 w-4 text-green-600" />
              Pilih dari Peta
            </Button>
          </CardContent>
        </Card>

        {/* Item Details */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Package className="h-5 w-5 text-orange-600" />
              Detail Barang
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label className="text-sm font-medium">Nama Barang <span className="text-red-500">*</span></Label>
              <Input
                placeholder="Contoh: Dokumen, Paket, Makanan..."
                className="mt-1.5"
                value={itemName}
                onChange={(e) => setItemName(e.target.value)}
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Estimasi Berat (kg)</Label>
              <Input
                type="number"
                placeholder="Contoh: 2"
                className="mt-1.5"
                value={itemWeight}
                onChange={(e) => setItemWeight(e.target.value)}
                min={0}
              />
            </div>
            <div>
              <Label className="text-sm font-medium">Catatan</Label>
              <Textarea
                placeholder="Instruksi tambahan untuk driver..."
                className="mt-1.5"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
              />
            </div>
          </CardContent>
        </Card>

        {/* Fee Summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Rincian Biaya</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {calculatingFee && (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Menghitung biaya...
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Ongkos Kirim</span>
              <span>{hasPickupCoords && hasDestCoords ? formatCurrency(deliveryFee) : '—'}</span>
            </div>
            {routeInfo && routeInfo.distanceKm > 0 && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>Estimasi jarak & waktu</span>
                <span>{routeInfo.distanceKm.toFixed(1)} km • ~{Math.round(routeInfo.durationMinutes)} menit</span>
              </div>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Pajak ({taxRate}%)</span>
              <span>{deliveryFee > 0 ? formatCurrency(tax) : '—'}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Biaya Layanan</span>
              <span>{deliveryFee > 0 ? formatCurrency(serviceFee) : '—'}</span>
            </div>
            <Separator />
            <div>
              <div className="flex items-center gap-1.5 mb-1.5">
                <Wallet className="h-4 w-4 text-amber-600" />
                <Label className="text-sm font-medium text-amber-700">Dana Talangan</Label>
                <span className="text-xs text-gray-400">(opsional)</span>
              </div>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-gray-400">Rp</span>
                <Input
                  type="number"
                  placeholder="0"
                  className="pl-10"
                  value={danaTalangan}
                  onChange={(e) => setDanaTalangan(e.target.value)}
                  min={0}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">Dana talangan untuk biaya pengambilan barang</p>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-orange-600">{deliveryFee > 0 ? formatCurrency(total) : '—'}</span>
            </div>
            <div className="flex justify-between text-sm mt-1">
              <span className="text-gray-500">Metode Pembayaran</span>
              <Badge variant="outline" className="text-xs">💵 Tunai</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submit Button */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40 pb-safe">
        <div className="max-w-4xl mx-auto">
          <Button
            className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-base gap-2"
            onClick={openCheckout}
            disabled={submitting || !hasPickupCoords || !hasDestCoords || !itemName.trim()}
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : calculatingFee ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Truck className="h-5 w-5" />
            )}
            {submitting ? 'Memproses...' : calculatingFee ? 'Menghitung Biaya...' : `Pesan Kurir${deliveryFee > 0 ? ` — ${formatCurrency(total)}` : ''}`}
          </Button>
          {(!hasPickupCoords || !hasDestCoords) && (
            <p className="text-xs text-center text-amber-500 mt-1">Pilih alamat pengambilan dan tujuan terlebih dahulu</p>
          )}
          {hasPickupCoords && hasDestCoords && !itemName.trim() && (
            <p className="text-xs text-center text-amber-500 mt-1">Masukkan nama barang terlebih dahulu</p>
          )}
        </div>
      </div>

      {/* Checkout Confirmation Dialog */}
      <AlertDialog open={checkoutDialogOpen} onOpenChange={setCheckoutDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Truck className="h-5 w-5 text-orange-600" />
              Konfirmasi Pesanan Kurir
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3 text-sm">
                <div className="space-y-2 pt-2">
                  <div className="flex items-start gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-orange-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-700">Pengambilan</p>
                      <p className="text-gray-500 text-xs">{pickupAddress}</p>
                    </div>
                  </div>
                  <div className="flex items-start gap-2">
                    <div className="w-2.5 h-2.5 rounded-full bg-green-600 mt-1 flex-shrink-0" />
                    <div>
                      <p className="font-medium text-gray-700">Tujuan</p>
                      <p className="text-gray-500 text-xs">{destAddress}</p>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Package className="h-3.5 w-3.5" />
                  <span>{itemName}{itemWeight ? ` (${itemWeight} kg)` : ''}</span>
                </div>
                <Separator />
                <div className="space-y-1.5">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Ongkos Kirim</span>
                    <span>{formatCurrency(deliveryFee)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Pajak ({taxRate}%)</span>
                    <span>{formatCurrency(tax)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Biaya Layanan</span>
                    <span>{formatCurrency(serviceFee)}</span>
                  </div>
                  {dtValue > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Dana Talangan</span>
                      <span>{formatCurrency(dtValue)}</span>
                    </div>
                  )}
                  <Separator />
                  <div className="flex justify-between font-bold text-base">
                    <span>Total</span>
                    <span className="text-orange-600">{formatCurrency(total)}</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-gray-500">Pembayaran</span>
                    <span>💵 Tunai</span>
                  </div>
                </div>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col sm:flex-row gap-2">
            <AlertDialogCancel disabled={submitting} className="mt-0 sm:mt-0">Batal</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmCheckout}
              disabled={submitting}
              className="bg-orange-600 hover:bg-orange-700 text-white"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-1" />
                  Memproses...
                </>
              ) : (
                <>
                  <Truck className="h-4 w-4 mr-1" />
                  Konfirmasi Pesanan
                </>
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Map Picker */}
      <MapPicker
        open={mapPickerOpen}
        onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        initialLat={mapPickerTarget === 'pickup' ? pickupLat : destLat}
        initialLng={mapPickerTarget === 'pickup' ? pickupLng : destLng}
        initialAddress={mapPickerTarget === 'pickup' ? pickupAddress : destAddress}
        title={mapPickerTarget === 'pickup' ? 'Pilih Alamat Pengambilan' : 'Pilih Alamat Tujuan'}
        subtitle={mapPickerTarget === 'pickup' ? 'Klik pada peta atau cari alamat lokasi pengambilan barang' : 'Klik pada peta atau cari alamat lokasi tujuan pengiriman'}
      />
    </div>
  );
}

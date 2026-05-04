'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { MapPicker } from '@/components/shared/map-picker';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { api } from '@/lib/api';
import type { PaymentMethod, Promo, Wallet } from '@/lib/types';
import { ArrowLeft, MapPin, CreditCard, Banknote, Tag, Loader2, CheckCircle, Home, Navigation } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

export function CustomerCheckout() {
  const { navigate, setSelectedOrderId, appSettings } = useAppStore();
  const { items, merchantId, getSubtotal, clearCart } = useCartStore();
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Address
  const [pickupAddress, setPickupAddress] = useState('');
  const [pickupLat, setPickupLat] = useState(0);
  const [pickupLng, setPickupLng] = useState(0);
  const [destAddress, setDestAddress] = useState('');
  const [destLat, setDestLat] = useState<number | null>(null);
  const [destLng, setDestLng] = useState<number | null>(null);

  // Customer's default address (from profile)
  const [defaultAddress, setDefaultAddress] = useState('');
  const [defaultLat, setDefaultLat] = useState<number | null>(null);
  const [defaultLng, setDefaultLng] = useState<number | null>(null);

  // Map picker
  const [mapPickerTarget, setMapPickerTarget] = useState<'pickup' | 'destination' | null>(null);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  // Fees
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [tax, setTax] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);
  const [taxRate, setTaxRate] = useState(0.1);
  const [serviceFeeRate, setServiceFeeRate] = useState(2500);

  // Payment
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH');
  const [wallet, setWallet] = useState<Wallet | null>(null);

  // Promo
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<Promo | null>(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoDiscount, setPromoDiscount] = useState(0);

  // Dana Talangan
  const [danaTalangan, setDanaTalangan] = useState(0);

  // Notes
  const [notes, setNotes] = useState('');

  const subtotal = getSubtotal();

  // Check if current destination is the customer's default address
  const isUsingDefaultAddress = defaultAddress && destAddress === defaultAddress && destLat === defaultLat && destLng === defaultLng;

  // Load initial data
  useEffect(() => {
    if (items.length === 0) {
      navigate('customer-home');
      return;
    }

    async function loadData() {
      setLoading(true);
      try {
        // Fetch merchant info for pickup address
        if (merchantId) {
          const merchantData = await api.get<{ merchant: any }>(`/merchants/${merchantId}`);
          const m = merchantData.merchant;
          setPickupAddress(m.address || `${m.name}, ${m.zoneCity?.name || ''}`);
          setPickupLat(m.latitude || 0);
          setPickupLng(m.longitude || 0);
        }

        // Fetch user profile for default address
        const profileData = await api.get<{ profile: any }>('/auth/me');
        const p = profileData.profile;

        // Store default address for comparison
        const savedAddress = p?.address || '';
        const savedLat = p?.latitude || null;
        const savedLng = p?.longitude || null;
        setDefaultAddress(savedAddress);
        setDefaultLat(savedLat);
        setDefaultLng(savedLng);

        // Set destination to customer's default address
        if (savedAddress) setDestAddress(savedAddress);
        if (savedLat) setDestLat(savedLat);
        if (savedLng) setDestLng(savedLng);

        // Fetch wallet
        try {
          const walletData = await api.get<{ wallet: Wallet }>('/wallet');
          setWallet(walletData.wallet);
        } catch { /* no wallet */ }

        // Get tax and service fee from settings
        const settings = appSettings;
        if (settings) {
          setTaxRate(settings.taxRate / 100);
          setServiceFeeRate(settings.serviceFeeRate || 2500);
        } else {
          // Fetch settings directly — GET /api/settings returns flat map
          try {
            const settingsData = await api.get<Record<string, string>>('/settings');
            const s = settingsData;
            if (s) {
              setTaxRate(parseFloat(s.taxRate || s.tax_rate || '10') / 100);
              setServiceFeeRate(parseFloat(s.service_fee_rate || '2500'));
            }
          } catch { /* use defaults */ }
        }
      } catch {
        toast.error('Gagal memuat data checkout');
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [items, merchantId, navigate, appSettings]);

  // Calculate fees when subtotal or settings change
  useEffect(() => {
    setTax(Math.round(subtotal * taxRate));
    setServiceFee(Math.round(serviceFeeRate));
  }, [subtotal, taxRate, serviceFeeRate]);

  // Distance info from OSRM
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMinutes: number; routeFound: boolean } | null>(null);

  // Fetch delivery fee when coords change
  useEffect(() => {
    if (pickupLat && pickupLng && destLat && destLng) {
      api.get<{ distance: number; duration: number; fee: number; distanceKm: number; durationMinutes: number; routeFound: boolean }>(
        `/osrm?origin=${pickupLat},${pickupLng}&destination=${destLat},${destLng}`
      ).then(data => {
        setDeliveryFee(data.fee || 0);
        setRouteInfo({
          distanceKm: data.distanceKm || 0,
          durationMinutes: data.durationMinutes || 0,
          routeFound: data.routeFound ?? true,
        });
      }).catch(() => {
        setDeliveryFee(5000);
        setRouteInfo(null);
      });
    }
  }, [pickupLat, pickupLng, destLat, destLng]);

  // Use customer's default address
  const useDefaultAddress = () => {
    if (defaultAddress) setDestAddress(defaultAddress);
    if (defaultLat) setDestLat(defaultLat);
    if (defaultLng) setDestLng(defaultLng);
  };

  // Map picker selection handler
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

  // Apply promo
  const handleApplyPromo = async () => {
    if (!promoCode.trim()) return;
    setPromoLoading(true);
    try {
      const data = await api.get<{ promo: Promo }>(`/promos/${promoCode}`);
      const promo = data.promo;
      if (subtotal < promo.minOrder) {
        toast.error(`Minimum order ${formatCurrency(promo.minOrder)}`);
        return;
      }
      setAppliedPromo(promo);
      if (promo.discountType === 'PERCENTAGE') {
        const discount = Math.round(subtotal * promo.discountValue / 100);
        setPromoDiscount(Math.min(discount, promo.maxDiscount || discount));
      } else {
        setPromoDiscount(promo.discountValue);
      }
      toast.success(`Promo ${promo.code} berhasil diterapkan!`);
    } catch {
      toast.error('Kode promo tidak valid');
      setAppliedPromo(null);
      setPromoDiscount(0);
    } finally {
      setPromoLoading(false);
    }
  };

  const total = subtotal + deliveryFee + tax + serviceFee + danaTalangan - promoDiscount;
  const canPayWithWallet = paymentMethod === 'WALLET' && wallet && wallet.balance >= total;

  // Submit order
  const handleSubmit = async () => {
    if (!destLat || !destLng) {
      toast.error('Pilih alamat pengiriman');
      return;
    }
    if (paymentMethod === 'WALLET' && !canPayWithWallet) {
      toast.error('Saldo wallet tidak cukup');
      return;
    }

    setSubmitting(true);
    try {
      const orderData = {
        merchantId,
        items: items.map(i => ({
          menuItemId: i.menuItem.id,
          quantity: i.quantity,
          price: i.menuItem.price,
          notes: i.notes || '',
        })),
        paymentMethod,
        pickupAddress,
        pickupLat,
        pickupLng,
        destinationAddress: destAddress,
        destinationLat: destLat,
        destinationLng: destLng,
        danaTalangan,
        notes,
        promoCode: appliedPromo?.code || null,
      };

      const data = await api.post<{ order: { id: string } }>('/orders', orderData);
      clearCart();
      setSelectedOrderId(data.order.id);
      setSuccess(true);
      toast.success('Pesanan berhasil dibuat!');
      setTimeout(() => navigate('customer-order-tracking'), 1000);
    } catch (err: any) {
      toast.error(err.message || 'Gagal membuat pesanan');
    } finally {
      setSubmitting(false);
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
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  if (success) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 flex flex-col items-center">
        <div className="w-20 h-20 rounded-full bg-green-100 flex items-center justify-center mb-4">
          <CheckCircle className="h-10 w-10 text-green-600" />
        </div>
        <h2 className="text-2xl font-bold text-gray-900">Pesanan Berhasil!</h2>
        <p className="text-gray-500 mt-2">Mengalihkan ke pelacakan pesanan...</p>
        <Loader2 className="h-6 w-6 text-orange-600 animate-spin mt-4" />
      </div>
    );
  }

  const hasDefaultAddress = !!(defaultAddress);
  const hasDefaultCoords = !!(defaultLat && defaultLng);
  const hasDestCoords = !!(destLat && destLng);
  const isDefaultComplete = hasDefaultAddress && hasDefaultCoords;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-cart')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg sm:text-xl font-bold">Checkout</h1>
      </div>

      <div className="space-y-4">
        {/* Address Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-5 w-5 text-orange-600" />
              Alamat
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Pickup */}
            <div>
              <Label className="text-xs text-gray-500 uppercase">Lokasi Pengambilan</Label>
              <div className="mt-1 p-3 bg-gray-50 rounded-lg text-sm text-gray-700">
                {pickupAddress || 'Memuat...'}
              </div>
              {/* Pick from Map button for pickup */}
              <Button
                variant="outline"
                size="sm"
                className="mt-2 gap-2 text-xs h-9 border-orange-200 text-orange-600 hover:bg-orange-50"
                onClick={() => openMapPicker('pickup')}
              >
                <MapPin className="h-3.5 w-3.5" />
                Ubah Lokasi Pengambilan
              </Button>
            </div>
            <Separator />
            {/* Destination */}
            <div>
              <Label className="text-xs text-gray-500 uppercase">Alamat Pengiriman</Label>

              {/* "Alamat Saya" quick-use button */}
              {hasDefaultAddress && !isUsingDefaultAddress && (
                <button
                  onClick={useDefaultAddress}
                  className="mt-2 w-full flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-orange-200 bg-orange-50 hover:bg-orange-100 hover:border-orange-300 transition-colors"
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

              {/* Current destination address display */}
              <div className="mt-2 space-y-2">
                {isUsingDefaultAddress ? (
                  <div className="p-3 rounded-lg border-2 border-orange-300 bg-orange-50">
                    <div className="flex items-start gap-2">
                      <div className="w-8 h-8 rounded-full bg-orange-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <Home className="h-4 w-4 text-white" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-sm font-semibold text-orange-700">Alamat Saya</p>
                          <Badge variant="outline" className="text-[10px] bg-orange-100 border-orange-200 text-orange-600 h-4 px-1.5">
                            Default
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-700 mt-0.5 line-clamp-2">{destAddress}</p>
                        {hasDestCoords && (
                          <p className="text-xs text-gray-400 mt-1 font-mono">{destLat!.toFixed(6)}, {destLng!.toFixed(6)}</p>
                        )}
                      </div>
                    </div>
                  </div>
                ) : destAddress ? (
                  <div className="p-3 rounded-lg border border-gray-200 bg-white">
                    <div className="flex items-start gap-2">
                      <Navigation className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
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
                    <p className="text-xs text-gray-400">Pilih dari peta atau gunakan alamat Anda</p>
                  </div>
                )}
              </div>

              {/* No coordinates warning */}
              {destAddress && !hasDestCoords && (
                <div className="mt-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-xs text-amber-700">
                    <span className="font-semibold">Perlu koordinat:</span> Alamat tujuan belum memiliki titik lokasi. Gunakan &quot;Pilih dari Peta&quot; untuk menentukan lokasi pengiriman.
                  </p>
                </div>
              )}

              {/* No default address hint */}
              {!hasDefaultAddress && (
                <div className="mt-2 p-3 bg-amber-50 rounded-lg border border-amber-200">
                  <p className="text-xs text-amber-700">
                    <span className="font-semibold">Belum ada alamat default.</span> Atur alamat di halaman Profil agar otomatis terisi saat checkout.
                  </p>
                </div>
              )}

              {/* Action buttons */}
              <div className="mt-3 flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1 gap-2 h-11 sm:h-10 text-sm"
                  onClick={() => openMapPicker('destination')}
                >
                  <MapPin className="h-4 w-4 text-orange-600" />
                  Pilih dari Peta
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Order Summary */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Ringkasan Pembayaran</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Ongkos Kirim</span>
              <span>{hasDestCoords ? formatCurrency(deliveryFee) : '—'}</span>
            </div>
            {routeInfo && routeInfo.distanceKm > 0 && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>Estimasi jarak & waktu</span>
                <span>{routeInfo.distanceKm.toFixed(1)} km • ~{Math.round(routeInfo.durationMinutes)} menit</span>
              </div>
            )}
            {!hasDestCoords && (
              <p className="text-xs text-amber-500">Pilih alamat pengiriman untuk menghitung ongkos kirim</p>
            )}
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Pajak ({(taxRate * 100).toFixed(0)}%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Biaya Layanan</span>
              <span>{formatCurrency(serviceFee)}</span>
            </div>
            {promoDiscount > 0 && (
              <div className="flex justify-between text-sm text-green-600">
                <span>Promo ({appliedPromo?.code})</span>
                <span>-{formatCurrency(promoDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm items-center gap-2">
              <span className="text-gray-600">Dana Talangan</span>
              <Input
                type="number"
                min={0}
                value={danaTalangan || ''}
                onChange={(e) => setDanaTalangan(Math.max(0, parseInt(e.target.value) || 0))}
                className="w-32 h-8 text-right text-sm"
                placeholder="0"
              />
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-orange-600">{formatCurrency(Math.max(0, total))}</span>
            </div>
          </CardContent>
        </Card>

        {/* Promo Code */}
        <Card>
          <CardContent className="p-4">
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Masukkan kode promo"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="pl-9"
                  disabled={!!appliedPromo}
                />
              </div>
              {appliedPromo ? (
                <Button variant="outline" className="text-green-600 border-green-300" onClick={() => {
                  setAppliedPromo(null);
                  setPromoDiscount(0);
                  setPromoCode('');
                }}>
                  Hapus
                </Button>
              ) : (
                <Button onClick={handleApplyPromo} disabled={promoLoading} variant="outline" className="border-orange-300 text-orange-600">
                  {promoLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Terapkan'}
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Payment Method */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-orange-600" />
              Metode Pembayaran
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <button
              className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                paymentMethod === 'CASH' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setPaymentMethod('CASH')}
            >
              <Banknote className="h-5 w-5 text-green-600" />
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">Tunai (Cash)</p>
                <p className="text-xs text-gray-500">Bayar saat pesanan tiba</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === 'CASH' ? 'border-orange-500' : 'border-gray-300'
              }`}>
                {paymentMethod === 'CASH' && <div className="w-3 h-3 rounded-full bg-orange-500" />}
              </div>
            </button>

            <button
              className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                paymentMethod === 'WALLET' ? 'border-orange-500 bg-orange-50' : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setPaymentMethod('WALLET')}
            >
              <CreditCard className="h-5 w-5 text-orange-600" />
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">SPOT Wallet</p>
                <p className="text-xs text-gray-500">
                  Saldo: {wallet ? formatCurrency(wallet.balance) : 'Rp 0'}
                </p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === 'WALLET' ? 'border-orange-500' : 'border-gray-300'
              }`}>
                {paymentMethod === 'WALLET' && <div className="w-3 h-3 rounded-full bg-orange-500" />}
              </div>
            </button>

            {paymentMethod === 'WALLET' && !canPayWithWallet && (
              <p className="text-xs text-red-500">Saldo wallet tidak cukup untuk membayar pesanan ini.</p>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        <Card>
          <CardContent className="p-4">
            <Label className="text-sm font-medium">Catatan Pesanan</Label>
            <Textarea
              placeholder="Tambahkan catatan untuk pesanan Anda..."
              className="mt-2"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
            />
          </CardContent>
        </Card>
      </div>

      {/* Submit Button */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40 pb-safe">
        <div className="max-w-4xl mx-auto">
          <Button
            className="w-full h-14 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-bold text-base gap-2"
            onClick={handleSubmit}
            disabled={submitting || !hasDestCoords || (paymentMethod === 'WALLET' && !canPayWithWallet)}
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
            Bayar Sekarang — {formatCurrency(Math.max(0, total))}
          </Button>
          {!hasDestCoords && (
            <p className="text-xs text-center text-amber-500 mt-1">Pilih alamat pengiriman terlebih dahulu</p>
          )}
          {paymentMethod === 'WALLET' && canPayWithWallet && (
            <p className="text-xs text-center text-gray-400 mt-1">
              Sisa saldo: {formatCurrency((wallet?.balance || 0) - total)}
            </p>
          )}
        </div>
      </div>

      {/* Map Picker */}
      <MapPicker
        open={mapPickerOpen}
        onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        initialLat={mapPickerTarget === 'pickup' ? pickupLat : destLat}
        initialLng={mapPickerTarget === 'pickup' ? pickupLng : destLng}
        initialAddress={mapPickerTarget === 'pickup' ? pickupAddress : destAddress}
        title={mapPickerTarget === 'pickup' ? 'Pilih Lokasi Pengambilan' : 'Pilih Alamat Pengiriman'}
        subtitle={mapPickerTarget === 'pickup' ? 'Klik pada peta atau cari alamat lokasi pengambilan' : 'Klik pada peta atau cari alamat untuk memilih titik tujuan'}
      />
    </div>
  );
}

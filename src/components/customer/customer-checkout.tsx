'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAppStore } from '@/store/app-store';
import { useCartStore } from '@/store/cart-store';
import { api } from '@/lib/api';
import type { PaymentMethod, Promo, Wallet } from '@/lib/types';
import { ArrowLeft, MapPin, CreditCard, Banknote, Tag, Loader2, CheckCircle } from 'lucide-react';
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
  const [mapDialogOpen, setMapDialogOpen] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [mapSearching, setMapSearching] = useState(false);

  // Fees
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [tax, setTax] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);
  const [taxRate, setTaxRate] = useState(0.1);
  const [fixedServiceFee, setFixedServiceFee] = useState(0);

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
        if (p?.address) setDestAddress(p.address);
        if (p?.latitude) setDestLat(p.latitude);
        if (p?.longitude) setDestLng(p.longitude);

        // Fetch wallet
        try {
          const walletData = await api.get<{ wallet: Wallet }>('/wallet');
          setWallet(walletData.wallet);
        } catch { /* no wallet */ }

        // Get tax and service fee from settings
        const settings = appSettings;
        if (settings) {
          setTaxRate(settings.taxRate / 100);
          setFixedServiceFee(settings.serviceFee);
        } else {
          // Fetch settings directly
          try {
            const settingsData = await api.get<{ settings: any }>('/settings');
            if (settingsData.settings) {
              setTaxRate(settingsData.settings.taxRate / 100);
              setFixedServiceFee(settingsData.settings.serviceFee);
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
    setServiceFee(fixedServiceFee);
  }, [subtotal, taxRate, fixedServiceFee]);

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

  // Nominatim address search
  const searchAddress = useCallback(async (query: string) => {
    if (!query.trim()) return;
    setMapSearching(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=id&limit=5`);
      const data = await res.json();
      setMapSearchResults(data);
    } catch {
      toast.error('Gagal mencari alamat');
    } finally {
      setMapSearching(false);
    }
  }, []);

  const selectAddress = (result: { display_name: string; lat: string; lon: string }) => {
    setDestAddress(result.display_name);
    setDestLat(parseFloat(result.lat));
    setDestLng(parseFloat(result.lon));
    setMapDialogOpen(false);
    setMapSearchQuery('');
    setMapSearchResults([]);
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
        <Loader2 className="h-6 w-6 text-blue-600 animate-spin mt-4" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-cart')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Checkout</h1>
      </div>

      <div className="space-y-4">
        {/* Address Section */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="h-5 w-5 text-blue-600" />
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
            </div>
            <Separator />
            {/* Destination */}
            <div>
              <Label className="text-xs text-gray-500 uppercase">Alamat Pengiriman</Label>
              <div className="mt-1 flex gap-2">
                <Input
                  placeholder="Masukkan alamat pengiriman..."
                  value={destAddress}
                  onChange={(e) => setDestAddress(e.target.value)}
                  className="flex-1"
                />
                <Dialog open={mapDialogOpen} onOpenChange={setMapDialogOpen}>
                  <DialogTrigger asChild>
                    <Button variant="outline" className="gap-1 flex-shrink-0">
                      <MapPin className="h-4 w-4" />
                      Pilih
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-md">
                    <DialogHeader>
                      <DialogTitle>Pilih Alamat dari Peta</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-3">
                      <div className="flex gap-2">
                        <Input
                          placeholder="Cari alamat (cth: Jl. Sudirman)..."
                          value={mapSearchQuery}
                          onChange={(e) => setMapSearchQuery(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && searchAddress(mapSearchQuery)}
                        />
                        <Button onClick={() => searchAddress(mapSearchQuery)} disabled={mapSearching} size="sm">
                          {mapSearching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cari'}
                        </Button>
                      </div>
                      {mapSearchResults.length > 0 && (
                        <ScrollArea className="max-h-60">
                          <div className="space-y-2">
                            {mapSearchResults.map((result, idx) => (
                              <button
                                key={idx}
                                className="w-full text-left p-3 rounded-lg border hover:bg-blue-50 hover:border-blue-200 transition-colors"
                                onClick={() => selectAddress(result)}
                              >
                                <p className="text-sm font-medium text-gray-900 line-clamp-2">{result.display_name}</p>
                              </button>
                            ))}
                          </div>
                        </ScrollArea>
                      )}
                      {destLat && destLng && (
                        <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                          <p className="text-sm text-green-700 font-medium">📍 Alamat dipilih</p>
                          <p className="text-xs text-green-600 mt-1">Lat: {destLat.toFixed(6)}, Lng: {destLng.toFixed(6)}</p>
                        </div>
                      )}
                      {/* Manual coordinate input */}
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label className="text-xs">Latitude</Label>
                          <Input
                            type="number"
                            step="any"
                            placeholder="-0.4948"
                            value={destLat ?? ''}
                            onChange={(e) => setDestLat(e.target.value ? parseFloat(e.target.value) : null)}
                          />
                        </div>
                        <div>
                          <Label className="text-xs">Longitude</Label>
                          <Input
                            type="number"
                            step="any"
                            placeholder="117.1436"
                            value={destLng ?? ''}
                            onChange={(e) => setDestLng(e.target.value ? parseFloat(e.target.value) : null)}
                          />
                        </div>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              {destLat && destLng && (
                <p className="text-xs text-gray-400 mt-1">📍 {destLat.toFixed(6)}, {destLng.toFixed(6)}</p>
              )}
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
              <span>{formatCurrency(deliveryFee)}</span>
            </div>
            {routeInfo && routeInfo.distanceKm > 0 && (
              <div className="flex justify-between text-xs text-gray-400">
                <span>Estimasi jarak & waktu</span>
                <span>{routeInfo.distanceKm.toFixed(1)} km • ~{Math.round(routeInfo.durationMinutes)} menit</span>
              </div>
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
              <span className="text-blue-600">{formatCurrency(Math.max(0, total))}</span>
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
                <Button onClick={handleApplyPromo} disabled={promoLoading} variant="outline" className="border-blue-300 text-blue-600">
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
              <CreditCard className="h-5 w-5 text-blue-600" />
              Metode Pembayaran
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <button
              className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                paymentMethod === 'CASH' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setPaymentMethod('CASH')}
            >
              <Banknote className="h-5 w-5 text-green-600" />
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">Tunai (Cash)</p>
                <p className="text-xs text-gray-500">Bayar saat pesanan tiba</p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === 'CASH' ? 'border-blue-500' : 'border-gray-300'
              }`}>
                {paymentMethod === 'CASH' && <div className="w-3 h-3 rounded-full bg-blue-500" />}
              </div>
            </button>

            <button
              className={`w-full flex items-center gap-3 p-3 rounded-lg border-2 transition-colors ${
                paymentMethod === 'WALLET' ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
              }`}
              onClick={() => setPaymentMethod('WALLET')}
            >
              <CreditCard className="h-5 w-5 text-blue-600" />
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">SPOT Wallet</p>
                <p className="text-xs text-gray-500">
                  Saldo: {wallet ? formatCurrency(wallet.balance) : 'Rp 0'}
                </p>
              </div>
              <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                paymentMethod === 'WALLET' ? 'border-blue-500' : 'border-gray-300'
              }`}>
                {paymentMethod === 'WALLET' && <div className="w-3 h-3 rounded-full bg-blue-500" />}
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
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40">
        <div className="max-w-4xl mx-auto">
          <Button
            className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-base gap-2"
            onClick={handleSubmit}
            disabled={submitting || (paymentMethod === 'WALLET' && !canPayWithWallet)}
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
            Bayar Sekarang — {formatCurrency(Math.max(0, total))}
          </Button>
          {paymentMethod === 'WALLET' && canPayWithWallet && (
            <p className="text-xs text-center text-gray-400 mt-1">
              Sisa saldo: {formatCurrency((wallet?.balance || 0) - total)}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

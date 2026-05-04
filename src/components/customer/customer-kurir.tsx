'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { MapPicker } from '@/components/shared/map-picker';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import { ArrowLeft, MapPin, Truck, Navigation, Loader2, Home, CheckCircle, Package } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

export function CustomerKurir() {
  const { navigate } = useAppStore();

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

  // Fee calculation
  const [deliveryFee, setDeliveryFee] = useState(0);
  const [serviceFee, setServiceFee] = useState(0);
  const [total, setTotal] = useState(0);
  const [routeInfo, setRouteInfo] = useState<{ distanceKm: number; durationMinutes: number } | null>(null);
  const [calculatingFee, setCalculatingFee] = useState(false);

  // Submit
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);

  // Track if pickup is using the customer's default address
  const isPickupDefault = defaultAddress && pickupAddress === defaultAddress && pickupLat === defaultLat && pickupLng === defaultLng;

  const useDefaultForPickup = () => {
    if (defaultAddress) setPickupAddress(defaultAddress);
    if (defaultLat) setPickupLat(defaultLat);
    if (defaultLng) setPickupLng(defaultLng);
  };

  // Load user profile — pickup defaults to customer's address
  useEffect(() => {
    async function loadProfile() {
      try {
        const data = await api.get<{ profile: any }>('/auth/me');
        const p = data.profile;
        if (p?.address) {
          setDefaultAddress(p.address);
          // Pickup = Alamat Saya
          setPickupAddress(p.address);
          // Destination stays empty — user picks on map
        }
        if (p?.latitude) { setDefaultLat(p.latitude); setPickupLat(p.latitude); }
        if (p?.longitude) { setDefaultLng(p.longitude); setPickupLng(p.longitude); }
      } catch { /* ignore */ }
    }
    loadProfile();
  }, []);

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

  // Calculate service fee and total
  useEffect(() => {
    const sf = Math.round(deliveryFee * 0.05); // 5% service fee
    setServiceFee(sf);
    setTotal(deliveryFee + sf);
  }, [deliveryFee]);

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

  const handleSubmit = async () => {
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

    setSubmitting(true);
    try {
      // Create a courier order via the orders API
      const orderData = {
        merchantId: '', // Courier orders don't need merchant
        items: [{
          menuItemId: 'courier-service',
          quantity: 1,
          price: total,
          notes: `Kurir: ${itemName}${itemWeight ? ` (${itemWeight} kg)` : ''}${notes ? ` - ${notes}` : ''}`,
        }],
        paymentMethod: 'CASH',
        pickupAddress,
        pickupLat,
        pickupLng,
        destinationAddress: destAddress,
        destinationLat: destLat,
        destinationLng: destLng,
        danaTalangan: 0,
        notes: `[KURIR] ${itemName}${itemWeight ? ` - ${itemWeight}kg` : ''}${notes ? ` - ${notes}` : ''}`,
        isCourier: true,
      };

      await api.post('/orders/courier', orderData);
      setSuccess(true);
      toast.success('Permintaan kurir berhasil dibuat!');
    } catch (err: any) {
      toast.error(err.message || 'Gagal membuat permintaan kurir');
    } finally {
      setSubmitting(false);
    }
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
          className="mt-6 bg-blue-600 hover:bg-blue-700"
          onClick={() => navigate('customer-home')}
        >
          Kembali ke Home
        </Button>
      </div>
    );
  }

  const hasPickupCoords = !!(pickupLat && pickupLng);
  const hasDestCoords = !!(destLat && destLng);

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 pb-32">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
            <Truck className="h-5 w-5 text-blue-600" />
          </div>
          <div>
            <h1 className="text-lg sm:text-xl font-bold">SPOT Kurir</h1>
            <p className="text-xs text-gray-500">Antar barang ke tujuan</p>
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {/* Pickup Address */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-blue-600" />
              Alamat Pengambilan
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Restore default address if pickup was changed */}
            {defaultAddress && !isPickupDefault && (
              <button
                onClick={useDefaultForPickup}
                className="w-full flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <Home className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-blue-700">Gunakan Alamat Saya</p>
                    <Badge variant="outline" className="text-[10px] bg-blue-100 border-blue-200 text-blue-600 h-4 px-1.5">
                      Default
                    </Badge>
                  </div>
                  <p className="text-xs text-blue-600 truncate">{defaultAddress}</p>
                </div>
              </button>
            )}
            {pickupAddress ? (
              <div className={`p-3 rounded-lg border ${isPickupDefault ? 'border-2 border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-start gap-2">
                  {isPickupDefault ? (
                    <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Home className="h-3.5 w-3.5 text-white" />
                    </div>
                  ) : (
                    <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    {isPickupDefault && (
                      <p className="text-xs font-semibold text-blue-600 mb-0.5">Alamat Saya</p>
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
              <MapPin className="h-4 w-4 text-blue-600" />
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
            {/* Use default address button */}
            {defaultAddress && !isUsingDefaultAddress && (
              <button
                onClick={useDefaultAddress}
                className="w-full flex items-center gap-3 p-3 rounded-lg border-2 border-dashed border-blue-200 bg-blue-50 hover:bg-blue-100 hover:border-blue-300 transition-colors"
              >
                <div className="w-9 h-9 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0">
                  <Home className="h-4 w-4 text-white" />
                </div>
                <div className="flex-1 text-left min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-sm font-semibold text-blue-700">Gunakan Alamat Saya</p>
                    <Badge variant="outline" className="text-[10px] bg-blue-100 border-blue-200 text-blue-600 h-4 px-1.5">
                      Default
                    </Badge>
                  </div>
                  <p className="text-xs text-blue-600 truncate">{defaultAddress}</p>
                </div>
              </button>
            )}

            {destAddress ? (
              <div className={`p-3 rounded-lg border ${isUsingDefaultAddress ? 'border-2 border-blue-300 bg-blue-50' : 'border-gray-200 bg-white'}`}>
                <div className="flex items-start gap-2">
                  {isUsingDefaultAddress ? (
                    <div className="w-7 h-7 rounded-full bg-blue-600 flex items-center justify-center flex-shrink-0 mt-0.5">
                      <Home className="h-3.5 w-3.5 text-white" />
                    </div>
                  ) : (
                    <Navigation className="h-4 w-4 text-green-600 mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1 min-w-0">
                    {isUsingDefaultAddress && (
                      <p className="text-xs font-semibold text-blue-600 mb-0.5">Alamat Saya</p>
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
              <Package className="h-5 w-5 text-blue-600" />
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
            <CardTitle className="text-base">Biaya</CardTitle>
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
              <span className="text-gray-600">Biaya Layanan</span>
              <span>{deliveryFee > 0 ? formatCurrency(serviceFee) : '—'}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg">
              <span>Total</span>
              <span className="text-blue-600">{deliveryFee > 0 ? formatCurrency(total) : '—'}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Submit Button */}
      <div className="fixed bottom-0 left-0 right-0 p-3 sm:p-4 bg-white border-t shadow-[0_-4px_12px_rgba(0,0,0,0.1)] z-40 pb-safe">
        <div className="max-w-4xl mx-auto">
          <Button
            className="w-full h-14 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold text-base gap-2"
            onClick={handleSubmit}
            disabled={submitting || !hasPickupCoords || !hasDestCoords || !itemName.trim()}
          >
            {submitting ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Truck className="h-5 w-5" />
            )}
            Pesan Kurir{deliveryFee > 0 ? ` — ${formatCurrency(total)}` : ''}
          </Button>
          {(!hasPickupCoords || !hasDestCoords) && (
            <p className="text-xs text-center text-amber-500 mt-1">Pilih alamat pengambilan dan tujuan terlebih dahulu</p>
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
        title={mapPickerTarget === 'pickup' ? 'Pilih Alamat Pengambilan' : 'Pilih Alamat Tujuan'}
        subtitle={mapPickerTarget === 'pickup' ? 'Klik pada peta atau cari alamat lokasi pengambilan barang' : 'Klik pada peta atau cari alamat lokasi tujuan pengiriman'}
      />
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { MapPicker } from '@/components/shared/map-picker';
import { api } from '@/lib/api';
import type { MerchantProfile, ZoneCity } from '@/lib/types';
import { toast } from 'sonner';
import { Save, Store, ImageIcon, Loader2, MapPin, Navigation } from 'lucide-react';

function compressImage(file: File, maxWidth: number, maxHeight: number | null, maxFileSizeKB: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;

        // Scale down
        if (maxHeight) {
          // Fit within maxWidth x maxHeight
          const ratioW = maxWidth / width;
          const ratioH = maxHeight / height;
          const ratio = Math.min(ratioW, ratioH, 1);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        } else {
          // Only constrain width, maintain aspect ratio
          if (width > maxWidth) {
            const ratio = maxWidth / width;
            width = maxWidth;
            height = Math.round(height * ratio);
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas context failed')); return; }
        ctx.drawImage(img, 0, 0, width, height);

        // Try to get under maxFileSizeKB by reducing quality
        let quality = 0.9;
        const tryCompress = (): string => {
          const dataUrl = canvas.toDataURL('image/jpeg', quality);
          const sizeKB = Math.round((dataUrl.length - `data:image/jpeg;base64,`.length) * 3 / 4 / 1024);
          if (sizeKB > maxFileSizeKB && quality > 0.1) {
            quality -= 0.1;
            return tryCompress();
          }
          return dataUrl;
        };

        resolve(tryCompress());
      };
      img.onerror = () => reject(new Error('Failed to load image'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Failed to read file'));
    reader.readAsDataURL(file);
  });
}

interface MeResponse {
  user: { id: string; name: string; role: string; phone?: string };
  profile: MerchantProfile;
  wallet: { balance: number };
}

export function MerchantSettings() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState<number | null>(null);
  const [longitude, setLongitude] = useState<number | null>(null);
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [isOpen, setIsOpen] = useState(true);
  const [zoneCityId, setZoneCityId] = useState('');
  const [zones, setZones] = useState<ZoneCity[]>([]);
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [phone, setPhone] = useState('');
  const [initialPhone, setInitialPhone] = useState('');

  const fetchMe = useCallback(async () => {
    try {
      const data = await api.get<MeResponse>('/auth/me');
      setMe(data);
      const p = data.profile;
      setName(p.name || '');
      setDescription(p.description || '');
      setAddress(p.address || '');
      setLatitude(p.latitude ?? null);
      setLongitude(p.longitude ?? null);
      setLogo(p.logo || '');
      setBanner(p.banner || '');
      setIsOpen(p.isOpen ?? true);
      setZoneCityId(p.zoneCityId || '');
      setPhone(data.user?.phone || '');
      setInitialPhone(data.user?.phone || '');

      // Fetch available zones
      try {
        const zonesData = await api.get<ZoneCity[]>('/zones');
        setZones((zonesData || []).filter(z => z.isActive));
      } catch { /* ignore */ }
    } catch {
      toast.error('Gagal memuat pengaturan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const handleMapSelect = (data: { address: string; lat: number; lng: number }) => {
    setAddress(data.address);
    setLatitude(data.lat);
    setLongitude(data.lng);
  };

  const handleSave = async () => {
    if (!me?.profile?.id) return;
    setSaving(true);
    try {
      const merchantId = me.profile.id;
      await api.put(`/merchants/${merchantId}`, {
        name: name.trim(),
        description: description.trim() || null,
        address: address.trim() || null,
        latitude,
        longitude,
        logo: logo.trim() || null,
        banner: banner.trim() || null,
        isOpen,
        zoneCityId: zoneCityId || null,
      });
      // Also update phone (user-level field) via /auth/me
      if (phone.trim() !== initialPhone) {
        await api.put('/auth/me', { phone: phone.trim() || null });
      }
      toast.success('Pengaturan berhasil disimpan');
      // Re-fetch to update
      await fetchMe();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal menyimpan pengaturan';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  const hasChanges = () => {
    if (!me?.profile) return false;
    const p = me.profile;
    return (
      name.trim() !== (p.name || '') ||
      description.trim() !== (p.description || '') ||
      address.trim() !== (p.address || '') ||
      latitude !== (p.latitude ?? null) ||
      longitude !== (p.longitude ?? null) ||
      logo.trim() !== (p.logo || '') ||
      banner.trim() !== (p.banner || '') ||
      isOpen !== (p.isOpen ?? true) ||
      zoneCityId !== (p.zoneCityId || '') ||
      phone.trim() !== initialPhone
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Pengaturan Toko</h1>
        <div className="grid gap-6">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </div>
    );
  }

  const hasLocation = latitude !== null && longitude !== null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Pengaturan Toko</h1>

      {/* Store Open/Close Toggle */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className={`h-10 w-10 rounded-full flex items-center justify-center ${isOpen ? 'bg-green-100' : 'bg-red-100'}`}>
                <Store className={`h-5 w-5 ${isOpen ? 'text-green-600' : 'text-red-600'}`} />
              </div>
              <div>
                <p className="font-semibold text-sm">Status Toko</p>
                <p className={`text-xs ${isOpen ? 'text-green-600' : 'text-red-600'}`}>
                  {isOpen ? 'Toko sedang buka' : 'Toko sedang tutup'}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Label htmlFor="store-open" className="text-sm text-muted-foreground">
                {isOpen ? 'Buka' : 'Tutup'}
              </Label>
              <Switch
                id="store-open"
                checked={isOpen}
                onCheckedChange={setIsOpen}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* WhatsApp / Phone */}
      <Card className="border-green-200 bg-green-50/30">
        <CardHeader>
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current text-green-600"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
            No. WhatsApp Toko
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <Label htmlFor="store-phone">Nomor WhatsApp</Label>
            <Input
              id="store-phone"
              placeholder="08xxxxxxxxxx"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <p className="text-xs text-muted-foreground">
              Nomor ini akan ditampilkan ke customer dan driver agar mereka bisa menghubungi Anda via WhatsApp
            </p>
          </div>
          {!phone.trim() && (
            <div className="p-3 bg-amber-50 rounded-lg border border-amber-100">
              <p className="text-xs text-amber-700 font-medium">
                Nomor WhatsApp belum diatur. Customer dan driver tidak dapat menghubungi Anda.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Store Info */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Informasi Toko</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="store-name">Nama Toko *</Label>
            <Input
              id="store-name"
              placeholder="Nama toko Anda"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-desc">Deskripsi</Label>
            <Textarea
              id="store-desc"
              placeholder="Deskripsi singkat tentang toko Anda"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Alamat with Map Picker for Pickup Point */}
          <div className="space-y-2">
            <Label htmlFor="store-address" className="flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5 text-orange-600" />
              Alamat Titik Pickup
            </Label>
            <Textarea
              id="store-address"
              placeholder="Alamat lengkap lokasi toko untuk pickup"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
            />
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1 gap-2 h-9 text-sm"
                onClick={() => setMapPickerOpen(true)}
              >
                <MapPin className="h-4 w-4 text-orange-600" />
                Pilih dari Peta
              </Button>
            </div>
            {hasLocation && (
              <div className="p-3 bg-orange-50 rounded-lg border border-orange-100">
                <div className="flex items-start gap-2">
                  <MapPin className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Lokasi pickup tersimpan</p>
                    <p className="text-sm text-gray-700 font-medium line-clamp-2 mt-0.5">{address || 'Alamat tersimpan'}</p>
                    <p className="text-[11px] text-gray-400 mt-1 font-mono">
                      {latitude!.toFixed(6)}, {longitude!.toFixed(6)}
                    </p>
                  </div>
                </div>
              </div>
            )}
            {!hasLocation && (
              <p className="text-xs text-orange-500 flex items-center gap-1">
                <MapPin className="h-3 w-3" />
                Pilih lokasi di peta agar customer dapat menemukan toko Anda
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-zone" className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-orange-600" />
              Zona / Kota
            </Label>
            <select
              id="store-zone"
              value={zoneCityId}
              onChange={(e) => setZoneCityId(e.target.value)}
              className="w-full h-10 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 appearance-none cursor-pointer transition-colors hover:border-orange-300"
              style={{
                backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                backgroundPosition: 'right 0.75rem center',
                backgroundRepeat: 'no-repeat',
                backgroundSize: '1.25rem 1.25rem',
                paddingRight: '2.5rem',
              }}
            >
              <option value="">-- Pilih Zona / Kota --</option>
              {zones.map(zone => (
                <option key={zone.id} value={zone.id}>
                  {zone.name}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <MapPin className="h-3 w-3" />
              Tentukan kota agar customer di kota tersebut dapat menemukan toko Anda
            </p>
          </div>

          <Separator />

          <div className="space-y-2">
            <Label>Logo Toko</Label>
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 rounded-xl bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden shrink-0">
                {logo ? (
                  <img src={logo} alt="Logo" className="w-full h-full object-cover" />
                ) : (
                  <ImageIcon className="h-8 w-8 text-gray-300" />
                )}
              </div>
              <div className="flex-1 space-y-2">
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  id="logo-upload"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadingLogo(true);
                    try {
                      const compressed = await compressImage(file, 50, 50, 100);
                      setLogo(compressed);
                      toast.success('Logo berhasil diunggah');
                    } catch {
                      toast.error('Gagal mengunggah logo');
                    } finally {
                      setUploadingLogo(false);
                      e.target.value = '';
                    }
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full"
                  onClick={() => document.getElementById('logo-upload')?.click()}
                  disabled={uploadingLogo}
                >
                  {uploadingLogo ? (
                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Mengunggah...</>
                  ) : (
                    <><ImageIcon className="h-4 w-4 mr-2" /> Pilih Logo</>
                  )}
                </Button>
                {logo && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="w-full text-red-500 hover:text-red-600 hover:bg-red-50"
                    onClick={() => setLogo('')}
                  >
                    Hapus Logo
                  </Button>
                )}
                <p className="text-xs text-muted-foreground">Maks. 50×50px, 100KB. Otomatis dikompres.</p>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Banner Toko</Label>
            <div className="space-y-2">
              {banner && (
                <div className="rounded-xl overflow-hidden border max-h-48 relative group">
                  <img src={banner} alt="Banner" className="w-full h-full object-cover max-h-48" />
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity h-7 text-xs"
                    onClick={() => setBanner('')}
                  >
                    Hapus
                  </Button>
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                id="banner-upload"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingBanner(true);
                  try {
                    const compressed = await compressImage(file, 800, null, 300);
                    setBanner(compressed);
                    toast.success('Banner berhasil diunggah');
                  } catch {
                    toast.error('Gagal mengunggah banner');
                  } finally {
                    setUploadingBanner(false);
                    e.target.value = '';
                  }
                }}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="w-full"
                onClick={() => document.getElementById('banner-upload')?.click()}
                disabled={uploadingBanner}
              >
                {uploadingBanner ? (
                  <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Mengunggah...</>
                ) : (
                  <><ImageIcon className="h-4 w-4 mr-2" /> Pilih Banner</>
                )}
              </Button>
              <p className="text-xs text-muted-foreground">Maks. 800px lebar, 300KB. Otomatis dikompres.</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Save Button - sticky on mobile for easy access */}
      <div className="sticky bottom-16 sm:bottom-0 z-10 bg-gray-50 pt-4 pb-2 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 border-t sm:border-t-0 border-gray-100 sm:bg-transparent flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving || !hasChanges() || !name.trim()}
          className="min-w-[120px] sm:min-w-32 h-11 sm:h-10"
        >
          {saving ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Save className="h-4 w-4 mr-2" />
              Simpan Perubahan
            </>
          )}
        </Button>
      </div>

      {/* Map Picker Dialog */}
      <MapPicker
        open={mapPickerOpen}
        onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        initialLat={latitude}
        initialLng={longitude}
        initialAddress={address}
        title="Pilih Titik Pickup"
        subtitle="Klik pada peta atau cari alamat untuk memilih lokasi toko"
      />
    </div>
  );
}

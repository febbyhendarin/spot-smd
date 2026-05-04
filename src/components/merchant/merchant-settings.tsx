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
import { api } from '@/lib/api';
import type { MerchantProfile } from '@/lib/types';
import { toast } from 'sonner';
import { Save, Store, ImageIcon, Loader2 } from 'lucide-react';

interface MeResponse {
  user: { id: string; name: string; role: string };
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
  const [logo, setLogo] = useState('');
  const [banner, setBanner] = useState('');
  const [isOpen, setIsOpen] = useState(true);

  const fetchMe = useCallback(async () => {
    try {
      const data = await api.get<MeResponse>('/auth/me');
      setMe(data);
      const p = data.profile;
      setName(p.name || '');
      setDescription(p.description || '');
      setAddress(p.address || '');
      setLogo(p.logo || '');
      setBanner(p.banner || '');
      setIsOpen(p.isOpen ?? true);
    } catch {
      toast.error('Gagal memuat pengaturan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMe();
  }, [fetchMe]);

  const handleSave = async () => {
    if (!me?.profile?.id) return;
    setSaving(true);
    try {
      const merchantId = me.profile.id;
      await api.put(`/merchants/${merchantId}`, {
        name: name.trim(),
        description: description.trim() || null,
        address: address.trim() || null,
        logo: logo.trim() || null,
        banner: banner.trim() || null,
        isOpen,
      });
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
      logo.trim() !== (p.logo || '') ||
      banner.trim() !== (p.banner || '') ||
      isOpen !== (p.isOpen ?? true)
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

          <div className="space-y-2">
            <Label htmlFor="store-address">Alamat</Label>
            <Textarea
              id="store-address"
              placeholder="Alamat lengkap toko"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              rows={2}
            />
          </div>

          <Separator />

          <div className="space-y-2">
            <Label htmlFor="store-logo">URL Logo</Label>
            <div className="flex items-center gap-2">
              <Input
                id="store-logo"
                placeholder="https://example.com/logo.png"
                value={logo}
                onChange={(e) => setLogo(e.target.value)}
                className="flex-1"
              />
              {logo && (
                <div className="h-10 w-10 rounded-lg bg-gray-100 overflow-hidden shrink-0">
                  <img
                    src={logo}
                    alt="Logo preview"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ImageIcon className="h-3 w-3" />
              Masukkan URL gambar untuk logo toko Anda
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="store-banner">URL Banner</Label>
            <Input
              id="store-banner"
              placeholder="https://example.com/banner.png"
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
            />
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <ImageIcon className="h-3 w-3" />
              Masukkan URL gambar untuk banner toko Anda
            </p>
            {banner && (
              <div className="mt-2 rounded-lg overflow-hidden border max-h-40">
                <img
                  src={banner}
                  alt="Banner preview"
                  className="w-full h-full object-cover"
                  onError={(e) => {
                    (e.target as HTMLImageElement).parentElement!.style.display = 'none';
                  }}
                />
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Save Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSave}
          disabled={saving || !hasChanges() || !name.trim()}
          className="min-w-32"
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
    </div>
  );
}

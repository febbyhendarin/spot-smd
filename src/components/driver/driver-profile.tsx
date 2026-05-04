'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { User as UserType, DriverProfile, ZoneCity } from '@/lib/types';
import {
  User, Mail, Phone, Edit2, Save, Loader2, LogOut,
  Bike, MapPin, Star, ShoppingBag, Building2, Navigation, ImageIcon,
} from 'lucide-react';
import { toast } from 'sonner';

function compressImage(file: File, maxWidth: number, maxHeight: number, maxFileSizeKB: number): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        const ratioW = maxWidth / width;
        const ratioH = maxHeight / height;
        const ratio = Math.min(ratioW, ratioH, 1);
        width = Math.round(width * ratio);
        height = Math.round(height * ratio);
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('Canvas context failed')); return; }
        ctx.drawImage(img, 0, 0, width, height);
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

export function DriverProfile() {
  const { user, navigate, logout } = useAppStore();
  const [profile, setProfile] = useState<DriverProfile | null>(null);
  const [zones, setZones] = useState<ZoneCity[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editVehicleType, setEditVehicleType] = useState('');
  const [editVehiclePlate, setEditVehiclePlate] = useState('');
  const [editZoneCityId, setEditZoneCityId] = useState('');
  const [saving, setSaving] = useState(false);
  const [editAvatar, setEditAvatar] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [profileData, zonesData] = await Promise.all([
          api.get<{ profile: DriverProfile; user: UserType }>('/auth/me'),
          api.get<ZoneCity[]>('/zones').catch(() => []),
        ]);
        setProfile(profileData.profile);
        setZones((zonesData || []).filter((z: ZoneCity) => z.isActive));
      } catch {
        toast.error('Gagal memuat profil');
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  const handleEdit = () => {
    setEditName(user?.name || '');
    setEditPhone(user?.phone || '');
    setEditVehicleType(profile?.vehicleType || 'motorcycle');
    setEditVehiclePlate(profile?.vehiclePlate || '');
    setEditZoneCityId(profile?.zoneCityId || '');
    setEditAvatar(user?.avatar || '');
    setIsEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/auth/me', {
        name: editName,
        phone: editPhone,
        zoneCityId: editZoneCityId || null,
        avatar: editAvatar || null,
 });
      // Note: vehicleType and vehiclePlate are on the Driver model, not updated via /auth/me
      // They would need a separate API endpoint. For now, we show them as read-only.

      // Refresh data
      const data = await api.get<{ profile: DriverProfile; user: User }>('/auth/me');
      setProfile(data.profile);
      // Update user in store
      const currentUser = useAppStore.getState().user;
      if (currentUser) {
        useAppStore.getState().login({ ...currentUser, name: editName, phone: editPhone, avatar: editAvatar || null }, useAppStore.getState().token!);
      }
      setIsEditing(false);
      toast.success('Profil berhasil diperbarui');
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal memperbarui profil';
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
        <Skeleton className="h-48 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg sm:text-xl font-bold text-gray-900">Profil Driver</h1>
        {!isEditing && (
          <Button variant="ghost" size="sm" className="gap-1 text-orange-600 min-h-[36px]" onClick={handleEdit}>
            <Edit2 className="h-4 w-4" />
            <span className="hidden sm:inline">Edit Profil</span>
            <span className="sm:hidden">Edit</span>
          </Button>
        )}
      </div>

      {/* Profile Card */}
      <Card>
        <CardContent className="p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold shadow-lg overflow-hidden shrink-0">
              {user?.avatar ? (
                <img src={user.avatar} alt={user.name} className="w-full h-full object-cover" />
              ) : (
                user?.name?.charAt(0)?.toUpperCase() || 'D'
              )}
            </div>
            <div className="text-center sm:text-left">
              <h2 className="text-lg sm:text-xl font-bold text-gray-900">{user?.name}</h2>
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-1">
                <Badge variant="outline" className="text-xs">Driver</Badge>
                {profile?.isOnline ? (
                  <Badge className="bg-green-100 text-green-700 border-0 text-xs">Online</Badge>
                ) : (
                  <Badge className="bg-gray-100 text-gray-500 border-0 text-xs">Offline</Badge>
                )}
              </div>
            </div>
          </div>

          {isEditing ? (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label className="text-sm font-medium flex items-center gap-1.5">
                  <ImageIcon className="h-3.5 w-3.5 text-gray-400" />
                  Foto Profil
                </Label>
                <div className="flex items-center gap-4">
                  <div className="h-20 w-20 rounded-full bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center overflow-hidden shrink-0">
                    {editAvatar ? (
                      <img src={editAvatar} alt="Foto" className="w-full h-full object-cover" />
                    ) : (
                      <User className="h-6 w-6 text-gray-300" />
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      id="avatar-upload"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        setUploadingAvatar(true);
                        try {
                          const compressed = await compressImage(file, 200, 200, 100);
                          setEditAvatar(compressed);
                          toast.success('Foto berhasil diunggah');
                        } catch {
                          toast.error('Gagal mengunggah foto');
                        } finally {
                          setUploadingAvatar(false);
                          e.target.value = '';
                        }
                      }}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full"
                      onClick={() => document.getElementById('avatar-upload')?.click()}
                      disabled={uploadingAvatar}
                    >
                      {uploadingAvatar ? (
                        <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Mengunggah...</>
                      ) : (
                        <><ImageIcon className="h-4 w-4 mr-2" /> Pilih Foto</>
                      )}
                    </Button>
                    {editAvatar && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="w-full text-red-500 hover:text-red-600 hover:bg-red-50"
                        onClick={() => setEditAvatar('')}
                      >
                        Hapus Foto
                      </Button>
                    )}
                    <p className="text-xs text-muted-foreground">Maks. 200×200px, 100KB. Otomatis dikompres.</p>
                  </div>
                </div>
              </div>

              <div>
                <Label className="text-sm font-medium flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5 text-gray-400" />
                  Nama
                </Label>
                <Input
                  className="mt-1.5"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nama lengkap"
                />
              </div>
              <div>
                <Label className="text-sm font-medium flex items-center gap-1.5">
                  <Mail className="h-3.5 w-3.5 text-gray-400" />
                  Email
                </Label>
                <Input
                  className="mt-1.5"
                  value={user?.email || ''}
                  disabled
                />
                <p className="text-xs text-gray-400 mt-1">Email tidak dapat diubah</p>
              </div>
              <div>
                <Label className="text-sm font-medium flex items-center gap-1.5">
                  <svg viewBox="0 0 24 24" className="h-3.5 w-3.5 text-green-600 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                  No. WhatsApp
                </Label>
                <Input
                  className="mt-1.5"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
                <p className="text-xs text-gray-400 mt-1">Nomor ini digunakan untuk WhatsApp oleh customer dan merchant</p>
              </div>
              <div>
                <Label className="text-sm font-medium flex items-center gap-1.5">
                  <Navigation className="h-3.5 w-3.5 text-orange-600" />
                  Zona / Kota
                </Label>
                <select
                  value={editZoneCityId}
                  onChange={(e) => setEditZoneCityId(e.target.value)}
                  className="w-full h-10 mt-1.5 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-orange-500 appearance-none cursor-pointer transition-colors hover:border-orange-300"
                  style={{
                    backgroundImage: `url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='M6 8l4 4 4-4'/%3e%3c/svg%3e")`,
                    backgroundPosition: 'right 0.75rem center',
                    backgroundRepeat: 'no-repeat',
                    backgroundSize: '1.25rem 1.25rem',
                    paddingRight: '2.5rem',
                  }}
                >
                  <option value="">-- Pilih Kota --</option>
                  {zones.map(zone => (
                    <option key={zone.id} value={zone.id}>
                      {zone.name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-400 mt-1">Pesanan difilter berdasarkan kota ini</p>
              </div>
              <div className="flex gap-2 pt-2">
                <Button
                  variant="outline"
                  className="flex-1 min-h-[44px]"
                  onClick={() => setIsEditing(false)}
                >
                  Batal
                </Button>
                <Button
                  className="flex-1 min-h-[44px] bg-orange-600 hover:bg-orange-700 gap-1"
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                  Simpan
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <User className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Nama</p>
                  <p className="text-sm font-medium">{user?.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Email</p>
                  <p className="text-sm font-medium">{user?.email}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">No. WhatsApp</p>
                  <p className="text-sm font-medium">{user?.phone || 'Belum diatur'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Bike className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Kendaraan</p>
                  <p className="text-sm font-medium">
                    {profile?.vehicleType === 'motorcycle' ? 'Motor' : profile?.vehicleType || '-'}
                    {profile?.vehiclePlate ? ` - ${profile.vehiclePlate}` : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Star className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Rating</p>
                  <p className="text-sm font-medium">{profile?.rating ? profile.rating.toFixed(1) : 'Belum ada rating'}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <ShoppingBag className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Total Pesanan</p>
                  <p className="text-sm font-medium">{profile?.totalOrders ?? 0} pesanan</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Building2 className="h-5 w-5 text-gray-400" />
                <div>
                  <p className="text-xs text-gray-500">Zona / Kota</p>
                  {profile?.zoneCity?.name ? (
                    <p className="text-sm font-medium">{profile.zoneCity.name}</p>
                  ) : (
                    <p className="text-sm font-medium text-orange-500">Belum dipilih</p>
                  )}
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Info Card - WhatsApp notice */}
      {!user?.phone && (
        <Card className="border-amber-200 bg-amber-50/50">
          <CardContent className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <Phone className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="font-semibold text-sm text-amber-900">No. WhatsApp belum diatur</p>
                <p className="text-xs text-amber-700 mt-0.5">
                  Customer dan merchant tidak dapat menghubungi Anda via WhatsApp. Tap &quot;Edit Profil&quot; untuk menambahkan nomor WhatsApp.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Logout */}
      <Card>
        <CardContent className="p-3 sm:p-4">
          <Button
            variant="outline"
            className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 min-h-[44px]"
            onClick={logout}
          >
            <LogOut className="h-4 w-4" />
            Logout
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

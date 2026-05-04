'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { MapPicker } from '@/components/shared/map-picker';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { User, CustomerProfile, ZoneCity } from '@/lib/types';
import {
  ArrowLeft, User, Mail, Phone, MapPin, Edit2,
  Save, Loader2, LogOut, Building2, Navigation,
} from 'lucide-react';
import { toast } from 'sonner';

export function CustomerProfile() {
  const { user, navigate, logout, setCustomerZone } = useAppStore();
  const [profile, setProfile] = useState<CustomerProfile | null>(null);
  const [zones, setZones] = useState<ZoneCity[]>([]);
  const [loading, setLoading] = useState(true);

  // Edit state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editZoneCityId, setEditZoneCityId] = useState('');
  const [editLat, setEditLat] = useState<number | null>(null);
  const [editLng, setEditLng] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);

  // Map picker
  const [mapPickerOpen, setMapPickerOpen] = useState(false);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [profileData, zonesData] = await Promise.all([
          api.get<{ profile: CustomerProfile; user: User }>('/auth/me'),
          api.get<ZoneCity[]>('/zones').catch(() => []),
        ]);
        setProfile(profileData.profile);
        setZones((zonesData || []).filter((z: ZoneCity) => z.isActive));
        // Sync zone to global store
        if (profileData.profile?.zoneCityId && profileData.profile?.zoneCity?.name) {
          setCustomerZone(profileData.profile.zoneCityId, profileData.profile.zoneCity.name);
        }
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
    setEditAddress(profile?.address || '');
    setEditLat(profile?.latitude || null);
    setEditLng(profile?.longitude || null);
    setEditZoneCityId(profile?.zoneCityId || '');
    setIsEditing(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put('/auth/me', {
        name: editName,
        phone: editPhone,
        address: editAddress,
        latitude: editLat,
        longitude: editLng,
        zoneCityId: editZoneCityId || null,
      });
      // Refresh data
      const data = await api.get<{ profile: CustomerProfile; user: User }>('/auth/me');
      setProfile(data.profile);
      // Update user in store
      useAppStore.getState().login({ ...user!, name: editName, phone: editPhone }, useAppStore.getState().token!);
      // Update global zone store
      if (data.profile?.zoneCityId && data.profile?.zoneCity?.name) {
        setCustomerZone(data.profile.zoneCityId, data.profile.zoneCity.name);
      } else {
        setCustomerZone(null, null);
      }
      setIsEditing(false);
      toast.success('Profil berhasil diperbarui');
    } catch (err: any) {
      toast.error(err.message || 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  };

  const handleMapSelect = (data: { address: string; lat: number; lng: number }) => {
    setEditAddress(data.address);
    setEditLat(data.lat);
    setEditLng(data.lng);
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-4 space-y-4">
        <div className="flex items-center gap-3">
          <Skeleton className="h-10 w-10 rounded-full" />
          <Skeleton className="h-8 w-32" />
        </div>
        <Skeleton className="h-48 rounded-xl" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const hasLocation = editLat !== null && editLng !== null;

  return (
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4 sm:mb-6">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg sm:text-xl font-bold">Profil</h1>
        {!isEditing && (
          <Button variant="ghost" size="sm" className="ml-auto gap-1 text-orange-600 min-h-9" onClick={handleEdit}>
            <Edit2 className="h-4 w-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {/* User Info Card */}
        <Card>
          <CardContent className="p-4 sm:p-6">
            <div className="flex items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white text-2xl sm:text-3xl font-bold shadow-lg">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-gray-900">{user?.name}</h2>
                <Badge variant="outline" className="mt-1">{user?.role}</Badge>
              </div>
            </div>

            {isEditing ? (
              <div className="space-y-4">
                <div>
                  <Label className="text-sm font-medium">Nama</Label>
                  <Input
                    className="mt-1.5"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    placeholder="Nama lengkap"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium">Email</Label>
                  <Input
                    className="mt-1.5"
                    value={user?.email || ''}
                    disabled
                  />
                  <p className="text-xs text-gray-400 mt-1">Email tidak dapat diubah</p>
                </div>
                <div>
                  <Label className="text-sm font-medium">No. Telepon</Label>
                  <Input
                    className="mt-1.5"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="08xxxxxxxxxx"
                  />
                </div>

                {/* Alamat Titik Tujuan with Map Picker */}
                <div>
                  <Label className="text-sm font-medium flex items-center gap-1.5">
                    <Navigation className="h-3.5 w-3.5 text-orange-600" />
                    Alamat Titik Tujuan
                  </Label>
                  <div className="mt-1.5">
                    <Input
                      className="w-full"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      placeholder="Masukkan alamat tujuan..."
                    />
                    <div className="mt-2 flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 gap-2 h-11 sm:h-10 text-sm"
                        onClick={() => setMapPickerOpen(true)}
                      >
                        <MapPin className="h-4 w-4 text-orange-600" />
                        Pilih dari Peta
                      </Button>
                    </div>
                    {hasLocation && (
                      <div className="mt-2 p-3 bg-orange-50 rounded-lg border border-orange-100">
                        <div className="flex items-start gap-2">
                          <MapPin className="h-4 w-4 text-orange-600 mt-0.5 flex-shrink-0" />
                          <div className="flex-1 min-w-0">
                            <p className="text-xs text-gray-500">Lokasi dipilih</p>
                            <p className="text-sm text-gray-700 font-medium line-clamp-2 mt-0.5">{editAddress || 'Alamat tersimpan'}</p>
                            <p className="text-[11px] text-gray-400 mt-1 font-mono">
                              {editLat!.toFixed(6)}, {editLng!.toFixed(6)}
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Zone / Kota Dropdown */}
                <div>
                  <Label className="text-sm font-medium flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-orange-600" />
                    Kota / Zona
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
                  <p className="text-xs text-gray-400 mt-1">Merchant & pesanan difilter berdasarkan kota ini</p>
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="flex-1 min-h-11"
                    onClick={() => setIsEditing(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    className="flex-1 bg-orange-600 hover:bg-orange-700 gap-1 min-h-11"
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
                    <p className="text-xs text-gray-500">No. Telepon</p>
                    <p className="text-sm font-medium">{user?.phone || 'Belum diatur'}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Navigation className="h-5 w-5 text-gray-400" />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs text-gray-500">Alamat Titik Tujuan</p>
                    <p className="text-sm font-medium">{profile?.address || 'Belum diatur'}</p>
                    {profile?.latitude && profile?.longitude && (
                      <p className="text-xs text-gray-400 font-mono">
                        {profile.latitude.toFixed(6)}, {profile.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <Building2 className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Kota / Zona</p>
                    {profile?.zoneCity?.name ? (
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <p className="text-sm font-medium">{profile.zoneCity.name}</p>
                        <Badge variant="outline" className="text-[10px] bg-orange-50 border-orange-200 text-orange-700">
                          Aktif
                        </Badge>
                      </div>
                    ) : (
                      <p className="text-sm font-medium text-orange-500">Belum dipilih — tap Edit untuk mengatur</p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Logout */}
        <Card>
          <CardContent className="p-3 sm:p-4">
            <Button
              variant="outline"
              className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700 min-h-11"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Map Picker Dialog */}
      <MapPicker
        open={mapPickerOpen}
        onOpenChange={setMapPickerOpen}
        onSelect={handleMapSelect}
        initialLat={editLat}
        initialLng={editLng}
        initialAddress={editAddress}
        title="Pilih Titik Tujuan"
        subtitle="Klik pada peta atau cari alamat untuk memilih lokasi pengiriman"
      />
    </div>
  );
}

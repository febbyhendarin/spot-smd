'use client';

import { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { User, CustomerProfile, ZoneCity } from '@/lib/types';
import {
  ArrowLeft, User, Mail, Phone, MapPin, Edit2,
  Save, Loader2, LogOut, Building2,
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
  const [saving, setSaving] = useState(false);

  // Map dialog
  const [mapDialogOpen, setMapDialogOpen] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [mapSearching, setMapSearching] = useState(false);
  const [editLat, setEditLat] = useState<number | null>(null);
  const [editLng, setEditLng] = useState<number | null>(null);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      try {
        const [profileData, zonesData] = await Promise.all([
          api.get<{ profile: CustomerProfile; user: User }>('/auth/me'),
          api.get<{ zones: ZoneCity[] }>('/zones').catch(() => ({ zones: [] })),
        ]);
        setProfile(profileData.profile);
        setZones((zonesData.zones || []).filter(z => z.isActive));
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
      });
      // Refresh data
      const data = await api.get<{ profile: CustomerProfile; user: User }>('/auth/me');
      setProfile(data.profile);
      // Update user in store
      useAppStore.getState().login({ ...user!, name: editName, phone: editPhone }, useAppStore.getState().token!);
      setIsEditing(false);
      toast.success('Profil berhasil diperbarui');
    } catch (err: any) {
      toast.error(err.message || 'Gagal memperbarui profil');
    } finally {
      setSaving(false);
    }
  };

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
    setEditAddress(result.display_name);
    setEditLat(parseFloat(result.lat));
    setEditLng(parseFloat(result.lon));
    setMapDialogOpen(false);
    setMapSearchQuery('');
    setMapSearchResults([]);
  };

  const handleChangeZone = async (zoneCityId: string) => {
    try {
      await api.put('/auth/me', { zoneCityId });
      const data = await api.get<{ profile: CustomerProfile }>('/auth/me');
      setProfile(data.profile);
      // Update global store so Home/Search/Navbar reflect the new city immediately
      if (data.profile?.zoneCityId && data.profile?.zoneCity?.name) {
        setCustomerZone(data.profile.zoneCityId, data.profile.zoneCity.name);
      }
      toast.success('Kota berhasil diubah');
    } catch {
      toast.error('Gagal mengubah kota');
    }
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

  return (
    <div className="max-w-4xl mx-auto px-4 py-4 pb-8">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Profil</h1>
        {!isEditing && (
          <Button variant="ghost" size="sm" className="ml-auto gap-1 text-blue-600" onClick={handleEdit}>
            <Edit2 className="h-4 w-4" />
            Edit
          </Button>
        )}
      </div>

      <div className="space-y-4">
        {/* User Info Card */}
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white text-3xl font-bold shadow-lg">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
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
                <div>
                  <Label className="text-sm font-medium">Alamat</Label>
                  <div className="mt-1.5 flex gap-2">
                    <Input
                      className="flex-1"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      placeholder="Masukkan alamat..."
                    />
                    <Dialog open={mapDialogOpen} onOpenChange={setMapDialogOpen}>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="icon" className="flex-shrink-0">
                          <MapPin className="h-4 w-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-md">
                        <DialogHeader>
                          <DialogTitle>Pilih Alamat dari Peta</DialogTitle>
                        </DialogHeader>
                        <div className="space-y-3">
                          <div className="flex gap-2">
                            <Input
                              placeholder="Cari alamat..."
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
                          {editLat && editLng && (
                            <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                              <p className="text-sm text-green-700 font-medium">📍 Alamat dipilih</p>
                              <p className="text-xs text-green-600 mt-1">Lat: {editLat.toFixed(6)}, Lng: {editLng.toFixed(6)}</p>
                            </div>
                          )}
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <Label className="text-xs">Latitude</Label>
                              <Input
                                type="number" step="any"
                                value={editLat ?? ''}
                                onChange={(e) => setEditLat(e.target.value ? parseFloat(e.target.value) : null)}
                              />
                            </div>
                            <div>
                              <Label className="text-xs">Longitude</Label>
                              <Input
                                type="number" step="any"
                                value={editLng ?? ''}
                                onChange={(e) => setEditLng(e.target.value ? parseFloat(e.target.value) : null)}
                              />
                            </div>
                          </div>
                        </div>
                      </DialogContent>
                    </Dialog>
                  </div>
                  {editLat && editLng && (
                    <p className="text-xs text-gray-400 mt-1">📍 {editLat.toFixed(6)}, {editLng.toFixed(6)}</p>
                  )}
                </div>
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    className="flex-1"
                    onClick={() => setIsEditing(false)}
                  >
                    Batal
                  </Button>
                  <Button
                    className="flex-1 bg-blue-600 hover:bg-blue-700 gap-1"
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
                  <MapPin className="h-5 w-5 text-gray-400" />
                  <div>
                    <p className="text-xs text-gray-500">Alamat</p>
                    <p className="text-sm font-medium">{profile?.address || 'Belum diatur'}</p>
                    {profile?.latitude && profile?.longitude && (
                      <p className="text-xs text-gray-400">
                        {profile.latitude.toFixed(6)}, {profile.longitude.toFixed(6)}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Zone / City Dropdown */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="h-5 w-5 text-blue-600" />
              Kota / Zona
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-3 mb-4">
              <MapPin className="h-5 w-5 text-blue-600" />
              <div>
                <p className="text-sm font-bold">{profile?.zoneCity?.name || 'Belum dipilih'}</p>
                <p className="text-xs text-gray-500">Kota pengiriman Anda — merchant & pesanan difilter berdasarkan kota ini</p>
              </div>
            </div>
            {zones.length > 0 && (
              <div className="space-y-2">
                <Label className="text-xs text-gray-500 uppercase font-medium">Pilih Kota</Label>
                <select
                  value={profile?.zoneCityId || ''}
                  onChange={(e) => {
                    if (e.target.value) handleChangeZone(e.target.value);
                  }}
                  className="w-full h-11 rounded-lg border border-gray-300 bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 appearance-none cursor-pointer transition-colors hover:border-blue-300"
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
                {profile?.zoneCityId && (
                  <p className="text-xs text-blue-600 mt-1.5 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Merchant dan pesanan akan difilter ke <strong>{profile.zoneCity.name}</strong>
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Logout */}
        <Card>
          <CardContent className="p-4">
            <Button
              variant="outline"
              className="w-full gap-2 text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700"
              onClick={logout}
            >
              <LogOut className="h-4 w-4" />
              Logout
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

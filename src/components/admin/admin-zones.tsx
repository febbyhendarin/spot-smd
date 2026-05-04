'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { MapPin, Plus, Trash2, Edit2, Map, Search, Navigation, RefreshCw, Building2, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

interface Kecamatan {
  id: string;
  name: string;
  cityId: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
}

interface ZoneCity {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  isActive: boolean;
  kecamatan: Kecamatan[];
}

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

export function AdminZones() {
  const [cities, setCities] = useState<ZoneCity[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [expandedCityId, setExpandedCityId] = useState<string | null>(null);

  // Add City Dialog
  const [addCityOpen, setAddCityOpen] = useState(false);
  const [cityName, setCityName] = useState('');
  const [cityLat, setCityLat] = useState('');
  const [cityLng, setCityLng] = useState('');
  const [saving, setSaving] = useState(false);

  // Add Kecamatan Dialog
  const [addKecOpen, setAddKecOpen] = useState(false);
  const [selectedCityId, setSelectedCityId] = useState<string | null>(null);
  const [selectedCityName, setSelectedCityName] = useState('');
  const [kecName, setKecName] = useState('');
  const [kecLat, setKecLat] = useState('');
  const [kecLng, setKecLng] = useState('');
  const [savingKec, setSavingKec] = useState(false);

  // Map Picker Dialog
  const [mapPickerOpen, setMapPickerOpen] = useState(false);
  const [mapSearchQuery, setMapSearchQuery] = useState('');
  const [mapSearchResults, setMapSearchResults] = useState<NominatimResult[]>([]);
  const [mapSearchLoading, setMapSearchLoading] = useState(false);
  const [pickedLat, setPickedLat] = useState('');
  const [pickedLng, setPickedLng] = useState('');
  const [pickedAddress, setPickedAddress] = useState('');
  const [onPickCallback, setOnPickCallback] = useState<((lat: string, lng: string) => void) | null>(null);

  // Edit City Dialog
  const [editCityOpen, setEditCityOpen] = useState(false);
  const [editCityData, setEditCityData] = useState<ZoneCity | null>(null);
  const [editName, setEditName] = useState('');
  const [editLat, setEditLat] = useState('');
  const [editLng, setEditLng] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const fetchZones = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.get<ZoneCity[]>('/zones');
      setCities(result);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat zona');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  // Filtered cities
  const filteredCities = cities.filter(c =>
    c.name.toLowerCase().includes(searchInput.toLowerCase()) ||
    c.kecamatan.some(k => k.name.toLowerCase().includes(searchInput.toLowerCase()))
  );

  // Map search (Nominatim)
  const handleMapSearch = async () => {
    if (!mapSearchQuery.trim()) return;
    setMapSearchLoading(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(mapSearchQuery)}&countrycodes=id&limit=5`, {
        headers: { 'Accept-Language': 'id' },
      });
      const data = await res.json();
      setMapSearchResults(data);
    } catch {
      toast.error('Gagal mencari lokasi');
    } finally {
      setMapSearchLoading(false);
    }
  };

  const selectMapResult = (result: NominatimResult) => {
    setPickedLat(result.lat);
    setPickedLng(result.lon);
    setPickedAddress(result.display_name);
    setMapSearchResults([]);
    setMapSearchQuery('');
  };

  const confirmMapPick = () => {
    if (pickedLat && pickedLng && onPickCallback) {
      onPickCallback(pickedLat, pickedLng);
      setMapPickerOpen(false);
      resetMapPicker();
    }
  };

  const resetMapPicker = () => {
    setPickedLat('');
    setPickedLng('');
    setPickedAddress('');
    setMapSearchQuery('');
    setMapSearchResults([]);
    setOnPickCallback(null);
  };

  const openMapPicker = (callback: (lat: string, lng: string) => void) => {
    setOnPickCallback(() => callback);
    setMapPickerOpen(true);
  };

  // Add city
  const handleAddCity = async () => {
    if (!cityName.trim()) { toast.error('Nama kota wajib diisi'); return; }
    if (!cityLat || !cityLng) { toast.error('Koordinat wajib diisi'); return; }
    setSaving(true);
    try {
      await api.post('/zones/create', { name: cityName, latitude: parseFloat(cityLat), longitude: parseFloat(cityLng) });
      toast.success(`Kota "${cityName}" berhasil ditambahkan`);
      setAddCityOpen(false);
      setCityName('');
      setCityLat('');
      setCityLng('');
      fetchZones();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambahkan kota');
    } finally {
      setSaving(false);
    }
  };

  // Add kecamatan
  const handleAddKec = async () => {
    if (!kecName.trim()) { toast.error('Nama kecamatan wajib diisi'); return; }
    if (!kecLat || !kecLng) { toast.error('Koordinat wajib diisi'); return; }
    if (!selectedCityId) return;
    setSavingKec(true);
    try {
      await api.post('/zones/kecamatan/create', {
        name: kecName,
        cityId: selectedCityId,
        latitude: parseFloat(kecLat),
        longitude: parseFloat(kecLng),
      });
      toast.success(`Kecamatan "${kecName}" berhasil ditambahkan`);
      setAddKecOpen(false);
      setKecName('');
      setKecLat('');
      setKecLng('');
      fetchZones();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menambahkan kecamatan');
    } finally {
      setSavingKec(false);
    }
  };

  // Soft delete city
  const handleDeleteCity = async (city: ZoneCity) => {
    if (!confirm(`Yakin ingin menonaktifkan kota "${city.name}"?`)) return;
    try {
      await api.delete(`/zones/${city.id}`);
      toast.success(`Kota "${city.name}" berhasil dinonaktifkan`);
      fetchZones();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal menonaktifkan kota');
    }
  };

  // Edit city
  const openEditCity = (city: ZoneCity) => {
    setEditCityData(city);
    setEditName(city.name);
    setEditLat(String(city.latitude));
    setEditLng(String(city.longitude));
    setEditCityOpen(true);
  };

  const handleEditCity = async () => {
    if (!editCityData) return;
    setSavingEdit(true);
    try {
      await api.put(`/zones/${editCityData.id}`, {
        name: editName,
        latitude: parseFloat(editLat),
        longitude: parseFloat(editLng),
        isActive: editCityData.isActive,
      });
      toast.success('Kota berhasil diperbarui');
      setEditCityOpen(false);
      fetchZones();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memperbarui kota');
    } finally {
      setSavingEdit(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Zona Lokasi</h1>
          <p className="text-sm text-muted-foreground mt-1">Kelola kota dan kecamatan untuk area layanan</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={fetchZones}>
            <RefreshCw className="h-4 w-4 mr-1" /> Refresh
          </Button>
          <Button size="sm" onClick={() => setAddCityOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Tambah Kota
          </Button>
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          placeholder="Cari kota atau kecamatan..."
          value={searchInput}
          onChange={e => setSearchInput(e.target.value)}
          className="pl-9"
        />
      </div>

      {/* Cities */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-5 w-32 mb-2" /><Skeleton className="h-4 w-48 mb-3" /><Skeleton className="h-3 w-24" /></CardContent></Card>
          ))}
        </div>
      ) : filteredCities.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="p-12 text-center">
            <MapPin className="h-12 w-12 mx-auto mb-3 text-muted-foreground opacity-50" />
            <p className="text-lg font-medium text-muted-foreground">Belum ada zona</p>
            <p className="text-sm text-muted-foreground mt-1">Tambahkan kota untuk memulai</p>
            <Button className="mt-4" onClick={() => setAddCityOpen(true)}>
              <Plus className="h-4 w-4 mr-1" /> Tambah Kota
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredCities.map(city => (
            <Card key={city.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="bg-orange-50 p-2 rounded-lg">
                      <Building2 className="h-5 w-5 text-orange-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold">{city.name}</h3>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                        <Navigation className="h-3 w-3" />
                        {city.latitude.toFixed(4)}, {city.longitude.toFixed(4)}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0" onClick={() => openEditCity(city)}>
                      <Edit2 className="h-3.5 w-3.5" />
                    </Button>
                    <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-red-500" onClick={() => handleDeleteCity(city)}>
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center gap-2 mb-3">
                  <Badge variant="outline" className="text-xs">
                    {city.kecamatan.length} kecamatan
                  </Badge>
                  <Badge variant={city.isActive ? 'default' : 'secondary'} className="text-xs">
                    {city.isActive ? 'Aktif' : 'Nonaktif'}
                  </Badge>
                </div>

                {/* Kecamatan toggle */}
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-between text-xs h-8"
                  onClick={() => setExpandedCityId(prev => (prev === city.id ? null : city.id))}
                >
                  <span>Lihat Kecamatan</span>
                  {expandedCityId === city.id ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
                </Button>

                {expandedCityId === city.id && (
                  <div className="mt-2 border-t pt-2 space-y-1">
                    {city.kecamatan.length === 0 ? (
                      <p className="text-xs text-muted-foreground text-center py-2">Belum ada kecamatan</p>
                    ) : (
                      city.kecamatan.map(kec => (
                        <div key={kec.id} className="flex items-center justify-between py-1 px-2 rounded hover:bg-gray-50">
                          <div className="flex items-center gap-2">
                            <MapPin className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm">{kec.name}</span>
                          </div>
                          <span className="text-[10px] text-muted-foreground">{kec.latitude.toFixed(4)}, {kec.longitude.toFixed(4)}</span>
                        </div>
                      ))
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full mt-2 text-xs h-7"
                      onClick={() => {
                        setSelectedCityId(city.id);
                        setSelectedCityName(city.name);
                        setAddKecOpen(true);
                      }}
                    >
                      <Plus className="h-3 w-3 mr-1" /> Tambah Kecamatan
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add City Dialog */}
      <Dialog open={addCityOpen} onOpenChange={setAddCityOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Kota Baru</DialogTitle>
            <DialogDescription>Tambahkan kota baru ke area layanan SPOT</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nama Kota</Label>
              <Input placeholder="Contoh: Samarinda" value={cityName} onChange={e => setCityName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Latitude</Label>
                <Input type="number" step="any" placeholder="-0.4948" value={cityLat} onChange={e => setCityLat(e.target.value)} />
              </div>
              <div>
                <Label>Longitude</Label>
                <Input type="number" step="any" placeholder="117.1436" value={cityLng} onChange={e => setCityLng(e.target.value)} />
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => openMapPicker((lat, lng) => { setCityLat(lat); setCityLng(lng); })}
            >
              <Map className="h-4 w-4 mr-2" /> Pilih dari Peta
            </Button>
            {cityLat && cityLng && (
              <div className="bg-orange-50 p-3 rounded-lg text-sm">
                <p className="text-muted-foreground">Koordinat dipilih:</p>
                <p className="font-mono font-medium">{cityLat}, {cityLng}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddCityOpen(false)}>Batal</Button>
            <Button onClick={handleAddCity} disabled={saving}>
              {saving ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" /> Menyimpan...</> : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Kecamatan Dialog */}
      <Dialog open={addKecOpen} onOpenChange={setAddKecOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Tambah Kecamatan</DialogTitle>
            <DialogDescription>Tambahkan kecamatan di kota {selectedCityName}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nama Kecamatan</Label>
              <Input placeholder="Contoh: Samarinda Utara" value={kecName} onChange={e => setKecName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Latitude</Label>
                <Input type="number" step="any" placeholder="-0.5000" value={kecLat} onChange={e => setKecLat(e.target.value)} />
              </div>
              <div>
                <Label>Longitude</Label>
                <Input type="number" step="any" placeholder="117.1500" value={kecLng} onChange={e => setKecLng(e.target.value)} />
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => openMapPicker((lat, lng) => { setKecLat(lat); setKecLng(lng); })}
            >
              <Map className="h-4 w-4 mr-2" /> Pilih dari Peta
            </Button>
            {kecLat && kecLng && (
              <div className="bg-orange-50 p-3 rounded-lg text-sm">
                <p className="text-muted-foreground">Koordinat dipilih:</p>
                <p className="font-mono font-medium">{kecLat}, {kecLng}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddKecOpen(false)}>Batal</Button>
            <Button onClick={handleAddKec} disabled={savingKec}>
              {savingKec ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" /> Menyimpan...</> : 'Simpan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit City Dialog */}
      <Dialog open={editCityOpen} onOpenChange={setEditCityOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Kota</DialogTitle>
            <DialogDescription>Ubah data kota {editCityData?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nama Kota</Label>
              <Input value={editName} onChange={e => setEditName(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Latitude</Label>
                <Input type="number" step="any" value={editLat} onChange={e => setEditLat(e.target.value)} />
              </div>
              <div>
                <Label>Longitude</Label>
                <Input type="number" step="any" value={editLng} onChange={e => setEditLng(e.target.value)} />
              </div>
            </div>
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => openMapPicker((lat, lng) => { setEditLat(lat); setEditLng(lng); })}
            >
              <Map className="h-4 w-4 mr-2" /> Pilih dari Peta
            </Button>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCityOpen(false)}>Batal</Button>
            <Button onClick={handleEditCity} disabled={savingEdit}>
              {savingEdit ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" /> Menyimpan...</> : 'Simpan Perubahan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Map Picker Dialog */}
      <Dialog open={mapPickerOpen} onOpenChange={(open) => { if (!open) { setMapPickerOpen(false); resetMapPicker(); } }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Pilih Lokasi dari Peta</DialogTitle>
            <DialogDescription>Cari alamat untuk mendapatkan koordinat</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <form onSubmit={(e) => { e.preventDefault(); handleMapSearch(); }} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari alamat... (contoh: Jl. Ahmad Yani, Samarinda)"
                  value={mapSearchQuery}
                  onChange={e => setMapSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit" disabled={mapSearchLoading} size="sm">
                {mapSearchLoading ? <RefreshCw className="h-4 w-4 animate-spin" /> : 'Cari'}
              </Button>
            </form>

            {/* Search Results */}
            {mapSearchResults.length > 0 && (
              <div className="border rounded-lg max-h-48 overflow-y-auto">
                {mapSearchResults.map(result => (
                  <button
                    key={result.place_id}
                    className="w-full text-left px-3 py-2.5 hover:bg-orange-50 border-b last:border-b-0 transition-colors"
                    onClick={() => selectMapResult(result)}
                  >
                    <p className="text-sm font-medium">{result.display_name.split(',').slice(0, 3).join(',')}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{result.lat}, {result.lon}</p>
                  </button>
                ))}
              </div>
            )}

            {/* Picked Location */}
            {pickedLat && pickedLng && (
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 space-y-2">
                <p className="text-sm font-medium text-emerald-800 flex items-center gap-1">
                  <MapPin className="h-4 w-4" /> Lokasi Terpilih
                </p>
                <p className="text-sm text-emerald-700">{pickedAddress}</p>
                <p className="font-mono text-sm font-semibold text-emerald-900">{pickedLat}, {pickedLng}</p>
              </div>
            )}

            {/* Map embed preview */}
            {pickedLat && pickedLng && (
              <div className="border rounded-lg overflow-hidden">
                <iframe
                  width="100%"
                  height="200"
                  style={{ border: 0 }}
                  loading="lazy"
                  src={`https://www.openstreetmap.org/export/embed.html?bbox=${parseFloat(pickedLng) - 0.01},${parseFloat(pickedLat) - 0.01},${parseFloat(pickedLng) + 0.01},${parseFloat(pickedLat) + 0.01}&layer=mapnik&marker=${pickedLat},${pickedLng}`}
                />
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setMapPickerOpen(false); resetMapPicker(); }}>Batal</Button>
            <Button onClick={confirmMapPick} disabled={!pickedLat || !pickedLng}>
              Gunakan Lokasi Ini
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

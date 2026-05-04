'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MapPin, Search, Loader2, Navigation, Check } from 'lucide-react';
import { toast } from 'sonner';

interface MapPickerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (data: { address: string; lat: number; lng: number }) => void;
  initialLat?: number | null;
  initialLng?: number | null;
  initialAddress?: string | null;
  title?: string;
  subtitle?: string;
}

const INDONESIA_CENTER: [number, number] = [-2.5, 118.0];
const DEFAULT_ZOOM = 12;
const ZONE_CENTERS: Record<string, { lat: number; lng: number }> = {
  Samarinda: { lat: -0.4948, lng: 117.1436 },
  Balikpapan: { lat: -1.2379, lng: 116.8529 },
  Tenggarong: { lat: -0.3828, lng: 116.6603 },
  Bandung: { lat: -6.9175, lng: 107.6191 },
};

export function MapPicker({
  open,
  onOpenChange,
  onSelect,
  initialLat,
  initialLng,
  initialAddress,
  title = 'Pilih Lokasi di Peta',
  subtitle = 'Klik pada peta atau cari alamat untuk memilih titik',
}: MapPickerProps) {
  const [mapReady, setMapReady] = useState(false);
  const [markerLat, setMarkerLat] = useState<number | null>(initialLat ?? null);
  const [markerLng, setMarkerLng] = useState<number | null>(initialLng ?? null);
  const [markerAddress, setMarkerAddress] = useState<string>(initialAddress || '');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [reverseGeocoding, setReverseGeocoding] = useState(false);
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);

  // Initialize Leaflet map when dialog opens
  useEffect(() => {
    if (!open || !mapRef.current) return;

    let cancelled = false;

    const initMap = async () => {
      // Dynamic imports to avoid SSR issues
      const L = (await import('leaflet')).default;

      // Fix marker icon
      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
        iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
        shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
      });

      if (cancelled || !mapRef.current) return;

      // Remove existing map if any
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Determine initial center
      let center: [number, number] = INDONESIA_CENTER;
      let zoom = DEFAULT_ZOOM;

      if (initialLat && initialLng) {
        center = [initialLat, initialLng];
        zoom = 16;
      } else {
        // Try to find closest zone
        try {
          const savedZone = localStorage.getItem('spot-app-store');
          if (savedZone) {
            const parsed = JSON.parse(savedZone);
            const zoneName = parsed.state?.customerZoneCityName;
            if (zoneName && ZONE_CENTERS[zoneName]) {
              center = [ZONE_CENTERS[zoneName].lat, ZONE_CENTERS[zoneName].lng];
            }
          }
        } catch {}
      }

      const map = L.map(mapRef.current).setView(center, zoom);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map);

      // Add marker if initial position exists
      if (initialLat && initialLng) {
        markerRef.current = L.marker([initialLat, initialLng], {
          draggable: true,
        }).addTo(map);

        markerRef.current.on('dragend', async () => {
          const pos = markerRef.current!.getLatLng();
          setMarkerLat(pos.lat);
          setMarkerLng(pos.lng);
          await reverseGeocode(pos.lat, pos.lng);
        });
      }

      // Click on map to place/move marker
      map.on('click', async (e: any) => {
        const { lat, lng } = e.latlng;

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          const customIcon = L.divIcon({
            className: 'custom-marker',
            html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
              <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 26 16 26s16-14 16-26C32 7.163 24.837 0 16 0z" fill="#2563EB"/>
                <circle cx="16" cy="16" r="7" fill="white"/>
              </svg>
            </div>`,
            iconSize: [32, 42],
            iconAnchor: [16, 42],
          });
          markerRef.current = L.marker([lat, lng], {
            draggable: true,
            icon: customIcon,
          }).addTo(map);

          markerRef.current.on('dragend', async () => {
            const pos = markerRef.current!.getLatLng();
            setMarkerLat(pos.lat);
            setMarkerLng(pos.lng);
            await reverseGeocode(pos.lat, pos.lng);
          });
        }

        setMarkerLat(lat);
        setMarkerLng(lng);
        await reverseGeocode(lat, lng);
      });

      mapInstanceRef.current = map;

      // Fix dialog overlay z-index for Leaflet
      setTimeout(() => {
        map.invalidateSize();
      }, 300);
    };

    initMap().then(() => {
      if (!cancelled) setMapReady(true);
    });

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
      setMapReady(false);
    };
  }, [open]);

  // Sync initial values when props change
  useEffect(() => {
    if (open) {
      setMarkerLat(initialLat ?? null);
      setMarkerLng(initialLng ?? null);
      setMarkerAddress(initialAddress || '');
      setSearchQuery('');
      setSearchResults([]);
    }
  }, [open, initialLat, initialLng, initialAddress]);

  const reverseGeocode = async (lat: number, lng: number) => {
    setReverseGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await res.json();
      if (data.display_name) {
        setMarkerAddress(data.display_name);
      }
    } catch {
      setMarkerAddress(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
    } finally {
      setReverseGeocoding(false);
    }
  };

  const searchAddress = useCallback(async (query: string) => {
    if (!query.trim()) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=id&limit=5&addressdetails=1`
      );
      const data = await res.json();
      setSearchResults(data || []);
    } catch {
      toast.error('Gagal mencari alamat');
    } finally {
      setSearching(false);
    }
  }, []);

  const selectSearchResult = (result: { display_name: string; lat: string; lon: string }) => {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    setMarkerLat(lat);
    setMarkerLng(lng);
    setMarkerAddress(result.display_name);
    setSearchResults([]);

    // Move map and update marker
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([lat, lng], 16);
      if (markerRef.current) {
        markerRef.current.setLatLng([lat, lng]);
      } else {
        import('leaflet').then((L) => {
          const customIcon = L.default.divIcon({
            className: 'custom-marker',
            html: `<div style="width:32px;height:32px;display:flex;align-items:center;justify-content:center;">
              <svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M16 0C7.163 0 0 7.163 0 16c0 12 16 26 16 26s16-14 16-26C32 7.163 24.837 0 16 0z" fill="#2563EB"/>
                <circle cx="16" cy="16" r="7" fill="white"/>
              </svg>
            </div>`,
            iconSize: [32, 42],
            iconAnchor: [16, 42],
          });
          markerRef.current = L.default.marker([lat, lng], {
            draggable: true,
            icon: customIcon,
          }).addTo(mapInstanceRef.current);
        });
      }
    }
  };

  const handleLocateMe = () => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setMarkerLat(latitude);
          setMarkerLng(longitude);
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([latitude, longitude], 16);
            if (markerRef.current) {
              markerRef.current.setLatLng([latitude, longitude]);
            }
          }
          reverseGeocode(latitude, longitude);
        },
        () => {
          toast.error('Tidak dapat mengakses lokasi Anda');
        }
      );
    }
  };

  const handleConfirm = () => {
    if (markerLat === null || markerLng === null) {
      toast.error('Pilih lokasi di peta terlebih dahulu');
      return;
    }
    onSelect({
      address: markerAddress || `${markerLat.toFixed(6)}, ${markerLng.toFixed(6)}`,
      lat: markerLat,
      lng: markerLng,
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col p-0 overflow-hidden">
        <DialogHeader className="px-5 pt-5 pb-2">
          <DialogTitle className="text-lg font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            {title}
          </DialogTitle>
          <p className="text-sm text-gray-500">{subtitle}</p>
        </DialogHeader>

        {/* Search bar */}
        <div className="px-5 pb-2 space-y-2">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Cari alamat (cth: Jl. Sudirman Samarinda)..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && searchAddress(searchQuery)}
                className="pl-9"
              />
            </div>
            <Button
              onClick={() => searchAddress(searchQuery)}
              disabled={searching}
              variant="outline"
              size="sm"
              className="px-3"
            >
              {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cari'}
            </Button>
            <Button onClick={handleLocateMe} variant="outline" size="icon" className="flex-shrink-0" title="Lokasi Saya">
              <Navigation className="h-4 w-4" />
            </Button>
          </div>

          {/* Search results */}
          {searchResults.length > 0 && (
            <ScrollArea className="max-h-40 rounded-lg border">
              <div className="divide-y">
                {searchResults.map((result, idx) => (
                  <button
                    key={idx}
                    className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors"
                    onClick={() => selectSearchResult(result)}
                  >
                    <p className="text-sm text-gray-800 line-clamp-2">{result.display_name}</p>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        {/* Map */}
        <div className="relative flex-1 min-h-[300px]">
          <div
            ref={mapRef}
            className="w-full h-full absolute inset-0"
            style={{ minHeight: '300px' }}
          />
          {/* Location info overlay */}
          {reverseGeocoding && (
            <div className="absolute bottom-3 left-3 right-3 z-[1000] bg-white/95 backdrop-blur-sm rounded-lg border border-gray-200 p-3 shadow-lg">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
                <span className="text-sm text-gray-600">Mencari alamat...</span>
              </div>
            </div>
          )}
          {!reverseGeocoding && markerLat !== null && markerLng !== null && markerAddress && (
            <div className="absolute bottom-3 left-3 right-3 z-[1000] bg-white/95 backdrop-blur-sm rounded-lg border border-gray-200 p-3 shadow-lg">
              <div className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
                <p className="text-sm text-gray-700 line-clamp-2">{markerAddress}</p>
              </div>
            </div>
          )}
          {markerLat === null && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1000] bg-blue-600 text-white rounded-full px-4 py-2 shadow-lg text-sm font-medium">
              👆 Tap pada peta untuk memilih lokasi
            </div>
          )}
        </div>

        {/* Coordinates display */}
        {markerLat !== null && markerLng !== null && (
          <div className="px-5 py-2 bg-gray-50 border-t">
            <div className="flex items-center justify-between">
              <div className="flex gap-4">
                <div>
                  <Label className="text-[10px] uppercase text-gray-400">Latitude</Label>
                  <p className="text-xs font-mono font-medium">{markerLat.toFixed(6)}</p>
                </div>
                <div>
                  <Label className="text-[10px] uppercase text-gray-400">Longitude</Label>
                  <p className="text-xs font-mono font-medium">{markerLng.toFixed(6)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Action buttons */}
        <div className="px-5 pb-5 pt-2 flex gap-2">
          <Button
            variant="outline"
            className="flex-1"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            className="flex-1 bg-blue-600 hover:bg-blue-700 gap-1.5"
            onClick={handleConfirm}
            disabled={markerLat === null || markerLng === null}
          >
            <Check className="h-4 w-4" />
            Pilih Lokasi
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

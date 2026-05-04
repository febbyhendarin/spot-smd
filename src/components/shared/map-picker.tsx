'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ScrollArea } from '@/components/ui/scroll-area';
import { MapPin, Search, Loader2, Navigation, Check, X } from 'lucide-react';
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
const DEFAULT_ZOOM = 13;
const ZONE_CENTERS: Record<string, { lat: number; lng: number }> = {
  Samarinda: { lat: -0.4948, lng: 117.1436 },
  Balikpapan: { lat: -1.2379, lng: 116.8529 },
  Tenggarong: { lat: -0.3828, lng: 116.6603 },
  Bandung: { lat: -6.9175, lng: 107.6191 },
};

const BLUE_MARKER_SVG = `<svg width="36" height="46" viewBox="0 0 36 46" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M18 0C8.06 0 0 8.06 0 18c0 13.5 18 28 18 28s18-14.5 18-28C36 8.06 27.94 0 18 0z" fill="#2563EB" stroke="#1d4ed8" stroke-width="1"/>
  <circle cx="18" cy="18" r="8" fill="white"/>
  <circle cx="18" cy="18" r="4" fill="#2563EB"/>
</svg>`;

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
  const [markerLat, setMarkerLat] = useState<number | null>(null);
  const [markerLng, setMarkerLng] = useState<number | null>(null);
  const [markerAddress, setMarkerAddress] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ display_name: string; lat: string; lon: string }>>([]);
  const [searching, setSearching] = useState(false);
  const [reverseGeocoding, setReverseGeocoding] = useState(false);
  const [mapLoaded, setMapLoaded] = useState(false);

  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);

  // Reset state when opening
  useEffect(() => {
    if (open) {
      setMarkerLat(initialLat ?? null);
      setMarkerLng(initialLng ?? null);
      setMarkerAddress(initialAddress || '');
      setSearchQuery('');
      setSearchResults([]);
      setMapLoaded(false);
    }
  }, [open, initialLat, initialLng, initialAddress]);

  // Initialize map after DOM is ready
  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    let L: any = null;

    const init = async () => {
      // Wait for DOM to be fully painted
      await new Promise(r => setTimeout(r, 100));

      if (cancelled || !mapContainerRef.current) return;

      // Dynamic import
      L = (await import('leaflet')).default;
      leafletRef.current = L;

      if (cancelled || !mapContainerRef.current) return;

      // Cleanup previous instance
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }

      // Determine center
      let center: [number, number] = INDONESIA_CENTER;
      let zoom = DEFAULT_ZOOM;

      if (initialLat && initialLng) {
        center = [initialLat, initialLng];
        zoom = 16;
      } else {
        try {
          const saved = localStorage.getItem('spot-app-store');
          if (saved) {
            const parsed = JSON.parse(saved);
            const zoneName = parsed.state?.customerZoneCityName;
            if (zoneName && ZONE_CENTERS[zoneName]) {
              center = [ZONE_CENTERS[zoneName].lat, ZONE_CENTERS[zoneName].lng];
            }
          }
        } catch {}
      }

      const container = mapContainerRef.current;
      // Force explicit dimensions
      const rect = container.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) {
        container.style.width = '100%';
        container.style.height = '100%';
      }

      const map = L.map(container, {
        center,
        zoom,
        zoomControl: false,
      });

      // Zoom control top-right
      L.control.zoom({ position: 'topright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      // Create blue marker icon
      const blueIcon = L.divIcon({
        className: '',
        html: BLUE_MARKER_SVG,
        iconSize: [36, 46],
        iconAnchor: [18, 46],
      });

      // Add initial marker if coordinates exist
      if (initialLat && initialLng) {
        markerRef.current = L.marker([initialLat, initialLng], {
          draggable: true,
          icon: blueIcon,
        }).addTo(map);

        markerRef.current.on('dragend', () => {
          const pos = markerRef.current!.getLatLng();
          setMarkerLat(pos.lat);
          setMarkerLng(pos.lng);
          doReverseGeocode(pos.lat, pos.lng);
        });
      }

      // Click to place marker
      map.on('click', (e: any) => {
        const { lat, lng } = e.latlng;
        setMarkerLat(lat);
        setMarkerLng(lng);

        if (markerRef.current) {
          markerRef.current.setLatLng([lat, lng]);
        } else {
          markerRef.current = L.marker([lat, lng], {
            draggable: true,
            icon: blueIcon,
          }).addTo(map);
          markerRef.current.on('dragend', () => {
            const pos = markerRef.current!.getLatLng();
            setMarkerLat(pos.lat);
            setMarkerLng(pos.lng);
            doReverseGeocode(pos.lat, pos.lng);
          });
        }
        doReverseGeocode(lat, lng);
      });

      mapInstanceRef.current = map;
      setMapLoaded(true);

      // Final invalidate after everything settles
      setTimeout(() => map.invalidateSize(), 200);
    };

    init();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
        markerRef.current = null;
      }
    };
  }, [open]);

  const doReverseGeocode = async (lat: number, lng: number) => {
    setReverseGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`
      );
      const data = await res.json();
      if (data.display_name) setMarkerAddress(data.display_name);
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

  const moveToLocation = (lat: number, lng: number, address: string) => {
    setMarkerLat(lat);
    setMarkerLng(lng);
    setMarkerAddress(address);
    setSearchResults([]);

    if (!mapInstanceRef.current || !leafletRef.current) return;
    const L = leafletRef.current;
    const map = mapInstanceRef.current;

    map.setView([lat, lng], 16);

    const blueIcon = L.divIcon({
      className: '',
      html: BLUE_MARKER_SVG,
      iconSize: [36, 46],
      iconAnchor: [18, 46],
    });

    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    } else {
      markerRef.current = L.marker([lat, lng], {
        draggable: true,
        icon: blueIcon,
      }).addTo(map);
      markerRef.current.on('dragend', () => {
        const pos = markerRef.current!.getLatLng();
        setMarkerLat(pos.lat);
        setMarkerLng(pos.lng);
        doReverseGeocode(pos.lat, pos.lng);
      });
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      toast.error('GPS tidak tersedia di browser ini');
      return;
    }
    toast.info('Mencari lokasi Anda...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        moveToLocation(pos.coords.latitude, pos.coords.longitude, 'Lokasi Anda');
      },
      () => {
        toast.error('Tidak dapat mengakses lokasi. Pastikan GPS diaktifkan.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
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

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[9999] bg-white flex flex-col">
      {/* Header */}
      <div className="flex-shrink-0 bg-white border-b px-4 pt-3 pb-3">
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <MapPin className="h-5 w-5 text-blue-600" />
            {title}
          </h2>
          <Button variant="ghost" size="icon" onClick={() => onOpenChange(false)} className="h-8 w-8">
            <X className="h-5 w-5" />
          </Button>
        </div>
        <p className="text-sm text-gray-500 mb-3">{subtitle}</p>

        {/* Search */}
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <Input
              placeholder="Cari alamat..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchAddress(searchQuery)}
              className="pl-9 h-10"
            />
          </div>
          <Button
            onClick={() => searchAddress(searchQuery)}
            disabled={searching}
            variant="outline"
            size="sm"
            className="px-3 h-10"
          >
            {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Cari'}
          </Button>
          <Button onClick={handleLocateMe} variant="outline" size="icon" className="h-10 w-10 flex-shrink-0" title="Lokasi Saya">
            <Navigation className="h-4 w-4" />
          </Button>
        </div>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="mt-2 rounded-lg border border-gray-200 bg-white shadow-lg max-h-44 overflow-y-auto">
            {searchResults.map((result, idx) => (
              <button
                key={idx}
                className="w-full text-left px-3 py-2.5 hover:bg-blue-50 transition-colors border-b border-gray-100 last:border-b-0"
                onClick={() => moveToLocation(
                  parseFloat(result.lat),
                  parseFloat(result.lon),
                  result.display_name
                )}
              >
                <p className="text-sm text-gray-800 line-clamp-2">{result.display_name}</p>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Map Container - takes remaining space */}
      <div className="flex-1 relative" style={{ minHeight: 0 }}>
        <div
          ref={mapContainerRef}
          className="absolute inset-0"
        />

        {/* Tap hint */}
        {markerLat === null && mapLoaded && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[1001] bg-blue-600 text-white rounded-full px-5 py-2.5 shadow-xl text-sm font-medium pointer-events-none">
            👆 Tap pada peta untuk memilih lokasi
          </div>
        )}

        {/* Loading state */}
        {!mapLoaded && (
          <div className="absolute inset-0 z-[1001] bg-gray-100 flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-blue-600" />
              <p className="text-sm text-gray-500">Memuat peta...</p>
            </div>
          </div>
        )}

        {/* Address overlay */}
        {reverseGeocoding && (
          <div className="absolute bottom-20 left-3 right-3 z-[1001] bg-white/95 backdrop-blur-sm rounded-xl border border-gray-200 p-3 shadow-xl">
            <div className="flex items-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
              <span className="text-sm text-gray-600">Mencari alamat...</span>
            </div>
          </div>
        )}
        {!reverseGeocoding && markerLat !== null && markerLng !== null && markerAddress && (
          <div className="absolute bottom-20 left-3 right-3 z-[1001] bg-white/95 backdrop-blur-sm rounded-xl border border-gray-200 p-3 shadow-xl">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-blue-600 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-gray-700 line-clamp-2">{markerAddress}</p>
            </div>
          </div>
        )}
      </div>

      {/* Bottom Panel */}
      <div className="flex-shrink-0 bg-white border-t px-4 py-3">
        {/* Coordinates */}
        {markerLat !== null && markerLng !== null && (
          <div className="flex gap-6 mb-3">
            <div>
              <Label className="text-[10px] uppercase text-gray-400 font-medium">Latitude</Label>
              <p className="text-sm font-mono font-semibold">{markerLat.toFixed(6)}</p>
            </div>
            <div>
              <Label className="text-[10px] uppercase text-gray-400 font-medium">Longitude</Label>
              <p className="text-sm font-mono font-semibold">{markerLng.toFixed(6)}</p>
            </div>
          </div>
        )}

        {/* Buttons */}
        <div className="flex gap-3">
          <Button
            variant="outline"
            className="flex-1 h-12"
            onClick={() => onOpenChange(false)}
          >
            Batal
          </Button>
          <Button
            className="flex-1 h-12 bg-blue-600 hover:bg-blue-700 gap-2 text-base font-semibold"
            onClick={handleConfirm}
            disabled={markerLat === null || markerLng === null}
          >
            <Check className="h-5 w-5" />
            Pilih Lokasi
          </Button>
        </div>
      </div>
    </div>
  );
}

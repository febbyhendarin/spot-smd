'use client';

import { useState, useEffect, useRef, useCallback } from 'react';
import { Loader2, Navigation, LocateFixed } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { api } from '@/lib/api';

interface DeliveryMapProps {
  pickupLat: number;
  pickupLng: number;
  destinationLat: number;
  destinationLng: number;
  pickupAddress?: string;
  destinationAddress?: string;
  status: string;
  orderNumber?: string;
}

// SVG markers
const PICKUP_MARKER_SVG = `<svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="#F59E0B" stroke="#D97706" stroke-width="1"/>
  <circle cx="16" cy="16" r="7" fill="white"/>
  <circle cx="16" cy="16" r="3.5" fill="#F59E0B"/>
</svg>`;

const DEST_MARKER_SVG = `<svg width="32" height="42" viewBox="0 0 32 42" fill="none" xmlns="http://www.w3.org/2000/svg">
  <path d="M16 0C7.16 0 0 7.16 0 16c0 12 16 26 16 26s16-14 16-26C32 7.16 24.84 0 16 0z" fill="#EF4444" stroke="#DC2626" stroke-width="1"/>
  <circle cx="16" cy="16" r="7" fill="white"/>
  <circle cx="16" cy="16" r="3.5" fill="#EF4444"/>
</svg>`;

const DRIVER_MARKER_SVG = `<svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="20" cy="20" r="16" fill="#22C55E" fill-opacity="0.2" stroke="#22C55E" stroke-width="1.5"/>
  <circle cx="20" cy="20" r="10" fill="#22C55E" fill-opacity="0.3"/>
  <circle cx="20" cy="20" r="6" fill="#22C55E"/>
  <circle cx="20" cy="20" r="2.5" fill="white"/>
</svg>`;

const DRIVER_PULSE_SVG = `<svg width="60" height="60" viewBox="0 0 60 60" fill="none" xmlns="http://www.w3.org/2000/svg">
  <circle cx="30" cy="30" r="28" fill="#22C55E" fill-opacity="0.08">
    <animate attributeName="r" values="10;28" dur="2s" repeatCount="indefinite"/>
    <animate attributeName="fill-opacity" values="0.2;0" dur="2s" repeatCount="indefinite"/>
  </circle>
  <circle cx="30" cy="30" r="12" fill="#22C55E" fill-opacity="0.15" stroke="#22C55E" stroke-width="1"/>
  <circle cx="30" cy="30" r="6" fill="#22C55E"/>
  <circle cx="30" cy="30" r="2.5" fill="white"/>
</svg>`;

export function DeliveryMap({
  pickupLat,
  pickupLng,
  destinationLat,
  destinationLng,
  pickupAddress,
  destinationAddress,
  status,
  orderNumber,
}: DeliveryMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);
  const leafletRef = useRef<any>(null);
  const pickupMarkerRef = useRef<any>(null);
  const destMarkerRef = useRef<any>(null);
  const driverMarkerRef = useRef<any>(null);
  const routeLayerRef = useRef<any>(null);
  const watchIdRef = useRef<number | null>(null);

  const [mapLoaded, setMapLoaded] = useState(false);
  const [driverLocation, setDriverLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [trackingActive, setTrackingActive] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [routeLoaded, setRouteLoaded] = useState(false);

  // Fetch route from OSRM
  const fetchRoute = useCallback(async () => {
    try {
      const res = await api.get<{
        decodedCoordinates: [number, number][];
        routeFound: boolean;
      }>(
        `/osrm?origin=${pickupLat},${pickupLng}&destination=${destinationLat},${destinationLng}`
      );

      if (res.decodedCoordinates && res.decodedCoordinates.length > 1 && leafletRef.current && mapInstanceRef.current) {
        const L = leafletRef.current;

        // Remove old route
        if (routeLayerRef.current) {
          routeLayerRef.current.remove();
        }

        // Draw route polyline
        const latLngs = res.decodedCoordinates.map(([lat, lng]) => [lat, lng] as [number, number]);
        const routeLine = L.polyline(latLngs, {
          color: '#3B82F6',
          weight: 5,
          opacity: 0.7,
          smoothFactor: 1,
          dashArray: status === 'READY' ? '10, 10' : null,
        }).addTo(mapInstanceRef.current);

        routeLayerRef.current = routeLine;
        setRouteLoaded(true);
      }
    } catch {
      // Route fetch failed, just show markers
    }
  }, [pickupLat, pickupLng, destinationLat, destinationLng, status]);

  // Initialize map
  useEffect(() => {
    let cancelled = false;
    let L: any = null;

    const init = async () => {
      await new Promise(r => setTimeout(r, 150));

      if (cancelled || !mapContainerRef.current) return;

      L = (await import('leaflet')).default;
      leafletRef.current = L;

      if (cancelled || !mapContainerRef.current) return;

      // Cleanup
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }

      // Center between pickup and destination
      const centerLat = (pickupLat + destinationLat) / 2;
      const centerLng = (pickupLng + destinationLng) / 2;

      const map = L.map(mapContainerRef.current, {
        center: [centerLat, centerLng],
        zoom: 14,
        zoomControl: false,
      });

      L.control.zoom({ position: 'topright' }).addTo(map);

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap',
        maxZoom: 19,
      }).addTo(map);

      // Pickup marker
      const pickupIcon = L.divIcon({
        className: '',
        html: PICKUP_MARKER_SVG,
        iconSize: [32, 42],
        iconAnchor: [16, 42],
        popupAnchor: [0, -45],
      });
      pickupMarkerRef.current = L.marker([pickupLat, pickupLng], { icon: pickupIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:system-ui;max-width:200px">
            <div style="font-weight:700;font-size:13px;color:#D97706">📦 Penjemputan</div>
            <div style="font-size:12px;color:#666;margin-top:4px">${pickupAddress || 'Lokasi Merchant'}</div>
          </div>`
        );

      // Destination marker
      const destIcon = L.divIcon({
        className: '',
        html: DEST_MARKER_SVG,
        iconSize: [32, 42],
        iconAnchor: [16, 42],
        popupAnchor: [0, -45],
      });
      destMarkerRef.current = L.marker([destinationLat, destinationLng], { icon: destIcon, zIndexOffset: 1000 })
        .addTo(map)
        .bindPopup(
          `<div style="font-family:system-ui;max-width:200px">
            <div style="font-weight:700;font-size:13px;color:#DC2626">📍 Tujuan</div>
            <div style="font-size:12px;color:#666;margin-top:4px">${destinationAddress || 'Lokasi Pelanggan'}</div>
          </div>`
        );

      // Fit bounds to show both markers
      const bounds = L.latLngBounds([
        [pickupLat, pickupLng],
        [destinationLat, destinationLng],
      ]);
      map.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });

      mapInstanceRef.current = map;
      setMapLoaded(true);

      setTimeout(() => map.invalidateSize(), 300);
    };

    init();

    return () => {
      cancelled = true;
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [pickupLat, pickupLng, destinationLat, destinationLng, pickupAddress, destinationAddress]);

  // Fetch route after map loads
  useEffect(() => {
    if (mapLoaded && !routeLoaded) {
      fetchRoute();
    }
  }, [mapLoaded, routeLoaded, fetchRoute]);

  // GPS tracking for driver position
  useEffect(() => {
    if (!mapLoaded) return;

    const startTracking = () => {
      if (!navigator.geolocation) {
        return;
      }

      const handleError = (err: GeolocationPositionError) => {
        setTrackingActive(false);
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError('Akses lokasi ditolak. Buka Pengaturan Browser > Privasi > Izinkan Akses Lokasi.');
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setGpsError('Lokasi tidak tersedia. Pastikan GPS aktif.');
        } else if (err.code === err.TIMEOUT) {
          setGpsError('Waktu habis. Coba lagi atau pastikan sinyal GPS kuat.');
        }
      };

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          setDriverLocation({ lat: latitude, lng: longitude });
          setTrackingActive(true);
          setGpsError(null);

          if (!mapInstanceRef.current || !leafletRef.current) return;
          const L = leafletRef.current;
          const map = mapInstanceRef.current;

          const driverIcon = L.divIcon({
            className: '',
            html: DRIVER_PULSE_SVG,
            iconSize: [60, 60],
            iconAnchor: [30, 30],
          });

          if (driverMarkerRef.current) {
            driverMarkerRef.current.setLatLng([latitude, longitude]);
          } else {
            driverMarkerRef.current = L.marker([latitude, longitude], {
              icon: driverIcon,
              zIndexOffset: 2000,
            })
              .addTo(map)
              .bindPopup(
                `<div style="font-family:system-ui">
                  <div style="font-weight:700;font-size:13px;color:#22C55E">🏍️ Lokasi Saya</div>
                  ${orderNumber ? `<div style="font-size:11px;color:#666;margin-top:2px">${orderNumber}</div>` : ''}
                </div>`
              );
          }
        },
        handleError,
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 5000,
        }
      );
    };

    // Start GPS tracking after a small delay
    const timer = setTimeout(startTracking, 500);

    return () => {
      clearTimeout(timer);
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [mapLoaded, orderNumber]);

  const handleCenterOnDriver = () => {
    if (driverLocation && mapInstanceRef.current) {
      mapInstanceRef.current.setView([driverLocation.lat, driverLocation.lng], 17, { animate: true });
    } else {
      // Try to get current position once
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (mapInstanceRef.current) {
            mapInstanceRef.current.setView([latitude, longitude], 17, { animate: true });
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }
  };

  const handleFitRoute = () => {
    if (mapInstanceRef.current) {
      const points: [number, number][] = [
        [pickupLat, pickupLng],
        [destinationLat, destinationLng],
      ];
      if (driverLocation) {
        points.push([driverLocation.lat, driverLocation.lng]);
      }
      const bounds = (leafletRef.current as any).latLngBounds(points);
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 16 });
    }
  };

  return (
    <div className="relative w-full h-52 sm:h-64 md:h-80 rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
      {/* Map container */}
      <div ref={mapContainerRef} className="absolute inset-0" />

      {/* Loading overlay */}
      {!mapLoaded && (
        <div className="absolute inset-0 z-[1001] bg-slate-100 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <Loader2 className="h-6 w-6 animate-spin text-sky-400" />
            <span className="text-xs text-slate-500">Memuat peta...</span>
          </div>
        </div>
      )}

      {/* Map controls overlay - bottom left */}
      {mapLoaded && (
        <div className="absolute bottom-3 left-3 z-[1001] flex flex-col gap-2">
          <Button
            size="icon"
            variant="secondary"
            className="h-9 w-9 bg-white shadow-md border hover:bg-slate-50"
            onClick={handleCenterOnDriver}
            title="Lokasi Saya"
          >
            <LocateFixed className="h-4 w-4 text-green-600" />
          </Button>
          <Button
            size="icon"
            variant="secondary"
            className="h-9 w-9 bg-white shadow-md border hover:bg-slate-50"
            onClick={handleFitRoute}
            title="Lihat Rute"
          >
            <Navigation className="h-4 w-4 text-sky-400" />
          </Button>
        </div>
      )}

      {/* Legend overlay - top left */}
      {mapLoaded && (
        <div className="absolute top-3 left-3 z-[1001] bg-white/90 backdrop-blur-sm rounded-lg border border-slate-200 p-2 shadow-sm">
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-amber-500" />
              <span className="text-[10px] text-slate-600 font-medium">Penjemputan</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-red-500" />
              <span className="text-[10px] text-slate-600 font-medium">Tujuan</span>
            </div>
            <div className="flex items-center gap-1.5">
              <div className="w-3 h-3 rounded-full bg-green-500" />
              <span className="text-[10px] text-slate-600 font-medium">Lokasi Saya</span>
            </div>
          </div>
        </div>
      )}

      {/* GPS Error Banner */}
      {mapLoaded && gpsError && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-[1001] max-w-[calc(100%-1.5rem)]">
          <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 shadow-sm flex items-start gap-2">
            <div className="w-5 h-5 rounded-full bg-amber-100 flex items-center justify-center shrink-0 mt-0.5">
              <span className="text-xs">⚠️</span>
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-amber-800">GPS Tidak Tersedia</p>
              <p className="text-[10px] text-amber-700 mt-0.5">{gpsError}</p>
              <p className="text-[10px] text-amber-600 mt-0.5">Peta tetap menampilkan rute penjemputan & tujuan.</p>
            </div>
            <button
              onClick={() => setGpsError(null)}
              className="text-amber-400 hover:text-amber-600 shrink-0"
            >
              ✕
            </button>
          </div>
        </div>
      )}

      {/* Tracking status indicator - top right (only if no error) */}
      {mapLoaded && !gpsError && (
        <div className="absolute top-3 right-3 z-[1001]">
          <div className={`flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[10px] font-medium shadow-sm ${
            trackingActive
              ? 'bg-green-50 text-green-700 border border-green-200'
              : 'bg-slate-100 text-slate-500 border border-slate-200'
          }`}>
            <div className={`w-1.5 h-1.5 rounded-full ${
              trackingActive ? 'bg-green-500 animate-pulse' : 'bg-slate-400'
            }`} />
            {trackingActive ? 'GPS Aktif' : 'GPS Menunggu'}
          </div>
        </div>
      )}

      {/* Driver location info */}
      {mapLoaded && driverLocation && (
        <div className="absolute bottom-3 right-3 z-[1001]">
          <div className="bg-white/90 backdrop-blur-sm rounded-lg border border-slate-200 px-2.5 py-1.5 shadow-sm">
            <div className="text-[10px] text-slate-500 font-medium">Posisi Anda</div>
            <div className="text-[11px] text-slate-700 font-mono">
              {driverLocation.lat.toFixed(5)}, {driverLocation.lng.toFixed(5)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

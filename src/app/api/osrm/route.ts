import { NextRequest, NextResponse } from 'next/server';

// Haversine formula to calculate straight-line distance between two points
function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000; // Earth radius in meters
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const origin = searchParams.get('origin');
    const destination = searchParams.get('destination');

    if (!origin || !destination) {
      return NextResponse.json(
        { error: 'origin and destination are required (format: lat,lng)' },
        { status: 400 }
      );
    }

    const [originLat, originLng] = origin.split(',').map(Number);
    const [destLat, destLng] = destination.split(',').map(Number);

    if (
      isNaN(originLat) || isNaN(originLng) ||
      isNaN(destLat) || isNaN(destLng)
    ) {
      return NextResponse.json(
        { error: 'Invalid coordinates format. Use lat,lng' },
        { status: 400 }
      );
    }

    // Calculate straight-line distance as reference
    const straightLineDistance = haversineDistance(originLat, originLng, destLat, destLng);

    // Call OSRM free API for driving route
    let distance = straightLineDistance;
    let duration = 0;
    let decodedCoordinates: [number, number][] = [];
    let encodedPolyline = '';
    let routeFound = false;

    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=polyline`;

      const response = await fetch(osrmUrl, { signal: AbortSignal.timeout(8000) });

      if (response.ok) {
        const data = await response.json();

        if (data.code === 'Ok' && data.routes && data.routes.length > 0) {
          const route = data.routes[0];
          encodedPolyline = route.geometry;
          const osrmDistance = route.distance; // meters
          duration = route.duration; // seconds

          // Sanity check: OSRM driving distance should not be > 3x the straight-line distance
          // This catches cases where OSRM routes through distant bridges/roads
          const maxReasonableDistance = straightLineDistance * 3;
          if (osrmDistance <= maxReasonableDistance) {
            distance = osrmDistance;
            routeFound = true;
          } else {
            // OSRM route is unreasonably long, use straight-line * 1.3 as estimate
            distance = straightLineDistance * 1.3;
            routeFound = false;
          }

          // Decode the polyline to coordinates if we have a valid route
          if (routeFound && encodedPolyline) {
            try {
              // Simple polyline decode (avoid dependency issues)
              const { default: polyline } = await import('polyline');
              const decoded = polyline.decode(encodedPolyline);
              decodedCoordinates = decoded.map(([lat, lng]: [number, number]) => [lat, lng]);
            } catch {
              decodedCoordinates = [];
            }
          }
        }
      }
    } catch (osrmError) {
      // OSRM failed, use straight-line distance * 1.3 as estimate
      distance = straightLineDistance * 1.3;
      routeFound = false;
      console.warn('OSRM fetch failed, using straight-line estimate');
    }

    // Calculate delivery fee
    // Base fee + per km rate
    const baseDeliveryFee = 5000; // Rp 5,000 base
    const perKmRate = 2000; // Rp 2,000 per km
    const distanceKm = distance / 1000;
    const fee = Math.round(baseDeliveryFee + (distanceKm * perKmRate));

    // Minimum fee Rp 5,000, maximum Rp 50,000
    const cappedFee = Math.max(5000, Math.min(50000, fee));

    // Estimated duration if not from OSRM: ~25 km/h average in city
    if (duration === 0) {
      duration = (distance / 1000) / 25 * 3600; // seconds
    }

    return NextResponse.json({
      distance: Math.round(distance),
      duration: Math.round(duration),
      distanceKm: Math.round((distance / 1000) * 100) / 100,
      durationMinutes: Math.round((duration / 60) * 100) / 100,
      fee: cappedFee,
      decodedCoordinates,
      polyline: encodedPolyline,
      routeFound,
      straightLineDistance: Math.round(straightLineDistance),
    });
  } catch (error: unknown) {
    console.error('OSRM route error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

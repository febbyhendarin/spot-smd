import { NextRequest, NextResponse } from 'next/server';
import polyline from 'polyline';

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

    // Call OSRM free API
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${originLng},${originLat};${destLng},${destLat}?overview=full&geometries=polyline`;

    const response = await fetch(osrmUrl);

    if (!response.ok) {
      return NextResponse.json(
        { error: 'Failed to fetch route from OSRM' },
        { status: 502 }
      );
    }

    const data = await response.json();

    if (data.code !== 'Ok' || !data.routes || data.routes.length === 0) {
      return NextResponse.json(
        { error: 'No route found between the specified points' },
        { status: 404 }
      );
    }

    const route = data.routes[0];
    const encodedPolyline = route.geometry;
    const distance = route.distance; // meters
    const duration = route.duration; // seconds

    // Decode the polyline to coordinates
    let decodedCoordinates: [number, number][] = [];
    try {
      const decoded = polyline.decode(encodedPolyline);
      decodedCoordinates = decoded.map(([lat, lng]) => [lat, lng]);
    } catch {
      decodedCoordinates = [];
    }

    return NextResponse.json({
      distance,
      duration,
      distanceKm: Math.round((distance / 1000) * 100) / 100,
      durationMinutes: Math.round((duration / 60) * 100) / 100,
      decodedCoordinates,
      polyline: encodedPolyline,
    });
  } catch (error: unknown) {
    console.error('OSRM route error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({ where: { id: authUser.userId } });
    if (!user || user.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { name, cityId, latitude, longitude } = body;

    if (!name || !cityId || latitude === undefined || longitude === undefined) {
      return NextResponse.json(
        { error: 'name, cityId, latitude, and longitude are required' },
        { status: 400 }
      );
    }

    // Verify city exists
    const city = await db.zoneCity.findUnique({ where: { id: cityId } });
    if (!city) {
      return NextResponse.json({ error: 'City not found' }, { status: 404 });
    }

    // Check for duplicate name within the same city
    const existing = await db.zoneKecamatan.findUnique({
      where: { name_cityId: { name, cityId } },
    });
    if (existing) {
      return NextResponse.json(
        { error: 'Kecamatan with this name already exists in this city' },
        { status: 409 }
      );
    }

    const kecamatan = await db.zoneKecamatan.create({
      data: {
        name,
        cityId,
        latitude: parseFloat(latitude),
        longitude: parseFloat(longitude),
      },
    });

    return NextResponse.json(kecamatan, { status: 201 });
  } catch (error: unknown) {
    console.error('Create kecamatan error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

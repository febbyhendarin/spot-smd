import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneCityId = searchParams.get('zoneCityId');
    const isOnline = searchParams.get('isOnline');
    const vehicleType = searchParams.get('vehicleType');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    if (zoneCityId) {
      where.zoneCityId = zoneCityId;
    }

    if (isOnline !== null && isOnline !== undefined && isOnline !== '') {
      where.isOnline = isOnline === 'true';
    }

    if (vehicleType) {
      where.vehicleType = vehicleType;
    }

    const skip = (page - 1) * limit;

    const [drivers, total] = await Promise.all([
      db.driver.findMany({
        where,
        include: {
          zoneCity: true,
          user: {
            select: { id: true, name: true, phone: true, avatar: true, isActive: true },
          },
          _count: {
            select: { orders: true },
          },
        },
        orderBy: { isOnline: 'desc' },
        skip,
        take: limit,
      }),
      db.driver.count({ where }),
    ]);

    return NextResponse.json({
      drivers,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List drivers error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

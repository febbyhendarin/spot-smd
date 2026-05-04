import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const zoneCityId = searchParams.get('zoneCityId');
    const search = searchParams.get('search');
    const isOpen = searchParams.get('isOpen');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    if (zoneCityId) {
      where.zoneCityId = zoneCityId;
    }

    if (search) {
      where.name = { contains: search };
    }

    if (isOpen !== null && isOpen !== undefined && isOpen !== '') {
      where.isOpen = isOpen === 'true';
    }

    const skip = (page - 1) * limit;

    const [merchants, total] = await Promise.all([
      db.merchant.findMany({
        where,
        include: {
          zoneCity: true,
          user: {
            select: { id: true, name: true, avatar: true },
          },
          menuCategories: {
            include: {
              items: {
                where: { isAvailable: true },
                orderBy: { name: 'asc' },
              },
            },
            orderBy: { sortOrder: 'asc' },
          },
          _count: {
            select: { orders: true },
          },
        },
        orderBy: { name: 'asc' },
        skip,
        take: limit,
      }),
      db.merchant.count({ where }),
    ]);

    return NextResponse.json({
      merchants,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List merchants error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

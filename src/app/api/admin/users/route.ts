import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const { searchParams } = new URL(request.url);
    const role = searchParams.get('role');
    const search = searchParams.get('search');
    const isActive = searchParams.get('isActive');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    if (role) {
      where.role = role;
    }

    // Filter by zone city (kota)
    const zoneCityId = searchParams.get('zoneCityId');
    if (zoneCityId) {
      where.OR = [
        { customer: { zoneCityId } },
        { merchant: { zoneCityId } },
        { driver: { zoneCityId } },
      ];
    }

    if (search) {
      const searchOr = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
      if (where.OR) {
        // Merge with existing OR (zoneCityId filter)
        where.OR = [
          ...searchOr.map(s => ({ ...s })),
          ...(Array.isArray(where.OR) ? where.OR.map(o => ({ ...o })) : [where.OR]),
        ];
      } else {
        where.OR = searchOr;
      }
    }

    if (isActive !== null && isActive !== undefined && isActive !== '') {
      where.isActive = isActive === 'true';
    }

    const skip = (page - 1) * limit;

    const [users, total] = await Promise.all([
      db.user.findMany({
        where,
        include: {
          customer: { include: { zoneCity: true } },
          merchant: { include: { zoneCity: true } },
          driver: { include: { zoneCity: true } },
          wallet: { select: { balance: true } },
          _count: {
            select: {
              sentMessages: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.user.count({ where }),
    ]);

    return NextResponse.json({
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List users error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { userId, isActive } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'userId is required' },
        { status: 400 }
      );
    }

    if (isActive === undefined) {
      return NextResponse.json(
        { error: 'isActive is required' },
        { status: 400 }
      );
    }

    const targetUser = await db.user.findUnique({ where: { id: userId } });
    if (!targetUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const updated = await db.user.update({
      where: { id: userId },
      data: { isActive },
      include: {
        customer: { include: { zoneCity: true } },
        merchant: { include: { zoneCity: true } },
        driver: { include: { zoneCity: true } },
        wallet: { select: { balance: true } },
      },
    });

    return NextResponse.json({
      message: `User ${isActive ? 'activated' : 'suspended'} successfully`,
      user: updated,
    });
  } catch (error: unknown) {
    console.error('Update user error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

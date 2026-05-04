import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function PUT(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { isOnline } = body;

    if (typeof isOnline !== 'boolean') {
      return NextResponse.json({ error: 'isOnline (boolean) is required' }, { status: 400 });
    }

    if (authUser.role !== 'DRIVER') {
      return NextResponse.json({ error: 'Only drivers can toggle online status' }, { status: 403 });
    }

    const driver = await db.driver.findUnique({
      where: { userId: authUser.userId },
    });

    if (!driver) {
      return NextResponse.json({ error: 'Driver profile not found' }, { status: 404 });
    }

    const updatedDriver = await db.driver.update({
      where: { id: driver.id },
      data: { isOnline },
      include: { zoneCity: true },
    });

    return NextResponse.json({
      message: isOnline ? 'You are now online' : 'You are now offline',
      driver: updatedDriver,
    });
  } catch (error: unknown) {
    console.error('Update driver online status error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const user = await db.user.findUnique({
      where: { id: authUser.userId },
      include: {
        customer: { include: { zoneCity: true } },
        merchant: { include: { zoneCity: true } },
        driver: { include: { zoneCity: true } },
        wallet: { include: { transactions: { orderBy: { createdAt: 'desc' } } } },
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account has been suspended' }, { status: 403 });
    }

    let profile = null;
    if (user.role === 'CUSTOMER') profile = user.customer;
    if (user.role === 'MERCHANT') profile = user.merchant;
    if (user.role === 'DRIVER') profile = user.driver;

    return NextResponse.json({
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        phone: user.phone,
        avatar: user.avatar,
        role: user.role,
        isActive: user.isActive,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      profile,
      wallet: user.wallet,
    });
  } catch (error: unknown) {
    console.error('Get current user error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

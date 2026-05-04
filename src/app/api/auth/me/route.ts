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
    const { name, phone, address, latitude, longitude, zoneCityId, isOnline, avatar } = body;

    const user = await db.user.findUnique({
      where: { id: authUser.userId },
      include: {
        customer: true,
        merchant: true,
        driver: true,
      },
    });

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    // Update user fields (name, phone) for all roles
    const userUpdateData: Record<string, unknown> = {};
    if (name !== undefined) userUpdateData.name = name;
    if (phone !== undefined) userUpdateData.phone = phone;
    if (avatar !== undefined) userUpdateData.avatar = avatar;

    let profile = null;

    if (user.role === 'CUSTOMER' && user.customer) {
      // Customer-specific updates
      const customerUpdateData: Record<string, unknown> = {};
      if (address !== undefined) customerUpdateData.address = address;
      if (latitude !== undefined) customerUpdateData.latitude = parseFloat(latitude);
      if (longitude !== undefined) customerUpdateData.longitude = parseFloat(longitude);
      if (zoneCityId !== undefined) customerUpdateData.zoneCityId = zoneCityId || null;

      // Update customer and user in transaction
      const [updatedUser, updatedCustomer] = await db.$transaction([
        ...(Object.keys(userUpdateData).length > 0
          ? [db.user.update({ where: { id: authUser.userId }, data: userUpdateData, include: { customer: { include: { zoneCity: true } } } })]
          : [db.user.findUnique({ where: { id: authUser.userId }, include: { customer: { include: { zoneCity: true } } } })]),
        db.customer.update({
          where: { id: user.customer.id },
          data: customerUpdateData,
          include: { zoneCity: true },
        }),
      ]);

      profile = updatedCustomer;
    } else if (user.role === 'DRIVER' && user.driver) {
      // Driver-specific updates
      const driverUpdateData: Record<string, unknown> = {};
      if (typeof isOnline === 'boolean') driverUpdateData.isOnline = isOnline;
      if (zoneCityId !== undefined) driverUpdateData.zoneCityId = zoneCityId || null;

      const [updatedUser] = await db.$transaction([
        ...(Object.keys(userUpdateData).length > 0
          ? [db.user.update({ where: { id: authUser.userId }, data: userUpdateData, include: { driver: { include: { zoneCity: true } } } })]
          : [db.user.findUnique({ where: { id: authUser.userId }, include: { driver: { include: { zoneCity: true } } } })]),
        db.driver.update({
          where: { id: user.driver.id },
          data: driverUpdateData,
          include: { zoneCity: true },
        }),
      ]);

      profile = updatedUser.driver || user.driver;
    } else if (user.role === 'MERCHANT' && user.merchant) {
      // Merchant-specific updates
      const merchantUpdateData: Record<string, unknown> = {};
      if (address !== undefined) merchantUpdateData.address = address;
      if (zoneCityId !== undefined) merchantUpdateData.zoneCityId = zoneCityId || null;

      const [updatedUser] = await db.$transaction([
        ...(Object.keys(userUpdateData).length > 0
          ? [db.user.update({ where: { id: authUser.userId }, data: userUpdateData, include: { merchant: { include: { zoneCity: true } } } })]
          : [db.user.findUnique({ where: { id: authUser.userId }, include: { merchant: { include: { zoneCity: true } } } })]),
        db.merchant.update({
          where: { id: user.merchant.id },
          data: merchantUpdateData,
          include: { zoneCity: true },
        }),
      ]);

      profile = updatedUser.merchant || user.merchant;
    } else {
      // Admin or other roles - just update user
      if (Object.keys(userUpdateData).length > 0) {
        await db.user.update({
          where: { id: authUser.userId },
          data: userUpdateData,
        });
      }
    }

    // Fetch fresh data to return
    const freshUser = await db.user.findUnique({
      where: { id: authUser.userId },
      include: {
        customer: { include: { zoneCity: true } },
        merchant: { include: { zoneCity: true } },
        driver: { include: { zoneCity: true } },
        wallet: true,
      },
    });

    let freshProfile = null;
    if (freshUser) {
      if (freshUser.role === 'CUSTOMER') freshProfile = freshUser.customer;
      if (freshUser.role === 'MERCHANT') freshProfile = freshUser.merchant;
      if (freshUser.role === 'DRIVER') freshProfile = freshUser.driver;
    }

    return NextResponse.json({
      message: 'Profile updated successfully',
      user: freshUser ? {
        id: freshUser.id,
        email: freshUser.email,
        name: freshUser.name,
        phone: freshUser.phone,
        avatar: freshUser.avatar,
        role: freshUser.role,
        isActive: freshUser.isActive,
        createdAt: freshUser.createdAt,
        updatedAt: freshUser.updatedAt,
      } : null,
      profile: freshProfile,
    });
  } catch (error: unknown) {
    console.error('Update profile error:', error);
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
      return NextResponse.json({ error: 'User not found' }, { status: 401 });
    }

    if (!user.isActive) {
      return NextResponse.json({ error: 'Account has been suspended' }, { status: 401 });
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

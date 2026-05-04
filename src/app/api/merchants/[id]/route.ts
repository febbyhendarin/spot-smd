import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const merchant = await db.merchant.findUnique({
      where: { id },
      include: {
        zoneCity: true,
        user: {
          select: { id: true, name: true, email: true, phone: true, avatar: true },
        },
        menuCategories: {
          include: {
            items: {
              orderBy: { name: 'asc' },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
        _count: {
          select: { orders: true },
        },
      },
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    // Group menu items by category
    const categories = merchant.menuCategories.map((category) => ({
      id: category.id,
      name: category.name,
      sortOrder: category.sortOrder,
      items: category.items,
    }));

    return NextResponse.json({
      merchant: {
        id: merchant.id,
        userId: merchant.userId,
        zoneCityId: merchant.zoneCityId,
        name: merchant.name,
        description: merchant.description,
        address: merchant.address,
        latitude: merchant.latitude,
        longitude: merchant.longitude,
        logo: merchant.logo,
        banner: merchant.banner,
        isOpen: merchant.isOpen,
        rating: merchant.rating,
        totalOrders: merchant.totalOrders,
        createdAt: merchant.createdAt,
        updatedAt: merchant.updatedAt,
        zoneCity: merchant.zoneCity,
        user: merchant.user,
        _count: merchant._count,
      },
      categories,
    });
  } catch (error: unknown) {
    console.error('Get merchant error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const { name, description, address, logo, banner, isOpen, latitude, longitude, zoneCityId } = body;

    const merchant = await db.merchant.findUnique({ where: { id } });
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    if (merchant.userId !== authUser.userId && authUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only the merchant owner or admin can update this merchant' },
        { status: 403 }
      );
    }

    const updated = await db.merchant.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(address !== undefined && { address }),
        ...(logo !== undefined && { logo }),
        ...(banner !== undefined && { banner }),
        ...(isOpen !== undefined && { isOpen }),
        ...(latitude !== undefined && { latitude: parseFloat(latitude) }),
        ...(longitude !== undefined && { longitude: parseFloat(longitude) }),
        ...(zoneCityId !== undefined && { zoneCityId }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    console.error('Update merchant error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

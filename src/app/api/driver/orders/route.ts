import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'DRIVER') {
      return NextResponse.json(
        { error: 'Driver access required' },
        { status: 403 }
      );
    }

    const driver = await db.driver.findUnique({
      where: { userId: authUser.userId },
    });

    if (!driver) {
      return NextResponse.json({ error: 'Driver profile not found' }, { status: 404 });
    }

    // Get available orders in driver's zone
    const where: Record<string, unknown> = {
      status: 'PENDING',
      driverId: null,
    };

    if (driver.zoneCityId) {
      where.merchant = { zoneCityId: driver.zoneCityId };
    }

    const orders = await db.order.findMany({
      where,
      include: {
        customer: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
        merchant: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
        items: { include: { menuItem: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return NextResponse.json({ orders });
  } catch (error: unknown) {
    console.error('Get driver orders error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'DRIVER') {
      return NextResponse.json(
        { error: 'Driver access required' },
        { status: 403 }
      );
    }

    const driver = await db.driver.findUnique({
      where: { userId: authUser.userId },
    });

    if (!driver) {
      return NextResponse.json({ error: 'Driver profile not found' }, { status: 404 });
    }

    const body = await request.json();
    const { orderId } = body;

    if (!orderId) {
      return NextResponse.json(
        { error: 'orderId is required' },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { merchant: { select: { zoneCityId: true, zoneCity: { select: { name: true } } } } },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Validate driver zone matches merchant zone (kota aktif filter)
    if (driver.zoneCityId && order.merchant.zoneCityId && driver.zoneCityId !== order.merchant.zoneCityId) {
      return NextResponse.json(
        { error: `Anda tidak dapat menerima pesanan dari kota lain. Pesanan ini dari ${order.merchant.zoneCity?.name || 'kota berbeda'}.` },
        { status: 403 }
      );
    }

    if (order.status !== 'READY') {
      return NextResponse.json(
        { error: 'Order is not ready for pickup' },
        { status: 400 }
      );
    }

    if (order.driverId) {
      return NextResponse.json(
        { error: 'Order already has a driver' },
        { status: 400 }
      );
    }

    // Accept order and assign driver
    const updatedOrder = await db.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          driverId: driver.id,
          status: 'PICKED_UP',
        },
        include: {
          customer: { include: { user: { select: { id: true, name: true, phone: true, avatar: true } } } },
          merchant: { include: { user: { select: { id: true, name: true } } } },
          driver: { include: { user: { select: { id: true, name: true, phone: true, avatar: true } } } },
          items: { include: { menuItem: true } },
        },
      });

      await tx.orderStatus.create({
        data: {
          orderId,
          status: 'PICKED_UP',
          note: `Driver ${driver.id} picked up the order`,
        },
      });

      // Update driver's online status
      await tx.driver.update({
        where: { id: driver.id },
        data: { isOnline: true },
      });

      return updated;
    });

    return NextResponse.json({
      message: 'Order accepted successfully',
      order: updatedOrder,
    });
  } catch (error: unknown) {
    console.error('Accept order error:', error);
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

    if (authUser.role !== 'DRIVER') {
      return NextResponse.json(
        { error: 'Driver access required' },
        { status: 403 }
      );
    }

    const driver = await db.driver.findUnique({
      where: { userId: authUser.userId },
    });

    if (!driver) {
      return NextResponse.json({ error: 'Driver profile not found' }, { status: 404 });
    }

    const body = await request.json();
    const { orderId, reason } = body;

    if (!orderId) {
      return NextResponse.json(
        { error: 'orderId is required' },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Only allow rejecting if the order is assigned to this driver
    if (order.driverId !== driver.id) {
      return NextResponse.json(
        { error: 'This order is not assigned to you' },
        { status: 403 }
      );
    }

    if (!['READY', 'PICKED_UP'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Cannot reject this order at current status' },
        { status: 400 }
      );
    }

    // Reject order - unassign driver and revert status
    const updatedOrder = await db.$transaction(async (tx) => {
      const previousStatus = order.status === 'PICKED_UP' ? 'READY' : 'PENDING';

      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          driverId: null,
          status: previousStatus,
        },
      });

      await tx.orderStatus.create({
        data: {
          orderId,
          status: previousStatus,
          note: reason ? `Driver rejected: ${reason}` : 'Driver rejected the order',
        },
      });

      return updated;
    });

    return NextResponse.json({
      message: 'Order rejected successfully',
      order: updatedOrder,
    });
  } catch (error: unknown) {
    console.error('Reject order error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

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
    // Regular food orders: ACCEPTED_MERCHANT, PREPARING, READY (need merchant acceptance first)
    // Courier orders (SPOT-KR-): PENDING (no merchant involved, driver can accept directly)
    const conditions: Record<string, unknown>[] = [];

    // Regular food orders - filter by merchant zone
    const regularWhere: Record<string, unknown> = {
      status: { in: ['ACCEPTED_MERCHANT', 'PREPARING', 'READY'] },
      driverId: null,
      merchantId: { not: null },
    };
    if (driver.zoneCityId) {
      regularWhere.merchant = { zoneCityId: driver.zoneCityId };
    }
    conditions.push(regularWhere);

    // Courier orders (merchantId is null, orderNumber starts with SPOT-KR-)
    const courierWhere: Record<string, unknown> = {
      status: 'PENDING',
      driverId: null,
      merchantId: null,
      orderNumber: { startsWith: 'SPOT-KR-' },
    };
    // For courier orders, filter by customer's zone if driver has a zone
    if (driver.zoneCityId) {
      courierWhere.customer = { zoneCityId: driver.zoneCityId };
    }
    conditions.push(courierWhere);

    const orders = await db.order.findMany({
      where: { OR: conditions },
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
      include: {
        merchant: { select: { zoneCityId: true, zoneCity: { select: { name: true } } } },
        customer: { select: { zoneCityId: true, zoneCity: { select: { name: true } } } },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Detect courier orders (null merchantId + SPOT-KR- prefix)
    const isCourierOrder = order.merchantId === null && order.orderNumber.startsWith('SPOT-KR-');

    // Validate driver zone matches order zone (kota aktif filter)
    if (driver.zoneCityId) {
      if (isCourierOrder) {
        // For courier orders, check customer's zone
        if (order.customer?.zoneCityId && driver.zoneCityId !== order.customer.zoneCityId) {
          return NextResponse.json(
            { error: `Anda tidak dapat menerima pesanan dari kota lain. Pesanan ini dari ${order.customer.zoneCity?.name || 'kota berbeda'}.` },
            { status: 403 }
          );
        }
      } else {
        // For regular orders, check merchant's zone
        if (order.merchant?.zoneCityId && driver.zoneCityId !== order.merchant.zoneCityId) {
          return NextResponse.json(
            { error: `Anda tidak dapat menerima pesanan dari kota lain. Pesanan ini dari ${order.merchant.zoneCity?.name || 'kota berbeda'}.` },
            { status: 403 }
          );
        }
      }
    }

    if (order.driverId) {
      return NextResponse.json(
        { error: 'Order already has a driver' },
        { status: 400 }
      );
    }

    // Check if driver already has an active order (max 1 order at a time)
    const activeOrder = await db.order.findFirst({
      where: {
        driverId: driver.id,
        status: { notIn: ['DELIVERED', 'CANCELLED'] },
      },
    });
    if (activeOrder) {
      return NextResponse.json(
        { error: 'Anda sedang mengantar pesanan lain. Selesaikan pesanan saat ini terlebih dahulu sebelum menerima pesanan baru.' },
        { status: 400 }
      );
    }

    // Allowed statuses for driver to accept
    const acceptableStatuses = isCourierOrder
      ? ['PENDING'] // Courier orders: driver accepts PENDING directly
      : ['ACCEPTED_MERCHANT', 'PREPARING', 'READY']; // Regular orders: need merchant acceptance first

    if (!acceptableStatuses.includes(order.status)) {
      return NextResponse.json(
        { error: `Pesanan belum bisa diterima driver (status: ${order.status})` },
        { status: 400 }
      );
    }

    // Determine new status after driver accepts
    const newStatus = isCourierOrder
      ? 'ACCEPTED_MERCHANT' // Courier: PENDING → ACCEPTED_MERCHANT (Diterima Driver)
      : order.status === 'READY' ? 'PICKED_UP' : order.status; // Regular orders

    // Accept order and assign driver
    const updatedOrder = await db.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          driverId: driver.id,
          status: newStatus,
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
          status: newStatus,
          note: isCourierOrder
            ? `Driver ${driver.id} accepted courier order`
            : newStatus === 'PICKED_UP'
              ? `Driver ${driver.id} picked up the order`
              : `Driver ${driver.id} accepted the order`,
        },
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

    if (!['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP'].includes(order.status)) {
      return NextResponse.json(
        { error: 'Cannot reject this order at current status' },
        { status: 400 }
      );
    }

    // Reject order - unassign driver and revert status
    // For courier: ACCEPTED_MERCHANT → PENDING (was never merchant step)
    // For regular: PICKED_UP → READY
    const isCourierReject = !order.merchantId && order.orderNumber.startsWith('SPOT-KR-');
    const previousStatus = isCourierReject
      ? 'PENDING'
      : order.status === 'PICKED_UP' ? 'READY' : order.status;

    const updatedOrder = await db.$transaction(async (tx) => {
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

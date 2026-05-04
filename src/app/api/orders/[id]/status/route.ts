import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { settleOrderOnDelivery } from '@/lib/order-settlement';

export async function POST(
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
    const { status, note } = body;

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      );
    }

    const validStatuses = [
      'ACCEPTED_MERCHANT',
      'PREPARING',
      'READY',
      'PICKED_UP',
      'DELIVERED',
      'CANCELLED',
    ];

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id },
      include: { merchant: true, driver: true, customer: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Role-based permission check
    // For courier orders (no merchantId), driver handles ACCEPTED_MERCHANT → PICKED_UP
    if (status === 'ACCEPTED_MERCHANT' || status === 'PREPARING' || status === 'READY') {
      // If order has no merchant (courier), allow driver to transition ACCEPTED_MERCHANT → PICKED_UP
      if (!order.merchantId) {
        const driver = await db.driver.findUnique({ where: { userId: authUser.userId } });
        if (!driver || driver.id !== order.driverId) {
          return NextResponse.json(
            { error: 'Only the assigned driver can perform this action' },
            { status: 403 }
          );
        }
      } else {
        const merchant = await db.merchant.findUnique({ where: { userId: authUser.userId } });
        if (!merchant || merchant.id !== order.merchantId) {
          return NextResponse.json(
            { error: 'Only the merchant can perform this action' },
            { status: 403 }
          );
        }
      }
    } else if (status === 'PICKED_UP' || status === 'DELIVERED') {
      const driver = await db.driver.findUnique({ where: { userId: authUser.userId } });
      if (!driver || driver.id !== order.driverId) {
        return NextResponse.json(
          { error: 'Only the assigned driver can perform this action' },
          { status: 403 }
        );
      }
    }

    // For CANCELLED, anyone involved can cancel (customer, merchant, driver, admin)
    if (status === 'CANCELLED') {
      const isInvolved =
        order.customer.userId === authUser.userId ||
        order.merchant.userId === authUser.userId ||
        (order.driverId && order.driver?.userId === authUser.userId) ||
        authUser.role === 'ADMIN';

      if (!isInvolved) {
        return NextResponse.json(
          { error: 'Only involved parties can cancel this order' },
          { status: 403 }
        );
      }
    }

    // Validate status flow
    const isCourierOrder = !order.merchantId;
    const statusFlow: Record<string, string[]> = {
      PENDING: isCourierOrder
        ? ['ACCEPTED_MERCHANT', 'CANCELLED'] // Courier: Menunggu → Diterima Driver / Batal
        : ['ACCEPTED_MERCHANT', 'CANCELLED'],
      ACCEPTED_MERCHANT: isCourierOrder
        ? ['PICKED_UP', 'CANCELLED'] // Courier: Diterima Driver → Diambil / Batal
        : ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY', 'CANCELLED'],
      READY: ['PICKED_UP', 'CANCELLED'],
      PICKED_UP: ['DELIVERED'],
      DELIVERED: [],
      CANCELLED: [],
    };

    const allowed = statusFlow[order.status] || [];
    if (!allowed.includes(status)) {
      return NextResponse.json(
        { error: `Cannot transition from ${order.status} to ${status}` },
        { status: 400 }
      );
    }

    // Update order with status history in transaction
    const updatedOrder = await db.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { status },
      });

      await tx.orderStatus.create({
        data: {
          orderId: id,
          status,
          note: note || null,
        },
      });

      // Handle wallet settlement on delivery
      if (status === 'DELIVERED' && order.driverId) {
        // Check if already settled (prevent double settlement)
        const existingSettlement = await tx.walletTransaction.findFirst({
          where: { referenceId: id, type: 'DELIVERY_FEE' },
        });
        if (!existingSettlement) {
          await settleOrderOnDelivery({
            tx,
            orderId: id,
            orderNumber: order.orderNumber,
            driverId: order.driverId,
            merchantId: order.merchantId,
            subtotal: order.subtotal,
            deliveryFee: order.deliveryFee,
          });
        }
      }

      // Handle refund on cancellation
      if (status === 'CANCELLED' && order.paymentStatus === 'PAID') {
        await tx.order.update({
          where: { id },
          data: { paymentStatus: 'REFUNDED' },
        });

        const wallet = await tx.wallet.findUnique({
          where: { userId: order.customer.userId },
        });
        if (wallet) {
          await tx.wallet.update({
            where: { id: wallet.id },
            data: { balance: { increment: order.total } },
          });

          await tx.walletTransaction.create({
            data: {
              walletId: wallet.id,
              type: 'REFUND',
              amount: order.total,
              description: `Refund for cancelled order ${order.orderNumber}`,
              referenceId: id,
            },
          });
        }
      }

      return updated;
    });

    // Fetch the full updated order
    const fullOrder = await db.order.findUnique({
      where: { id },
      include: {
        customer: { include: { user: { select: { id: true, name: true, phone: true, avatar: true } } } },
        merchant: { include: { user: { select: { id: true, name: true } } } },
        driver: { include: { user: { select: { id: true, name: true, phone: true, avatar: true } } } },
        items: { include: { menuItem: true } },
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    return NextResponse.json({
      message: `Order status updated to ${status}`,
      order: fullOrder,
    });
  } catch (error: unknown) {
    console.error('Update order status error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

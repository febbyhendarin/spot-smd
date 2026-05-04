import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { settleOrderOnDelivery } from '@/lib/order-settlement';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    const order = await db.order.findUnique({
      where: { id },
      include: {
        customer: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
        merchant: {
          include: { user: { select: { id: true, name: true, phone: true } } },
        },
        driver: {
          include: { user: { select: { id: true, name: true, phone: true, avatar: true } } },
        },
        items: {
          include: { menuItem: true },
        },
        statusHistory: {
          orderBy: { createdAt: 'asc' },
        },
        chatMessages: {
          include: {
            sender: { select: { id: true, name: true, role: true, avatar: true } },
          },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    return NextResponse.json({ order });
  } catch (error: unknown) {
    console.error('Get order error:', error);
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
    const { status, note } = body;

    if (!status) {
      return NextResponse.json(
        { error: 'Status is required' },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id },
      include: { customer: true, merchant: true, driver: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Role-based status transitions
    const validTransitions: Record<string, string[]> = {
      CUSTOMER: ['CANCELLED'],
      MERCHANT: ['ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'CANCELLED'],
      DRIVER: ['PICKED_UP', 'DELIVERED', 'CANCELLED'],
      ADMIN: ['ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED', 'CANCELLED'],
    };

    const allowedStatuses = validTransitions[authUser.role] || [];
    if (!allowedStatuses.includes(status)) {
      return NextResponse.json(
        { error: `Role ${authUser.role} cannot set status to ${status}` },
        { status: 403 }
      );
    }

    // Validate status flow
    const statusFlow: Record<string, string[]> = {
      PENDING: ['ACCEPTED_MERCHANT', 'CANCELLED'],
      ACCEPTED_MERCHANT: ['PREPARING', 'CANCELLED'],
      PREPARING: ['READY', 'CANCELLED'],
      READY: ['PICKED_UP', 'CANCELLED'],
      PICKED_UP: ['DELIVERED'],
      DELIVERED: [],
      CANCELLED: [],
    };

    const allowedFromCurrent = statusFlow[order.status] || [];
    if (!allowedFromCurrent.includes(status)) {
      return NextResponse.json(
        { error: `Cannot transition from ${order.status} to ${status}` },
        { status: 400 }
      );
    }

    // Update order status
    const updatedOrder = await db.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { status },
        include: {
          customer: { include: { user: true } },
          merchant: { include: { user: true } },
          driver: { include: { user: true } },
          items: { include: { menuItem: true } },
          statusHistory: { orderBy: { createdAt: 'asc' } },
        },
      });

      // Create status history entry
      await tx.orderStatus.create({
        data: {
          orderId: id,
          status,
          note: note || null,
        },
      });

      // If delivered, settle wallets
      if (status === 'DELIVERED' && order.driverId) {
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

      // If cancelled and was paid, refund wallet
      if (status === 'CANCELLED' && order.paymentStatus === 'PAID') {
        await tx.order.update({
          where: { id },
          data: { paymentStatus: 'REFUNDED' },
        });

        const customerUser = await tx.user.findUnique({
          where: { id: order.customer.userId },
        });
        if (customerUser) {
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
      }

      return updated;
    });

    return NextResponse.json({ order: updatedOrder });
  } catch (error: unknown) {
    console.error('Update order error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

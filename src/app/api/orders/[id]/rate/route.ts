import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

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
    const { merchantRating, driverRating } = body;

    // At least one rating is required
    if (!merchantRating && !driverRating) {
      return NextResponse.json(
        { error: 'At least one rating (merchant or driver) is required' },
        { status: 400 }
      );
    }

    // Validate rating range
    if (merchantRating && (merchantRating < 1 || merchantRating > 5)) {
      return NextResponse.json(
        { error: 'Merchant rating must be between 1 and 5' },
        { status: 400 }
      );
    }
    if (driverRating && (driverRating < 1 || driverRating > 5)) {
      return NextResponse.json(
        { error: 'Driver rating must be between 1 and 5' },
        { status: 400 }
      );
    }

    // Get the order
    const order = await db.order.findUnique({
      where: { id },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Only the order's customer can rate
    const customer = await db.customer.findUnique({
      where: { userId: authUser.userId },
    });
    if (!customer || customer.id !== order.customerId) {
      return NextResponse.json({ error: 'Not authorized to rate this order' }, { status: 403 });
    }

    // Only delivered orders can be rated
    if (order.status !== 'DELIVERED') {
      return NextResponse.json(
        { error: 'Only delivered orders can be rated' },
        { status: 400 }
      );
    }

    // Update order and merchant/driver ratings in transaction
    const result = await db.$transaction(async (tx) => {
      // Mark order as rated by customer
      const updatedOrder = await tx.order.update({
        where: { id },
        data: { ratedByCustomer: true },
      });

      // Update merchant rating if provided and merchant exists
      if (merchantRating && order.merchantId) {
        const merchant = await tx.merchant.findUnique({
          where: { id: order.merchantId },
          select: { rating: true, totalOrders: true },
        });
        if (merchant) {
          const oldRating = merchant.rating || 0;
          const totalRated = Math.max(1, merchant.totalOrders || 1);
          const newRating = ((oldRating * (totalRated - 1)) + merchantRating) / totalRated;
          await tx.merchant.update({
            where: { id: order.merchantId },
            data: { rating: Math.round(newRating * 10) / 10 },
          });
        }
      }

      // Update driver rating if provided and driver exists
      if (driverRating && order.driverId) {
        const driver = await tx.driver.findUnique({
          where: { id: order.driverId },
          select: { rating: true, totalOrders: true },
        });
        if (driver) {
          const oldRating = driver.rating || 0;
          const totalRated = Math.max(1, driver.totalOrders || 1);
          const newRating = ((oldRating * (totalRated - 1)) + driverRating) / totalRated;
          await tx.driver.update({
            where: { id: order.driverId },
            data: { rating: Math.round(newRating * 10) / 10 },
          });
        }
      }

      return updatedOrder;
    });

    return NextResponse.json({ order: result, message: 'Rating submitted successfully' });
  } catch (error: unknown) {
    console.error('Rate order error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

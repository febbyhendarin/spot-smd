import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await params;

    const order = await db.order.findUnique({
      where: { id: orderId },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Check if user is part of this order
    const isParticipant =
      order.customer.userId === authUser.userId ||
      order.merchantId === authUser.userId ||
      order.driverId === authUser.userId ||
      authUser.role === 'ADMIN';

    if (!isParticipant) {
      // Also check merchant/driver by their userId
      const merchant = await db.merchant.findUnique({ where: { userId: authUser.userId } });
      const driver = await db.driver.findUnique({ where: { userId: authUser.userId } });

      const hasAccess =
        (merchant && merchant.id === order.merchantId) ||
        (driver && driver.id === order.driverId);

      if (!hasAccess) {
        return NextResponse.json(
          { error: 'You are not authorized to view messages for this order' },
          { status: 403 }
        );
      }
    }

    const messages = await db.chatMessage.findMany({
      where: { orderId },
      include: {
        sender: {
          select: { id: true, name: true, role: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    return NextResponse.json({ messages });
  } catch (error: unknown) {
    console.error('Get chat messages error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ orderId: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { orderId } = await params;
    const body = await request.json();
    const { message } = body;

    if (!message || !message.trim()) {
      return NextResponse.json(
        { error: 'Message content is required' },
        { status: 400 }
      );
    }

    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { customer: true, merchant: true, driver: true },
    });

    if (!order) {
      return NextResponse.json({ error: 'Order not found' }, { status: 404 });
    }

    // Check if user is part of this order
    let senderRole = authUser.role;
    const merchant = await db.merchant.findUnique({ where: { userId: authUser.userId } });
    const driver = await db.driver.findUnique({ where: { userId: authUser.userId } });

    const isParticipant =
      order.customer.userId === authUser.userId ||
      (merchant && merchant.id === order.merchantId) ||
      (driver && driver.id === order.driverId) ||
      authUser.role === 'ADMIN';

    if (!isParticipant) {
      return NextResponse.json(
        { error: 'You are not authorized to send messages for this order' },
        { status: 403 }
      );
    }

    // Determine sender role context
    if (merchant && merchant.id === order.merchantId) {
      senderRole = 'MERCHANT';
    } else if (driver && driver.id === order.driverId) {
      senderRole = 'DRIVER';
    } else if (order.customer.userId === authUser.userId) {
      senderRole = 'CUSTOMER';
    }

    const chatMessage = await db.chatMessage.create({
      data: {
        orderId,
        senderId: authUser.userId,
        senderRole,
        message: message.trim(),
      },
      include: {
        sender: {
          select: { id: true, name: true, role: true, avatar: true },
        },
      },
    });

    return NextResponse.json({ message: chatMessage }, { status: 201 });
  } catch (error: unknown) {
    console.error('Send chat message error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

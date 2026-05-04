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
    const period = searchParams.get('period') || '30'; // days

    const since = new Date();
    since.setDate(since.getDate() - parseInt(period));

    // Run all queries in parallel
    const [
      totalUsers,
      totalCustomers,
      totalMerchants,
      totalDrivers,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalRevenue,
      recentOrders,
      activeCities,
    ] = await Promise.all([
      // Total users
      db.user.count(),

      // Users by role
      db.user.count({ where: { role: 'CUSTOMER' } }),
      db.user.count({ where: { role: 'MERCHANT' } }),
      db.user.count({ where: { role: 'DRIVER' } }),

      // Total orders
      db.order.count(),

      // Orders by status
      db.order.count({ where: { status: 'PENDING' } }),
      db.order.count({ where: { status: 'DELIVERED' } }),
      db.order.count({ where: { status: 'CANCELLED' } }),

      // Total revenue (from completed orders)
      db.order.aggregate({
        where: { status: 'DELIVERED', paymentStatus: 'PAID' },
        _sum: { total: true },
      }),

      // Recent orders (last 10)
      db.order.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          customer: { include: { user: { select: { name: true } } } },
          merchant: { select: { name: true } },
        },
      }),

      // Active cities count
      db.zoneCity.count({ where: { isActive: true } }),
    ]);

    // Orders in the period
    const ordersInPeriod = await db.order.count({
      where: { createdAt: { gte: since } },
    });

    // Revenue in the period
    const revenueInPeriod = await db.order.aggregate({
      where: {
        status: 'DELIVERED',
        paymentStatus: 'PAID',
        createdAt: { gte: since },
      },
      _sum: { total: true },
    });

    // New users in the period
    const newUsersInPeriod = await db.user.count({
      where: { createdAt: { gte: since } },
    });

    // Daily orders for the period (last 7 days)
    const dailyOrdersData: { date: string; count: number; revenue: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const [dayOrders, dayRevenue] = await Promise.all([
        db.order.count({
          where: {
            createdAt: { gte: dayStart, lte: dayEnd },
          },
        }),
        db.order.aggregate({
          where: {
            status: 'DELIVERED',
            paymentStatus: 'PAID',
            createdAt: { gte: dayStart, lte: dayEnd },
          },
          _sum: { total: true },
        }),
      ]);

      dailyOrdersData.push({
        date: dayStart.toISOString().split('T')[0],
        count: dayOrders,
        revenue: dayRevenue._sum.total || 0,
      });
    }

    // Top merchants by order count
    const topMerchants = await db.merchant.findMany({
      take: 5,
      orderBy: { totalOrders: 'desc' },
      select: {
        id: true,
        name: true,
        rating: true,
        totalOrders: true,
        isOpen: true,
      },
    });

    // Top drivers by completed deliveries
    const topDrivers = await db.driver.findMany({
      take: 5,
      orderBy: { totalOrders: 'desc' },
      select: {
        id: true,
        user: { select: { name: true, phone: true } },
        rating: true,
        totalOrders: true,
        isOnline: true,
        vehicleType: true,
      },
    });

    return NextResponse.json({
      overview: {
        totalUsers,
        totalCustomers,
        totalMerchants,
        totalDrivers,
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalRevenue: totalRevenue._sum.total || 0,
        revenueInPeriod: revenueInPeriod._sum.total || 0,
        ordersInPeriod,
        newUsersInPeriod,
        activeCities,
      },
      dailyOrders: dailyOrdersData,
      recentOrders,
      topMerchants,
      topDrivers,
    });
  } catch (error: unknown) {
    console.error('Analytics error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

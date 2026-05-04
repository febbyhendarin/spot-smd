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
    const role = searchParams.get('role') || 'MERCHANT';
    const search = searchParams.get('search');
    const type = searchParams.get('type');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const skip = (page - 1) * limit;

    // Build where clause for user role
    const roleFilter: Record<string, unknown> = {};
    if (role === 'MERCHANT') {
      roleFilter.merchant = { isNot: null };
    } else if (role === 'DRIVER') {
      roleFilter.driver = { isNot: null };
    }

    // Search filter on user
    const searchFilter = search
      ? {
          user: {
            OR: [
              { name: { contains: search } },
              { phone: { contains: search } },
              { email: { contains: search } },
            ],
          },
        }
      : {};

    // Type filter
    const typeFilter = type ? { type } : {};

    const [transactions, total] = await Promise.all([
      db.walletTransaction.findMany({
        where: {
          wallet: {
            user: { ...roleFilter },
          },
          ...searchFilter,
          ...typeFilter,
        },
        include: {
          wallet: {
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  phone: true,
                  email: true,
                  avatar: true,
                  merchant: { select: { id: true, name: true } },
                  driver: { select: { id: true, vehicleType: true, vehiclePlate: true, isOnline: true } },
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.walletTransaction.count({
        where: {
          wallet: {
            user: { ...roleFilter },
          },
          ...searchFilter,
          ...typeFilter,
        },
      }),
    ]);

    // Compute summary stats
    const allTxForStats = await db.walletTransaction.findMany({
      where: {
        wallet: {
          user: { ...roleFilter },
        },
      },
      select: { amount: true },
    });

    const totalIncome = allTxForStats.filter(t => t.amount > 0).reduce((s, t) => s + t.amount, 0);
    const totalExpense = allTxForStats.filter(t => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

    return NextResponse.json({
      transactions,
      summary: {
        totalIncome: Math.round(totalIncome),
        totalExpense: Math.round(totalExpense),
        netFlow: Math.round(totalIncome - totalExpense),
        totalTransactions: allTxForStats.length,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List wallet transactions error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

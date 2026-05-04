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
    const period = parseInt(searchParams.get('period') || '7');

    const since = new Date();
    since.setDate(since.getDate() - period);
    since.setHours(0, 0, 0, 0);

    // === OVERVIEW: total balances ===
    const [allWallets, merchantWallets, driverWallets] = await Promise.all([
      db.wallet.findMany({
        select: { id: true, balance: true, userId: true },
      }),
      db.wallet.findMany({
        where: { user: { role: 'MERCHANT' } },
        select: { id: true, balance: true, userId: true },
      }),
      db.wallet.findMany({
        where: { user: { role: 'DRIVER' } },
        select: { id: true, balance: true, userId: true },
      }),
    ]);

    const totalMerchantBalance = merchantWallets.reduce((s, w) => s + w.balance, 0);
    const totalDriverBalance = driverWallets.reduce((s, w) => s + w.balance, 0);
    const totalAllBalance = allWallets.reduce((s, w) => s + w.balance, 0);

    // === PERIOD STATS ===
    const periodTransactions = await db.walletTransaction.findMany({
      where: { createdAt: { gte: since } },
      select: { amount: true, type: true, createdAt: true },
    });

    const periodIncome = periodTransactions
      .filter((t) => t.amount > 0)
      .reduce((s, t) => s + t.amount, 0);
    const periodExpense = periodTransactions
      .filter((t) => t.amount < 0)
      .reduce((s, t) => s + Math.abs(t.amount), 0);

    // === DAILY FLOW (last N days) ===
    const dailyFlow: { date: string; income: number; expense: number; net: number }[] = [];
    for (let i = period - 1; i >= 0; i--) {
      const dayStart = new Date();
      dayStart.setDate(dayStart.getDate() - i);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const dayTx = await db.walletTransaction.findMany({
        where: { createdAt: { gte: dayStart, lte: dayEnd } },
        select: { amount: true },
      });

      const dayIncome = dayTx.filter((t) => t.amount > 0).reduce((s, t) => s + t.amount, 0);
      const dayExpense = dayTx.filter((t) => t.amount < 0).reduce((s, t) => s + Math.abs(t.amount), 0);

      dailyFlow.push({
        date: dayStart.toISOString().split('T')[0],
        income: Math.round(dayIncome),
        expense: Math.round(dayExpense),
        net: Math.round(dayIncome - dayExpense),
      });
    }

    // === TYPE BREAKDOWN ===
    const allTransactions = await db.walletTransaction.findMany({
      select: { type: true, amount: true },
    });

    const typeMap = new Map<string, { count: number; totalAmount: number }>();
    for (const tx of allTransactions) {
      const existing = typeMap.get(tx.type) || { count: 0, totalAmount: 0 };
      existing.count += 1;
      existing.totalAmount += Math.abs(tx.amount);
      typeMap.set(tx.type, existing);
    }

    const typeBreakdown = Array.from(typeMap.entries())
      .map(([type, data]) => ({ type, count: data.count, totalAmount: Math.round(data.totalAmount) }))
      .sort((a, b) => b.totalAmount - a.totalAmount);

    // === TOP WALLETS by balance ===
    const topWalletsRaw = await db.wallet.findMany({
      take: 10,
      orderBy: { balance: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            role: true,
            merchant: { select: { name: true } },
            driver: { select: { vehicleType: true, vehiclePlate: true } },
          },
        },
      },
    });

    const topWallets = topWalletsRaw.map((w) => ({
      walletId: w.id,
      userId: w.user.id,
      name: w.user.name,
      role: w.user.role,
      balance: w.balance,
      merchantName: w.user.merchant?.name || null,
      vehicleType: w.user.driver?.vehicleType || null,
      vehiclePlate: w.user.driver?.vehiclePlate || null,
    }));

    // === ADMIN ACTIONS in period ===
    const adminActions = await db.walletTransaction.count({
      where: {
        createdAt: { gte: since },
        type: { in: ['ADMIN_TOPUP', 'ADMIN_DEDUCT'] },
      },
    });

    return NextResponse.json({
      overview: {
        totalMerchantBalance: Math.round(totalMerchantBalance),
        totalDriverBalance: Math.round(totalDriverBalance),
        totalAllBalance: Math.round(totalAllBalance),
        totalWallets: allWallets.length,
        merchantWallets: merchantWallets.length,
        driverWallets: driverWallets.length,
      },
      periodStats: {
        totalIncome: Math.round(periodIncome),
        totalExpense: Math.round(periodExpense),
        netFlow: Math.round(periodIncome - periodExpense),
        totalTransactions: periodTransactions.length,
        adminActions,
      },
      dailyFlow,
      typeBreakdown,
      topWallets,
    });
  } catch (error: unknown) {
    console.error('Wallet report error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

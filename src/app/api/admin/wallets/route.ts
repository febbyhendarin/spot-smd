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

    const searchFilter = search
      ? {
          OR: [
            { name: { contains: search } },
            { phone: { contains: search } },
            { email: { contains: search } },
          ],
        }
      : {};

    const userWhere = { ...roleFilter, ...searchFilter };

    const [wallets, total] = await Promise.all([
      db.wallet.findMany({
        where: {
          user: userWhere,
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              phone: true,
              email: true,
              avatar: true,
              isActive: true,
              merchant: {
                select: { id: true, name: true },
              },
              driver: {
                select: { id: true, vehicleType: true, vehiclePlate: true, isOnline: true },
              },
            },
          },
          _count: {
            select: { transactions: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.wallet.count({
        where: {
          user: userWhere,
        },
      }),
    ]);

    const totalBalance = wallets.reduce((sum, w) => sum + w.balance, 0);

    return NextResponse.json({
      wallets,
      totalBalance,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List wallets error:', error);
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

    if (authUser.role !== 'ADMIN') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const body = await request.json();
    const { walletId, amount, type, description } = body;

    if (!walletId) {
      return NextResponse.json({ error: 'walletId is required' }, { status: 400 });
    }

    if (!amount || amount === 0) {
      return NextResponse.json({ error: 'Valid non-zero amount is required' }, { status: 400 });
    }

    if (!type || !['TOPUP', 'DEDUCT'].includes(type)) {
      return NextResponse.json({ error: 'Type must be TOPUP or DEDUCT' }, { status: 400 });
    }

    const wallet = await db.wallet.findUnique({
      where: { id: walletId },
      include: {
        user: { select: { id: true, name: true, role: true } },
      },
    });

    if (!wallet) {
      return NextResponse.json({ error: 'Wallet not found' }, { status: 404 });
    }

    // Prevent negative balance on deduct
    if (type === 'DEDUCT' && wallet.balance < amount) {
      return NextResponse.json(
        { error: `Saldo tidak cukup. Saldo saat ini: Rp ${Math.round(wallet.balance).toLocaleString('id-ID')}` },
        { status: 400 }
      );
    }

    const adjustedAmount = type === 'DEDUCT' ? -amount : amount;

    const updatedWallet = await db.$transaction(async (tx) => {
      const updated = await tx.wallet.update({
        where: { id: walletId },
        data: {
          balance: { increment: adjustedAmount },
        },
      });

      const transaction = await tx.walletTransaction.create({
        data: {
          walletId,
          type: type === 'DEDUCT' ? 'ADMIN_DEDUCT' : 'ADMIN_TOPUP',
          amount: adjustedAmount,
          description: description || `${type === 'DEDUCT' ? 'Potongan' : 'Top up'} oleh admin untuk ${wallet.user.name}`,
        },
      });

      return { wallet: updated, transaction };
    });

    return NextResponse.json({
      message: `Wallet ${type === 'DEDUCT' ? 'dikurangi' : 'ditambah'} berhasil`,
      balance: updatedWallet.wallet.balance,
      transaction: updatedWallet.transaction,
    });
  } catch (error: unknown) {
    console.error('Adjust wallet error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const promos = await db.promo.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(promos);
  } catch (error: any) {
    return NextResponse.json({ message: 'Failed to fetch promos' }, { status: 500 });
  }
}

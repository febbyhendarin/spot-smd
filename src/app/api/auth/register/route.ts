import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { db } from '@/lib/db';
import { generateToken } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      email,
      password,
      name,
      phone,
      role = 'CUSTOMER',
      zoneCityId,
      address,
      latitude,
      longitude,
      // Merchant fields
      merchantName,
      description,
      // Driver fields
      vehicleType,
      vehiclePlate,
    } = body;

    // Validate required fields
    if (!email || !password || !name) {
      return NextResponse.json(
        { error: 'Email, password, and name are required' },
        { status: 400 }
      );
    }

    if (!['CUSTOMER', 'MERCHANT', 'DRIVER'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be CUSTOMER, MERCHANT, or DRIVER' },
        { status: 400 }
      );
    }

    // Check if email already exists
    const existingUser = await db.user.findUnique({ where: { email } });
    if (existingUser) {
      return NextResponse.json(
        { error: 'Email already registered' },
        { status: 409 }
      );
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Create User
    const user = await db.user.create({
      data: {
        email,
        password: hashedPassword,
        name,
        phone: phone || null,
        role,
      },
    });

    let profile = null;

    if (role === 'CUSTOMER') {
      profile = await db.customer.create({
        data: {
          userId: user.id,
          zoneCityId: zoneCityId || null,
          address: address || null,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
        },
      });
    } else if (role === 'MERCHANT') {
      if (!merchantName) {
        await db.user.delete({ where: { id: user.id } });
        return NextResponse.json(
          { error: 'merchantName is required for MERCHANT role' },
          { status: 400 }
        );
      }
      profile = await db.merchant.create({
        data: {
          userId: user.id,
          zoneCityId: zoneCityId || null,
          name: merchantName,
          description: description || null,
          address: address || null,
          latitude: latitude ? parseFloat(latitude) : null,
          longitude: longitude ? parseFloat(longitude) : null,
        },
      });
    } else if (role === 'DRIVER') {
      profile = await db.driver.create({
        data: {
          userId: user.id,
          zoneCityId: zoneCityId || null,
          vehicleType: vehicleType || 'motorcycle',
          vehiclePlate: vehiclePlate || null,
        },
      });
    }

    // Create Wallet
    const wallet = await db.wallet.create({
      data: {
        userId: user.id,
      },
    });

    // Generate JWT
    const token = generateToken(user.id, user.role);

    return NextResponse.json(
      {
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          phone: user.phone,
          role: user.role,
          createdAt: user.createdAt,
        },
        token,
        profile,
        wallet,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error('Registration error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '20');

    const where: Record<string, unknown> = {};

    // Role-based filtering
    if (authUser.role === 'CUSTOMER') {
      const customer = await db.customer.findUnique({ where: { userId: authUser.userId } });
      if (!customer) {
        return NextResponse.json({ error: 'Customer profile not found' }, { status: 401 });
      }
      where.customerId = customer.id;
    } else if (authUser.role === 'MERCHANT') {
      const merchant = await db.merchant.findUnique({ where: { userId: authUser.userId } });
      if (!merchant) {
        return NextResponse.json({ error: 'Merchant profile not found' }, { status: 401 });
      }
      where.merchantId = merchant.id;
    } else if (authUser.role === 'DRIVER') {
      const driver = await db.driver.findUnique({ where: { userId: authUser.userId } });
      if (!driver) {
        return NextResponse.json({ error: 'Driver profile not found' }, { status: 401 });
      }
      where.driverId = driver.id;
    }
    // ADMIN sees all orders - no additional filtering

    if (status) {
      where.status = status;
    }

    const skip = (page - 1) * limit;

    const [orders, total] = await Promise.all([
      db.order.findMany({
        where,
        include: {
          customer: { include: { user: { select: { id: true, name: true, phone: true, avatar: true } } } },
          merchant: {
            include: {
              user: { select: { id: true, name: true, phone: true } },
            },
          },
          driver: {
            include: {
              user: { select: { id: true, name: true, phone: true, avatar: true } },
            },
          },
          items: {
            include: {
              menuItem: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      db.order.count({ where }),
    ]);

    return NextResponse.json({
      orders,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: unknown) {
    console.error('List orders error:', error);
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

    if (authUser.role !== 'CUSTOMER') {
      return NextResponse.json(
        { error: 'Only customers can create orders' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      merchantId,
      items,
      destinationAddress,
      destinationLat,
      destinationLng,
      notes,
      paymentMethod = 'WALLET',
      danaTalangan: danaTalanganInput = 0,
    } = body;

    // Validate
    if (!merchantId || !items || !items.length || !destinationAddress) {
      return NextResponse.json(
        { error: 'merchantId, items, and destinationAddress are required' },
        { status: 400 }
      );
    }

    // Validate destination coordinates
    const destLatParsed = parseFloat(String(destinationLat));
    const destLngParsed = parseFloat(String(destinationLng));
    if (isNaN(destLatParsed) || isNaN(destLngParsed)) {
      return NextResponse.json(
        { error: 'Valid destination coordinates are required' },
        { status: 400 }
      );
    }

    // Get customer profile
    const customer = await db.customer.findUnique({
      where: { userId: authUser.userId },
    });
    if (!customer) {
      return NextResponse.json({ error: 'Customer profile not found' }, { status: 404 });
    }

    // Get merchant with location
    const merchant = await db.merchant.findUnique({
      where: { id: merchantId },
    });
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    if (!merchant.isOpen) {
      return NextResponse.json({ error: 'Merchant is currently closed' }, { status: 400 });
    }

    // Use zone city coordinates as fallback if merchant has no lat/lng
    let merchantLat = merchant.latitude;
    let merchantLng = merchant.longitude;
    if (merchantLat === null || merchantLng === null) {
      const zoneCity = await db.zoneCity.findUnique({ where: { id: merchant.zoneCityId || '' } });
      if (zoneCity) {
        merchantLat = zoneCity.latitude;
        merchantLng = zoneCity.longitude;
      }
    }
    if (!merchantLat || !merchantLng) {
      return NextResponse.json(
        { error: 'Merchant location not available' },
        { status: 400 }
      );
    }

    // Validate menu items and calculate subtotal
    let subtotal = 0;
    const orderItemsData: {
      menuItemId: string;
      quantity: number;
      price: number;
      notes?: string;
    }[] = [];

    for (const item of items) {
      const menuItem = await db.menuItem.findUnique({
        where: { id: item.menuItemId },
      });
      if (!menuItem || menuItem.merchantId !== merchantId) {
        return NextResponse.json(
          { error: `Menu item ${item.menuItemId} not found` },
          { status: 404 }
        );
      }
      if (!menuItem.isAvailable) {
        return NextResponse.json(
          { error: `Menu item ${menuItem.name} is not available` },
          { status: 400 }
        );
      }
      if (!item.quantity || item.quantity < 1) {
        return NextResponse.json(
          { error: `Invalid quantity for ${menuItem.name}` },
          { status: 400 }
        );
      }
      subtotal += menuItem.price * item.quantity;
      orderItemsData.push({
        menuItemId: item.menuItemId,
        quantity: item.quantity,
        price: menuItem.price,
        notes: item.notes || null,
      });
    }

    // Get settings for tax and service fee
    const settings = await db.appSetting.findMany();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    const taxRate = parseFloat(settingsMap['taxRate'] || settingsMap['tax_rate'] || '10');
    const serviceFeeRate = parseFloat(settingsMap['service_fee_rate'] || '5');
    const baseDeliveryFee = parseFloat(settingsMap['base_delivery_fee'] || settingsMap['baseDeliveryFee'] || '5000');

    const tax = subtotal * (taxRate / 100);
    // serviceFee is a percentage of subtotal
    const serviceFee = Math.round(subtotal * (serviceFeeRate / 100));

    // Calculate delivery fee using OSRM with Haversine fallback
    let deliveryFee = baseDeliveryFee;
    let routePolyline: string | null = null;
    let estimatedDistance: number | null = null;
    let estimatedTime: number | null = null;

    // Haversine formula for straight-line distance
    const R = 6371000;
    const dLat = ((destLatParsed - merchantLat) * Math.PI) / 180;
    const dLng = ((destLngParsed - merchantLng) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((merchantLat * Math.PI) / 180) * Math.cos((destLatParsed * Math.PI) / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const straightLineMeters = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    const perKmRate = parseFloat(settingsMap['delivery_fee_per_km'] || '2000');
    const maxDeliveryFee = parseFloat(settingsMap['max_delivery_fee'] || '50000');

    try {
      const pickupLat = merchantLat;
      const pickupLng = merchantLng;
      const destLat = destLatParsed;
      const destLng = destLngParsed;

      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${pickupLng},${pickupLat};${destLng},${destLat}?overview=full&geometries=polyline`;
      const osrmResponse = await fetch(osrmUrl, { signal: AbortSignal.timeout(8000) });
      const osrmData = await osrmResponse.json();

      if (osrmData.code === 'Ok' && osrmData.routes?.length > 0) {
        const route = osrmData.routes[0];
        const osrmDistance = route.distance; // meters

        // Sanity check: OSRM distance should not exceed 3x straight-line distance
        // This prevents unreasonable routing (e.g., going through distant bridges)
        const maxReasonableDistance = straightLineMeters * 3;
        if (osrmDistance <= maxReasonableDistance) {
          routePolyline = route.geometry;
          estimatedDistance = osrmDistance;
          estimatedTime = route.duration;
        } else {
          // OSRM route is unreasonably long, use straight-line estimate
          estimatedDistance = straightLineMeters * 1.3;
          estimatedTime = (estimatedDistance / 1000) / 25 * 3600; // ~25 km/h city avg
        }

        // Delivery fee based on distance (base + per km), capped
        const distanceKm = estimatedDistance / 1000;
        deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
        deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
      } else {
        // No OSRM route found, use Haversine estimate
        estimatedDistance = straightLineMeters * 1.3;
        estimatedTime = (estimatedDistance / 1000) / 25 * 3600;
        const distanceKm = estimatedDistance / 1000;
        deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
        deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
      }
    } catch (osrmError) {
      console.warn('OSRM fetch failed, using Haversine estimate:', osrmError);
      estimatedDistance = straightLineMeters * 1.3;
      estimatedTime = (estimatedDistance / 1000) / 25 * 3600;
      const distanceKm = estimatedDistance / 1000;
      deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
      deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
    }

    // danaTalangan: use the actual amount from customer (number), or if boolean=true, calculate 5%
    let danaTalanganFee = 0;
    if (typeof danaTalanganInput === 'number' && danaTalanganInput > 0) {
      danaTalanganFee = Math.round(danaTalanganInput);
    } else if (danaTalanganInput === true) {
      danaTalanganFee = Math.round((subtotal + deliveryFee + tax + serviceFee) * 0.05);
    }
    const total = subtotal + deliveryFee + tax + serviceFee + danaTalanganFee;

    // Generate order number
    const orderNumber = `SPOT-${Date.now()}`;

    // Check wallet balance if paying with wallet
    if (paymentMethod === 'WALLET') {
      const wallet = await db.wallet.findUnique({ where: { userId: authUser.userId } });
      if (!wallet || wallet.balance < total) {
        return NextResponse.json(
          { error: 'Insufficient wallet balance' },
          { status: 400 }
        );
      }
    }

    // Create order in transaction
    const order = await db.$transaction(async (tx) => {
      // Create order
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          merchantId,
          status: 'PENDING',
          subtotal,
          deliveryFee,
          tax,
          serviceFee,
          danaTalangan: danaTalanganFee,
          total,
          paymentMethod,
          paymentStatus: paymentMethod === 'WALLET' ? 'PAID' : 'PENDING',
          pickupAddress: merchant.address || `${merchant.name}`,
          pickupLat: merchantLat,
          pickupLng: merchantLng,
          destinationAddress,
          destinationLat: destLatParsed,
          destinationLng: destLngParsed,
          routePolyline,
          estimatedDistance,
          estimatedTime,
          notes: notes || null,
        },
        include: {
          customer: true,
          merchant: true,
          items: { include: { menuItem: true } },
        },
      });

      // Create order items
      for (const itemData of orderItemsData) {
        await tx.orderItem.create({
          data: {
            orderId: newOrder.id,
            ...itemData,
          },
        });
      }

      // Create initial status history
      await tx.orderStatus.create({
        data: {
          orderId: newOrder.id,
          status: 'PENDING',
          note: 'Order created',
        },
      });

      // Deduct from wallet if WALLET payment
      if (paymentMethod === 'WALLET') {
        await tx.wallet.update({
          where: { userId: authUser.userId },
          data: {
            balance: {
              decrement: total,
            },
          },
        });

        await tx.walletTransaction.create({
          data: {
            walletId: (await tx.wallet.findUnique({ where: { userId: authUser.userId } }))!.id,
            type: 'PAYMENT',
            amount: -total,
            description: `Payment for order ${orderNumber}`,
            referenceId: newOrder.id,
          },
        });
      }

      return newOrder;
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: unknown) {
    console.error('Create order error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

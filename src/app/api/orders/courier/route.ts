import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    if (authUser.role !== 'CUSTOMER') {
      return NextResponse.json(
        { error: 'Only customers can create courier orders' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      pickupAddress,
      pickupLat,
      pickupLng,
      destinationAddress,
      destinationLat,
      destinationLng,
      notes,
      paymentMethod = 'CASH',
      danaTalangan: danaTalanganInput = 0,
    } = body;

    // Validate
    if (!pickupAddress || !destinationAddress) {
      return NextResponse.json(
        { error: 'pickupAddress and destinationAddress are required' },
        { status: 400 }
      );
    }

    // Validate pickup coordinates
    const pickupLatParsed = parseFloat(String(pickupLat));
    const pickupLngParsed = parseFloat(String(pickupLng));
    if (isNaN(pickupLatParsed) || isNaN(pickupLngParsed)) {
      return NextResponse.json(
        { error: 'Valid pickup coordinates are required' },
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
      return NextResponse.json({ error: 'Customer profile not found' }, { status: 401 });
    }

    // Haversine formula for straight-line distance
    const R = 6371000;
    const dLat = ((destLatParsed - pickupLatParsed) * Math.PI) / 180;
    const dLng = ((destLngParsed - pickupLngParsed) * Math.PI) / 180;
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos((pickupLatParsed * Math.PI) / 180) * Math.cos((destLatParsed * Math.PI) / 180) *
      Math.sin(dLng / 2) * Math.sin(dLng / 2);
    const straightLineMeters = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    // Get settings
    const settings = await db.appSetting.findMany();
    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    const baseDeliveryFee = parseFloat(settingsMap['base_delivery_fee'] || '5000');
    const perKmRate = parseFloat(settingsMap['delivery_fee_per_km'] || '2000');
    const maxDeliveryFee = parseFloat(settingsMap['max_delivery_fee'] || '50000');
    const serviceFeeRate = parseFloat(settingsMap['service_fee_rate'] || '5');
    const taxRate = parseFloat(settingsMap['taxRate'] || settingsMap['tax_rate'] || '10');

    let deliveryFee = baseDeliveryFee;
    let estimatedDistance: number | null = null;
    let estimatedTime: number | null = null;
    let routePolyline: string | null = null;

    // Calculate delivery fee using OSRM with Haversine fallback
    try {
      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${pickupLngParsed},${pickupLatParsed};${destLngParsed},${destLatParsed}?overview=full&geometries=polyline`;
      const osrmResponse = await fetch(osrmUrl, { signal: AbortSignal.timeout(8000) });
      const osrmData = await osrmResponse.json();

      if (osrmData.code === 'Ok' && osrmData.routes?.length > 0) {
        const route = osrmData.routes[0];
        const osrmDistance = route.distance;
        const maxReasonableDistance = straightLineMeters * 3;
        if (osrmDistance <= maxReasonableDistance) {
          routePolyline = route.geometry;
          estimatedDistance = Math.round(osrmDistance);
          estimatedTime = Math.round(route.duration);
        } else {
          estimatedDistance = Math.round(straightLineMeters * 1.3);
          estimatedTime = Math.round((estimatedDistance / 1000) / 25 * 3600);
        }
        const distanceKm = estimatedDistance / 1000;
        deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
        deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
      } else {
        estimatedDistance = Math.round(straightLineMeters * 1.3);
        estimatedTime = Math.round((estimatedDistance / 1000) / 25 * 3600);
        const distanceKm = estimatedDistance / 1000;
        deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
        deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
      }
    } catch {
      estimatedDistance = Math.round(straightLineMeters * 1.3);
      estimatedTime = Math.round((estimatedDistance / 1000) / 25 * 3600);
      const distanceKm = estimatedDistance / 1000;
      deliveryFee = baseDeliveryFee + (distanceKm * perKmRate);
      deliveryFee = Math.max(baseDeliveryFee, Math.min(maxDeliveryFee, deliveryFee));
    }

    // Round delivery fee
    deliveryFee = Math.round(deliveryFee);

    // Calculate tax on delivery fee (for courier, subtotal=0, so tax is on deliveryFee)
    const tax = Math.round(deliveryFee * (taxRate / 100));

    // Calculate service fee (percentage of delivery fee)
    const serviceFee = Math.round(deliveryFee * (serviceFeeRate / 100));

    // Handle dana talangan
    let danaTalanganFee = 0;
    if (typeof danaTalanganInput === 'number' && danaTalanganInput > 0) {
      danaTalanganFee = Math.round(danaTalanganInput);
    } else if (danaTalanganInput === true) {
      danaTalanganFee = Math.round((deliveryFee + tax + serviceFee) * 0.05);
    }

    const total = deliveryFee + tax + serviceFee + danaTalanganFee;

    // Generate order number
    const orderNumber = `SPOT-KR-${Date.now()}`;

    // Create order
    const order = await db.$transaction(async (tx) => {
      const newOrder = await tx.order.create({
        data: {
          orderNumber,
          customerId: customer.id,
          merchantId: null,
          status: 'PENDING',
          subtotal: 0,
          deliveryFee,
          tax,
          serviceFee,
          danaTalangan: danaTalanganFee,
          total,
          paymentMethod,
          paymentStatus: 'PENDING',
          pickupAddress,
          pickupLat: pickupLatParsed,
          pickupLng: pickupLngParsed,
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
        },
      });

      await tx.orderStatus.create({
        data: {
          orderId: newOrder.id,
          status: 'PENDING',
          note: 'Courier order created',
        },
      });

      return newOrder;
    });

    return NextResponse.json({ order }, { status: 201 });
  } catch (error: unknown) {
    console.error('Create courier order error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ merchantId: string }> }
) {
  try {
    const { merchantId } = await params;

    const merchant = await db.merchant.findUnique({
      where: { id: merchantId },
    });

    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    const categories = await db.menuCategory.findMany({
      where: { merchantId },
      include: {
        items: {
          orderBy: { name: 'asc' },
        },
      },
      orderBy: { sortOrder: 'asc' },
    });

    // Ungrouped items (no category)
    const ungroupedItems = await db.menuItem.findMany({
      where: {
        merchantId,
        categoryId: null,
      },
      orderBy: { name: 'asc' },
    });

    return NextResponse.json({
      categories,
      ungroupedItems,
    });
  } catch (error: unknown) {
    console.error('Get menu error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ merchantId: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { merchantId } = await params;

    // Verify merchant ownership
    const merchant = await db.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    if (merchant.userId !== authUser.userId && authUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only the merchant owner can create menu items' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, description, price, image, categoryId, isAvailable } = body;

    const parsedPrice = parseFloat(price);
    if (!name || isNaN(parsedPrice)) {
      return NextResponse.json(
        { error: 'name and valid price are required' },
        { status: 400 }
      );
    }

    // Validate category belongs to this merchant
    if (categoryId) {
      const category = await db.menuCategory.findUnique({
        where: { id: categoryId },
      });
      if (!category || category.merchantId !== merchantId) {
        return NextResponse.json(
          { error: 'Category not found or does not belong to this merchant' },
          { status: 400 }
        );
      }
    }

    const menuItem = await db.menuItem.create({
      data: {
        merchantId,
        name,
        description: description || null,
        price: parsedPrice,
        image: image || null,
        categoryId: categoryId || null,
        isAvailable: isAvailable !== undefined ? isAvailable : true,
      },
    });

    return NextResponse.json(menuItem, { status: 201 });
  } catch (error: unknown) {
    console.error('Create menu item error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ merchantId: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { merchantId } = await params;

    const merchant = await db.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    if (merchant.userId !== authUser.userId && authUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only the merchant owner can update menu items' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { id, name, description, price, image, categoryId, isAvailable } = body;

    if (!id) {
      return NextResponse.json(
        { error: 'Menu item id is required' },
        { status: 400 }
      );
    }

    const menuItem = await db.menuItem.findUnique({ where: { id } });
    if (!menuItem || menuItem.merchantId !== merchantId) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 });
    }

    // Validate category belongs to this merchant
    if (categoryId) {
      const category = await db.menuCategory.findUnique({ where: { id: categoryId } });
      if (!category || category.merchantId !== merchantId) {
        return NextResponse.json(
          { error: 'Category not found or does not belong to this merchant' },
          { status: 400 }
        );
      }
    }

    const updated = await db.menuItem.update({
      where: { id },
      data: {
        ...(name !== undefined && { name }),
        ...(description !== undefined && { description }),
        ...(price !== undefined && { price: parseFloat(price) }),
        ...(image !== undefined && { image }),
        ...(categoryId !== undefined && { categoryId }),
        ...(isAvailable !== undefined && { isAvailable }),
      },
    });

    return NextResponse.json(updated);
  } catch (error: unknown) {
    console.error('Update menu item error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ merchantId: string }> }
) {
  try {
    const authUser = getAuthUser(request);
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { merchantId } = await params;

    const merchant = await db.merchant.findUnique({ where: { id: merchantId } });
    if (!merchant) {
      return NextResponse.json({ error: 'Merchant not found' }, { status: 404 });
    }

    if (merchant.userId !== authUser.userId && authUser.role !== 'ADMIN') {
      return NextResponse.json(
        { error: 'Only the merchant owner can delete menu items' },
        { status: 403 }
      );
    }

    const { searchParams } = new URL(request.url);
    const menuItemId = searchParams.get('id');

    if (!menuItemId) {
      return NextResponse.json(
        { error: 'Menu item id query parameter is required' },
        { status: 400 }
      );
    }

    const menuItem = await db.menuItem.findUnique({ where: { id: menuItemId } });
    if (!menuItem || menuItem.merchantId !== merchantId) {
      return NextResponse.json({ error: 'Menu item not found' }, { status: 404 });
    }

    await db.menuItem.delete({ where: { id: menuItemId } });

    return NextResponse.json({ message: 'Menu item deleted successfully' });
  } catch (error: unknown) {
    console.error('Delete menu item error:', error);
    const message = error instanceof Error ? error.message : 'Internal server error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

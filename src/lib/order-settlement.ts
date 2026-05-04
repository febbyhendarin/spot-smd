import { db } from '@/lib/db';
import type { Prisma } from '@prisma/client';

interface SettlementInput {
  tx: Prisma.TransactionClient;
  orderId: string;
  orderNumber: string;
  driverId: string;
  merchantId: string | null;
  subtotal: number;
  deliveryFee: number;
}

/**
 * Settle wallets when an order is delivered.
 * - Credits driver wallet with full delivery fee
 * - Deducts flat platform commission from driver wallet
 * - Credits merchant wallet with full subtotal
 * - Deducts flat platform commission from merchant wallet
 */
export async function settleOrderOnDelivery(input: SettlementInput) {
  const { tx, orderId, orderNumber, driverId, merchantId, subtotal, deliveryFee } = input;

  // Detect courier orders (empty merchantId)
  const isCourierOrder = !merchantId;

  // Fetch driver user ID
  const driver = await tx.driver.findUnique({
    where: { id: driverId },
    select: { userId: true },
  });

  if (!driver) return;

  // Fetch commission settings
  const settings = await tx.appSetting.findMany();
  const getSetting = (key: string, fallback: number) => {
    const s = settings.find(st => st.key === key);
    return s ? parseFloat(s.value) : fallback;
  };

  // Flat commission per transaction (Rp)
  const driverCommissionFlat = getSetting('driver_commission', 2000);

  // --- Driver Wallet (always settle for both regular and courier orders) ---
  const driverWallet = await tx.wallet.findUnique({
    where: { userId: driver.userId },
  });

  if (driverWallet) {
    // 1. Credit full delivery fee to driver
    await tx.wallet.update({
      where: { id: driverWallet.id },
      data: { balance: { increment: deliveryFee } },
    });
    await tx.walletTransaction.create({
      data: {
        walletId: driverWallet.id,
        type: 'DELIVERY_FEE',
        amount: deliveryFee,
        description: `Pendapatan ongkir pesanan #${orderNumber}`,
        referenceId: orderId,
      },
    });

    // 2. Deduct flat platform fee from driver wallet
    const driverFee = Math.min(driverCommissionFlat, deliveryFee); // Don't deduct more than earned
    if (driverFee > 0) {
      await tx.wallet.update({
        where: { id: driverWallet.id },
        data: { balance: { decrement: driverFee } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: driverWallet.id,
          type: 'DRIVER_FEE',
          amount: -driverFee,
          description: `Fee platform Rp ${driverFee.toLocaleString('id-ID')} dari ongkir pesanan #${orderNumber}`,
          referenceId: orderId,
        },
      });
    }
  }

  // --- Merchant Wallet (only for regular food orders, skip for courier) ---
  if (!isCourierOrder) {
    const merchant = await tx.merchant.findUnique({
      where: { id: merchantId! },
      select: { userId: true },
    });

    if (!merchant) return;

    // Flat commission per transaction (Rp)
    const merchantCommissionFlat = getSetting('merchant_commission', 1500);

    const merchantWallet = await tx.wallet.findUnique({
      where: { userId: merchant.userId },
    });

    if (merchantWallet) {
      // 1. Credit full subtotal to merchant
      await tx.wallet.update({
        where: { id: merchantWallet.id },
        data: { balance: { increment: subtotal } },
      });
      await tx.walletTransaction.create({
        data: {
          walletId: merchantWallet.id,
          type: 'ORDER_PAYMENT',
          amount: subtotal,
          description: `Pembayaran pesanan #${orderNumber}`,
          referenceId: orderId,
        },
      });

      // 2. Deduct flat platform fee from merchant wallet
      const merchantFee = Math.min(merchantCommissionFlat, subtotal); // Don't deduct more than earned
      if (merchantFee > 0) {
        await tx.wallet.update({
          where: { id: merchantWallet.id },
          data: { balance: { decrement: merchantFee } },
        });
        await tx.walletTransaction.create({
          data: {
            walletId: merchantWallet.id,
            type: 'MERCHANT_FEE',
            amount: -merchantFee,
            description: `Fee platform Rp ${merchantFee.toLocaleString('id-ID')} dari subtotal pesanan #${orderNumber}`,
            referenceId: orderId,
          },
        });
      }
    }
  }
}

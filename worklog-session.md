---
Task ID: 1
Agent: Main
Task: Customer Order - Fix dana talangan field

Work Log:
- Identified that checkout sends danaTalangan as number but API treated it as boolean
- Updated /api/orders/route.ts to properly handle both number (custom amount) and boolean (auto-calculate 5%) danaTalangan inputs
- Changed destructuring from `danaTalangan = false` to `danaTalangan: danaTalanganInput = 0`
- Updated fee calculation to use actual customer-entered amount or auto-calculate 5%

Stage Summary:
- Dana talangan now correctly saves the user-entered amount instead of always calculating 5%

---
Task ID: 2
Agent: Main
Task: Customer Merchant Card - Fix logo and banner not showing

Work Log:
- Updated customer-home.tsx: Merchant card now shows merchant.logo with fallback to emoji
- Updated customer-merchant-detail.tsx: Banner shows merchant.banner with gradient fallback; Logo shows merchant.logo
- Updated customer-search.tsx: Merchant card now shows merchant.logo with fallback
- Updated customer-order-tracking.tsx: Merchant info card shows merchant.logo

Stage Summary:
- All customer-facing pages now display actual merchant logo/banner when available

---
Task ID: 3
Agent: Main
Task: Driver Pesanan Masuk - Fix courier orders not detected

Work Log:
- Root cause: GET /api/driver/orders missed PENDING status and merchant zone filter failed for empty merchantId
- Rewrote GET to use Prisma OR for regular + courier order queries
- Updated POST accept: detect courier, zone validation uses customer zone, PENDING->PICKED_UP for courier
- Updated driver-orders.tsx: courier badge, pickup address, WA Pengirim, courier notes display
- Updated driver-delivery.tsx: courier-aware icons and labels
- Updated order-settlement.ts: skip merchant settlement for courier orders

Stage Summary:
- Courier orders now properly appear in driver Pesanan Masuk and can be accepted

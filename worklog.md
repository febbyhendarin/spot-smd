---
Task ID: 1
Agent: Main Orchestrator
Task: Build SPOT Platform - Complete GoFood-like Super App

Work Log:
- Designed and implemented comprehensive Prisma database schema with 18 models (User, ZoneCity, ZoneKecamatan, Customer, Merchant, Driver, MenuCategory, MenuItem, Order, OrderItem, OrderStatus, Wallet, WalletTransaction, ChatMessage, Promo, AppSetting, ActivityLog)
- Seeded database with realistic Indonesian data: 4 cities, 18 kecamatan, 12 users (admin/customer/merchant/driver), 3 merchants with 30 menu items, 3 promos, 12 wallets
- Built complete API backend with 20+ endpoints (auth, zones, merchants, orders, chat, wallet, menu, admin, OSRM routing)
- Built production-level landing page with 8 sections (navbar, hero, how it works, features, cities, CTA, footer)
- Built complete customer dashboard (9 pages: home, search, merchant detail, cart, checkout, order tracking, order history, profile, chat)
- Built complete merchant dashboard (7 pages: dashboard, menu CRUD, orders, analytics, wallet, settings, chat)
- Built complete driver dashboard (5 pages: home with online/offline, orders, delivery, earnings, chat)
- Built complete admin panel (9 pages: dashboard, users, merchants, orders, reports, fraud, zones, commission, settings)
- Built WebSocket chat service (Socket.IO on port 3004) for real-time messaging
- Implemented OSRM routing integration for delivery fee calculation and polyline decoding
- Integrated Nominatim geocoding for map address search
- Blue + White theme throughout with Tailwind CSS 4 and shadcn/ui

Stage Summary:
- Complete SPA application with 30+ pages/views
- Multi-role authentication (Customer, Merchant, Driver, Admin)
- Real-time chat via WebSocket
- OSRM route calculation and polyline decoding
- Zone-based location system (4 cities, 18 kecamatan)
- Full order lifecycle management
- Wallet system with topup and transactions
- Commission and tax configuration
- Fraud detection monitoring
- All endpoints verified working (200 responses)
- Clean lint (0 errors)

---
Task ID: 2
Agent: Main Orchestrator
Task: Fix customer profile zona/kota dropdown empty + beranda merchants not showing

Work Log:
- Diagnosed Bug 1: `/api/zones` returns raw array `[...]` but `customer-profile.tsx` expected `{ zones: [...] }` format → dropdown always empty
- Fixed profile page to handle raw array format (matching 3 other consumers: auth-dialog, merchant-settings, admin-zones)
- Diagnosed Bug 2: `/api/merchants/[id]` returned flat `{ ...merchant, menuByCategory }` but `customer-merchant-detail.tsx` expected `{ merchant: {...}, categories: [...] }` → menu items never rendered
- Fixed merchant detail API to return `{ merchant: {...}, categories: [...] }` format
- This also fixed `customer-checkout.tsx` which had the same format mismatch for pickup address
- Beranda issue was a side-effect: customer's zone (Bandung) had no merchants, and zone dropdown was empty so user couldn't switch zones

Stage Summary:
- Fixed 3 bugs: profile zones dropdown empty, merchant detail menu not showing, checkout merchant data
- All API format mismatches between frontend and backend resolved
- Clean lint (0 errors)

---
Task ID: 3
Agent: Main Orchestrator
Task: Fix POST /api/orders 400 Bad Request on checkout

Work Log:
- Diagnosed: Kopi Gerobak Barista had `latitude: null, longitude: null` → API rejected with "Merchant location not available"
- Fixed database: Updated Kopi Gerobak Barista with Samarinda coordinates (lat: -0.5022, lng: 117.1536) and address
- Improved API robustness: Added zone city coordinate fallback when merchant has no lat/lng
- Added destination coordinate validation early (before DB queries) with clear error message
- Used pre-parsed coordinates throughout to avoid NaN issues
- Used `String()` wrapper on `parseFloat()` to handle null/undefined gracefully

Stage Summary:
- Fixed checkout 400 error caused by merchant missing coordinates
- All 4 merchants now have valid lat/lng
- API gracefully falls back to zone city coords if merchant has none
- Clean lint (0 errors)

---
Task ID: 4
Agent: Main Orchestrator
Task: Add interactive map picker to customer profile and merchant settings

Work Log:
- Created shared `MapPicker` component (`src/components/shared/map-picker.tsx`) using Leaflet with dynamic import (SSR-safe)
- Features: click-to-place draggable marker, Nominatim address search with results list, GPS "Locate Me" button, reverse geocoding to auto-fill address, zone-aware map centering
- Customer profile: Replaced old text-only Nominatim dialog with full MapPicker; shows "Alamat Titik Tujuan" label with blue location badge
- Merchant settings: Added "Alamat Titik Pickup" with MapPicker; added lat/lng state + save payload; location shown in blue badge
- Added `leaflet/dist/leaflet.css` import to `layout.tsx` (was missing)
- Merchant `hasChanges()` now includes latitude/longitude comparison

Stage Summary:
- New shared `MapPicker` component with interactive Leaflet map
- Customer can pick destination point visually on map
- Merchant can pick pickup point visually on map
- Both support: click map, drag marker, search address, GPS locate, auto reverse-geocode
- Clean lint (0 errors)

---
Task ID: 5
Agent: Main Orchestrator
Task: Fix map not rendering/visible in MapPicker dialog

Work Log:
- Root cause: Leaflet inside shadcn Dialog had multiple issues: timing (dialog DOM not ready), z-index conflicts (overlay > tiles), flex-based sizing not resolving to pixels
- Rewrote MapPicker to use a fullscreen fixed overlay (`z-[9999]`) instead of Dialog — eliminates all z-index and sizing conflicts
- Map container now uses `absolute inset-0` inside a `flex-1 relative` parent with proper flex column layout
- Added 100ms initialization delay to ensure DOM is painted before Leaflet reads container dimensions
- Added loading state with spinner while map initializes
- Custom blue SVG marker icon with proper iconAnchor for accurate pin placement
- Search results as dropdown below search bar (not inside ScrollArea)
- Improved GPS "Locate Me" with toast feedback and high-accuracy mode

Stage Summary:
- Map now renders fullscreen overlay — no dialog z-index conflicts
- Map tiles, markers, and zoom controls all properly visible
- Draggable markers work correctly
- Clean lint (0 errors)

---
Task ID: 6
Agent: Main Orchestrator
Task: Fix customer "pesanan saya" - order list not showing

Work Log:
- Diagnosed: No seed orders in database (only 1 order from previous checkout test)
- Diagnosed: `/api/orders/[id]` GET returned raw order object but frontend expected `{ order: {...} }` format
- Diagnosed: `apiFetch` error handler read `error.message` but API returns `{ error: '...' }` format
- Created 7 sample orders across 3 customers with varied statuses (DELIVERED, CANCELLED, PICKED_UP, PENDING)
- Fixed `apiFetch` to read `error.error || error.message || HTTP status`
- Fixed `/api/orders/[id]` GET and PUT to return `{ order }` wrapper
- Added `user` field to `DriverProfile` type for TypeScript support
- Added "Pesanan Aktif" section on customer home page (shows in-progress orders with status icons)
- Added "Pesanan Saya" quick access button on home page when no active orders
- Verified: orders API returns 200 with correct data, single order API returns wrapped format

Stage Summary:
- Customer home now shows active orders section and quick access to order history
- Customer order history displays all orders properly
- API format mismatches resolved for orders endpoints
- Error handling in apiFetch improved
- Clean lint (0 errors)

---
Task ID: 8
Agent: Main Orchestrator
Task: Fix checkout default destination address = customer address

Work Log:
- Diagnosed: Checkout already fetched customer profile address from `/auth/me` but UX was basic — just pre-filled an Input field
- Customer default address was indistinguishable from a manually typed address
- No visual indicator showing that the address came from customer profile
- Map picker was a basic Dialog with Nominatim search + manual coordinate input (not the full MapPicker component)
- Rewrote destination address section with:
  - "Alamat Saya" (My Address) visual badge with blue border when using customer's default
  - "Gunakan Alamat Saya" (Use My Address) quick-action button to revert to default
  - Replaced basic Dialog with full MapPicker component (interactive map + search + GPS)
  - Clear state distinction: using default vs custom address vs no address
  - Warning message when customer has address text but no coordinates
  - Hint to set address in Profile when no default exists
  - Delivery fee shown as "—" when no coordinates (instead of 0)
  - Submit button disabled when no destination coordinates
  - Smart comparison to detect if current address matches saved default

Stage Summary:
- Checkout destination defaults to customer's saved address with "Alamat Saya" badge
- Customer can easily revert to their default address with one tap
- Full MapPicker integration replaces basic search dialog
- Clear UX warnings for missing coordinates or default address
- Clean lint (0 errors)

---
Task ID: 7
Agent: Main Orchestrator
Task: Fix driver accept/reject orders + fix delivery fee route calculation

Work Log:
- Diagnosed Driver Bug: GET /api/driver/orders filtered `status: 'PENDING'` but POST accept required `status === 'READY'` → always returned 400
- Fixed driver orders API to show orders in states PENDING, ACCEPTED_MERCHANT, PREPARING, READY (all need a driver)
- Fixed accept logic: PENDING/ACCEPTED_MERCHANT/PREPARING → assign driver but keep status (wait for merchant); READY → assign + PICKED_UP
- Fixed reject logic: allow rejecting from any active state, revert to READY only if was PICKED_UP
- Updated driver UI: accept button shows "Ambil Pesanan" for READY orders, "Terima" for others
- Diagnosed Delivery Fee Bug: OSRM `/api/osrm` endpoint did not return `fee` field → checkout always got undefined → defaulted to 5000
- Diagnosed Route Bug: OSRM may route through unreasonable roads (e.g., distant bridges in Kalimantan)
- Fixed OSRM API to include fee calculation (base + per km, capped Rp 5k-50k)
- Added Haversine (straight-line) distance calculation as sanity check
- Added 3x ratio cap: if OSRM driving distance > 3x straight-line, use Haversine * 1.3 estimate
- Added OSRM timeout (8s) to prevent hanging
- Added max delivery fee cap (Rp 50,000) to prevent unreasonable charges
- Applied same Haversine + ratio cap logic to POST /api/orders (order creation)
- Updated checkout page to show estimated distance & time to customer
- Verified: driver can accept PENDING orders (status stays PENDING, driver assigned)
- Verified: driver can reject assigned orders (driver unassigned, status reverted)
- Verified: OSRM returns correct fees with distance/time info

Stage Summary:
- Driver can now accept orders in PENDING, ACCEPTED_MERCHANT, PREPARING, READY states
- Driver can reject orders they've accepted
- Delivery fee calculation has Haversine fallback + 3x ratio cap to prevent unreasonable routing
- Checkout page shows distance and estimated delivery time
- OSRM API properly calculates and returns delivery fee
- Clean lint (0 errors)

---
Task ID: 9
Agent: Main Orchestrator
Task: Fix merchant pesanan masuk - driver status not showing

Work Log:
- Diagnosed: API already returns driver data with orders (include: driver with user), but merchant-orders.tsx didn't display it
- Extended `ExtendedOrder` type to include `driver` field with user, vehicleType, vehiclePlate
- Added "Status Driver" section in expanded order details:
  - When driver assigned: Blue card showing driver name, vehicle plate, vehicle type, phone (clickable tel: link), "Driver Aktif" badge
  - When no driver: Orange card with "Menunggu Driver" message, "Belum Ada Driver" badge
- Added compact driver indicator on order card header (collapsed view):
  - Shows driver name with Bike icon (blue) when assigned
  - Shows "Menunggu driver" with Clock icon (orange) when unassigned
- Both indicators only shown for active (non-delivered/cancelled) orders
- Fixed JSX nesting issue caused by missing closing div tag

Stage Summary:
- Merchant can now see driver status on every incoming/active order
- Collapsed card view shows quick driver indicator
- Expanded view shows full driver details with phone call capability
- Clean lint (0 errors)

---
Task ID: 10
Agent: Main Orchestrator
Task: Add Chat Driver button on merchant orders page

Work Log:
- Added "Chat Driver" button in merchant-orders action buttons section (line 425-435)
- Button only visible when: order is active (not DELIVERED/CANCELLED) AND has driver assigned
- Blue-outlined style (border-blue-200 text-blue-600) with Bike icon to distinguish from customer "Chat" button
- Updated merchant-chat.tsx: Added driver info to ExtendedOrder type
- Updated chat order list sidebar: shows driver name with Bike icon under each order that has a driver
- Updated chat header: shows driver name + "Driver" label when order has assigned driver
- Updated message bubbles: added role badge (Driver/Customer) next to sender name so merchant can differentiate who sent each message

Stage Summary:
- Merchant can now tap "Chat Driver" to open chat for orders with assigned drivers
- Chat UI shows role badges (Driver/Customer) on incoming messages
- Clean lint (0 errors)

---
Task ID: 11
Agent: Main Orchestrator
Task: Implement group chat concept per order (customer, merchant, driver)

Work Log:
- Enhanced chat API (GET /api/chat/[orderId]) to return participants list (customer, merchant, driver) with name, role, avatar, phone
- Created consistent ROLE_CONFIG system with per-role colors for: avatar, bubble, labels (Customer=blue, Merchant=amber, Driver=emerald, Admin=purple)
- Redesigned Customer Chat (customer-chat.tsx):
  - Group chat header with Users icon, order number, participant pills
  - Expandable participants panel showing all members with avatars, roles, phone
  - Role-colored message bubbles with sender name + role badge
  - Avatar-based messages with per-role background colors
  - Date separators between messages from different days
  - Chat list shows group icon, merchant name + driver name + item count
- Redesigned Merchant Chat (merchant-chat.tsx):
  - Amber-themed group chat (vs blue for customer, emerald for driver)
  - Same group chat pattern: participants header, expandable panel, role-colored bubbles
  - Order list shows participant count + driver name
- Redesigned Driver Chat (driver-chat.tsx):
  - Emerald-themed group chat
  - Same group chat pattern: participants header, expandable panel, role-colored bubbles
  - Order list shows merchant name + customer name

Stage Summary:
- All 3 roles now have consistent group chat UI per order number
- Chat API returns participants info for dynamic member list
- Each role has unique theme color: Customer=blue, Merchant=amber, Driver=emerald
- Messages show sender name + role badge + colored avatar
- Expandable participants panel with phone numbers
- Clean lint (0 errors)

---
Task ID: 12
Agent: Main Orchestrator
Task: Limit driver to only accept 1 order at a time

Work Log:
- Added server-side validation in POST /api/driver/orders: checks for existing active order (status not DELIVERED/CANCELLED) with same driverId before accepting new order
- Returns 400 error with Indonesian message: "Anda sedang mengantar pesanan lain. Selesaikan pesanan saat ini terlebih dahulu sebelum menerima pesanan baru."
- Updated driver-orders.tsx UI: fetches driver's active orders via /orders?limit=100 to detect hasActiveOrder state
- Added amber warning banner with AlertTriangle icon when driver has an active order, explaining the 1-order limit
- Disabled accept button (shows "Pesanan Aktif" label) when hasActiveOrder is true
- Reject button remains functional so driver can reject available orders even while busy

Stage Summary:
- Driver can only accept 1 order at a time (enforced server-side + UI)
- Warning banner shown when driver already has an active delivery
- Accept button disabled with "Pesanan Aktif" label when busy
- Clean lint (0 errors)

---
Task ID: 6
Agent: Main Orchestrator
Task: Add WhatsApp buttons for merchant and customer on driver orders page

Work Log:
- Added `getWhatsAppUrl` import from `@/lib/utils` at top of driver-orders.tsx
- Added WhatsApp button for merchant in the "Penjemputan" (Pickup) section, after the pickup address line
  - Conditionally renders when `(order as any).merchant?.user?.phone` exists
  - Opens WhatsApp with pre-filled message: "Halo, saya driver untuk pesanan #<orderNumber>"
  - Green styled inline link with WhatsApp SVG icon and "WA Merchant" label
  - `stopPropagation()` to prevent card click events
- Added WhatsApp icon button for customer in the "Route Info" section, next to customer name
  - Conditionally renders when `order.customer?.user?.phone` exists
  - Opens WhatsApp with pre-filled message: "Halo, saya driver untuk pesanan #<orderNumber>"
  - Green WhatsApp SVG icon (3.5x3.5) next to customer name
  - `stopPropagation()` to prevent card click events
- Lint passes with 0 errors

Stage Summary:
- Driver can now WhatsApp the merchant directly from the pickup section of each order card
- Driver can now WhatsApp the customer directly from the route info section of each order card
- Both buttons open WhatsApp in new tab with pre-filled Indonesian greeting message
- Clean lint (0 errors)

---
Task ID: 7
Agent: Main Orchestrator
Task: Add WhatsApp buttons for merchant and customer on driver delivery page

Work Log:
- Added `getWhatsAppUrl` import from `@/lib/utils` at top of driver-delivery.tsx
- Added WhatsApp link for merchant in the "Penjemputan" (Pickup) section after pickup address
  - Conditionally renders when `(order as any).merchant?.user?.phone` exists
  - Opens WhatsApp with pre-filled message: "Halo, saya driver untuk pesanan #<orderNumber>"
  - Green styled inline link with WhatsApp SVG icon and "WA Merchant" label
  - `stopPropagation()` to prevent card click events
- Added WhatsApp icon button for customer in the "Tujuan" (Destination) section, next to existing phone icon
  - Conditionally renders when `order.customer?.user?.phone` exists
  - Opens WhatsApp with pre-filled message: "Halo, saya driver pesanan #<orderNumber>"
  - Green WhatsApp SVG icon (3x3) next to the existing blue phone icon
  - `stopPropagation()` to prevent card click events
- Added two green-styled WhatsApp action buttons in the bottom Action Buttons section:
  - "WA Merchant" button: opens WhatsApp to merchant with order context
  - "WA Customer" button: opens WhatsApp to customer with order context
  - Both use green outlined Button style (bg-green-50, border-green-200, text-green-700)
  - Original "Telepon" (Phone) button preserved alongside new WhatsApp buttons

Stage Summary:
- Driver can WhatsApp merchant from pickup section, destination info area, and action buttons
- Driver can WhatsApp customer from destination section and action buttons
- All WhatsApp links open in new tab with pre-filled Indonesian greeting + order number
- Clean lint (0 errors)

---
Task ID: 5
Agent: Main Orchestrator
Task: Add WhatsApp buttons for customer and driver on merchant orders page

Work Log:
- Imported `getWhatsAppUrl` from `@/lib/utils` at the top of merchant-orders.tsx
- Added "Info Customer" section in expanded order details (before "Status Driver" section):
  - Blue card showing customer name and phone (clickable tel: link)
  - Green WhatsApp button that opens wa.me with pre-filled message: "Halo, terkait pesanan #XXXXXXXX di toko kami"
  - Only renders when customer has a phone number
- Added WhatsApp link for driver inside existing "Status Driver" section:
  - Green "WhatsApp Driver" text link placed after the existing phone link
  - Opens wa.me with pre-filled message: "Halo driver, terkait pesanan #XXXXXXXX"
  - Only renders when driver has a phone number

Stage Summary:
- Merchant can now WhatsApp customers directly from order details
- Merchant can now WhatsApp assigned drivers directly from order details
- Both WhatsApp links include order number context in pre-filled messages
- Clean lint (0 errors)

---
Task ID: 4
Agent: Main Orchestrator
Task: Add WhatsApp buttons to customer order tracking page

Work Log:
- Imported `getWhatsAppUrl` from `@/lib/utils` at top of customer-order-tracking.tsx
- Added new Merchant Info Card (between Addresses card and Driver Info card):
  - Conditionally renders when `(order as any).merchant?.user?.phone` exists
  - Shows 🏪 icon, merchant name, and pickup address (truncated)
  - Green WhatsApp button opens wa.me with pre-filled message: "Halo, saya customer dari pesanan #<orderNumber>"
- Enhanced Driver Info Card:
  - Wrapped existing phone button and new WhatsApp button in flex container
  - Existing "Hubungi" button now wrapped in `<a href="tel:...">` for proper phone linking
  - Added green WhatsApp button with pre-filled message: "Halo driver, saya customer dari pesanan #<orderNumber>"
  - Both buttons only render when `order.driver.user?.phone` is available

Stage Summary:
- Customer can now WhatsApp the merchant directly from the order tracking page
- Customer can now WhatsApp the driver directly from the order tracking page
- Both WhatsApp buttons open in new tab with pre-filled Indonesian greeting messages including order number
- Clean lint (0 errors)

---
Task ID: 13
Agent: Main Orchestrator
Task: Fix 3 bugs - driver profile edit, driver polling stop, merchant WhatsApp not showing

Work Log:
- Bug 1 (Driver Profile Edit): Fixed `User` import naming conflict between lucide-react icon and TypeScript type in driver-profile.tsx
  - Renamed type import to `User as UserType` to avoid shadowing the lucide `User` icon component
  - Updated all references to use `UserType` for type annotations
- Bug 2 (Driver Polling Stop): Verified existing implementation already correctly stops polling when driver accepts order
  - useEffect checks `hasActiveOrder` and returns early without creating setInterval
  - When driver accepts, `fetchOrders()` updates `hasActiveOrder` to true via API
- Bug 3 (Merchant WhatsApp Not Showing): Fixed Customer Info section gating in merchant-orders.tsx
  - Previously entire "Info Customer" section was hidden when customer had no phone
  - Changed to always show customer info, WhatsApp button conditionally rendered inside
  - Added "No. WhatsApp belum diatur" hint when customer has no phone
- Updated types.ts: Added `customer` field to `Order` interface, `user` field to `MerchantProfile` and `CustomerProfile`
- Removed all `(order as any)` casts from customer-order-tracking, driver-orders, driver-delivery
- Removed redundant `ExtendedOrder` type from merchant-orders

Stage Summary:
- Driver profile edit fixed (import conflict resolved)
- Driver polling correctly stops after accepting order (already working)
- Merchant orders now always show customer info with conditional WhatsApp button
- All `as any` casts removed - proper TypeScript typing
- Clean lint (0 errors)

---
Task ID: 14
Agent: Main Orchestrator
Task: Customer order - remove chat, add WhatsApp merchant & driver

Work Log:
- Removed floating Chat button from customer order tracking page map overlay
- Removed `canChat` variable and `MessageSquare` icon import from customer-order-tracking.tsx
- Removed unused `setSelectedOrderId` from useAppStore destructure in customer-order-tracking.tsx
- Removed `CustomerChat` import and `customer-chat` route from customer-layout.tsx
- Fixed Merchant Info card to always show in customer-order-tracking.tsx (was previously hidden when merchant had no phone)
  - Shows merchant name and pickup address always
  - WhatsApp button conditionally rendered when phone exists
  - Shows "No. WhatsApp belum diatur" hint when no phone
- Added WhatsApp quick-access buttons to customer order history cards (customer-order-history.tsx)
  - Green WhatsApp icon for merchant (opens WA with "Halo, saya customer dari pesanan #XXX")
  - Emerald WhatsApp icon for driver (opens WA with "Halo driver, saya customer dari pesanan #XXX")
  - Both icons use `stopPropagation()` to prevent card click navigation
  - Shown as small round icon buttons next to the chevron arrow

Stage Summary:
- Customer chat completely removed from the app (layout route + floating button)
- Customer order tracking always shows merchant info with conditional WhatsApp button
- Customer order history cards now have quick WhatsApp access for merchant and driver
- WhatsApp replaces chat as the primary customer communication channel
- Clean lint (0 errors)

---
Task ID: 15
Agent: Main Orchestrator
Task: Merchant - remove chat, add upload logo/banner, remove WA Driver button. Driver - remove chat, polling always active.

Work Log:
- **Merchant: Removed Chat** — Removed MerchantChat import, Chat nav item, Chat route from merchant-layout.tsx. Removed Chat button, WA Driver button, and openChat function from merchant-orders.tsx.
- **Merchant: Added Upload Logo** — Replaced URL input with file upload in merchant-settings.tsx. Client-side compression using Canvas API: max 50x50px, max 100KB JPEG. Shows preview, loading state, delete button.
- **Merchant: Added Upload Banner** — Replaced URL input with file upload. Client-side compression: max 800px width, max 300KB JPEG. Shows full-width preview with hover delete.
- **Merchant: Removed WA Driver button** — Removed from merchant-orders action buttons section.
- **Merchant: WhatsApp only active orders** — WhatsApp Customer and WhatsApp Driver links in expanded order details now only show for active (non-DELIVERED/CANCELLED) orders.
- **Driver: Removed Chat** — Removed DriverChat import, Chat nav item, Chat route from driver-layout.tsx.
- **Driver: Polling Always Active** — Removed `hasActiveOrder` check from polling useEffect in driver-orders.tsx. Now polls every 3 seconds whenever driver is online, regardless of active order status.
- Created `/api/upload/route.ts` POST endpoint for image upload (base64 data URL).

Stage Summary:
- Chat completely removed from Merchant and Driver (Customer already removed in Task 14)
- WhatsApp is now the sole communication channel for all 3 roles
- Merchant can upload logo (50x50px, 100KB) and banner (800px wide, 300KB) with auto-compression
- Driver polling runs continuously while online
- Clean lint (0 errors)

---
Task ID: 16
Agent: Main
Task: Fix biaya layanan not syncing between customer and admin

Work Log:
- Investigated root cause: dual key mismatch — seed used `serviceFee` = "5000" (flat IDR), admin UI used `service_fee_rate` = "5" (percentage)
- Order API read `serviceFee` first → always got flat 5000 IDR, ignoring admin's percentage setting
- Customer checkout also read `serviceFee` first → showed flat 5000 IDR
- Unified to percentage-based calculation everywhere using single key `service_fee_rate`
- Updated AppSettings type: `serviceFee: number` → `serviceFeeRate: number`
- Updated seed.ts: removed `serviceFee: "5000"`, added `service_fee_rate: "5"`
- Updated page.tsx: reads `service_fee_rate` → stores `serviceFeeRate`
- Updated order API: `serviceFee = Math.round(subtotal * (service_fee_rate / 100))`
- Updated customer checkout: calculates as percentage, shows "(5%)" label
- Deleted old `serviceFee` key from DB, ensured `service_fee_rate = 5` exists

Stage Summary:
- Biaya layanan now syncs correctly: admin sets % in Komisi & Biaya → customer sees same % at checkout
- Single source of truth: `service_fee_rate` key in AppSetting table
- Files modified: types.ts, seed.ts, page.tsx, orders/route.ts, customer-checkout.tsx
- DB data fixed: old `serviceFee` deleted, `service_fee_rate` = 5 confirmed
- Clean lint (0 errors)

---
Task ID: 17
Agent: Main
Task: Admin - Add Riwayat Dompet Merchant & Riwayat Dompet Driver to Kelola Dompet

Work Log:
- Created `/api/admin/wallets/transactions/route.ts` GET endpoint: returns all wallet transactions filtered by role (MERCHANT/DRIVER), with search by user name/phone/email, filter by transaction type, pagination, and summary stats (totalIncome, totalExpense, netFlow)
- Rewrote `admin-wallet.tsx` with two main sections toggleable via header button:
  - **Kelola Saldo** (existing): wallet list with summary cards, search, tabs for Merchant/Driver, top up/deduct per-wallet, per-wallet transaction dialog
  - **Riwayat Dompet** (new): aggregate transaction history for all merchants or all drivers
- Riwayat section features:
  - 3 summary cards: Total Pemasukan (green), Total Pengeluaran (red), Arus Bersih (blue/green-red)
  - Search by user name, phone, email
  - Filter dropdown by transaction type (ORDER_PAYMENT, DELIVERY_FEE, DRIVER_FEE, MERCHANT_FEE, ADMIN_TOPUP, ADMIN_DEDUCT, etc.)
  - Tabs: Riwayat Merchant | Riwayat Driver
  - Table columns: Tanggal, Nama (with role icon + merchant name/driver plate), Tipe (badge), Deskripsi, Jumlah (+/- with colors)
  - Pagination support

Stage Summary:
- Admin can now view aggregate wallet transaction history for all merchants and all drivers
- API endpoint `/api/admin/wallets/transactions` supports role filtering, search, type filter, pagination
- Summary stats show total income, total expense, and net flow per role
- Toggle button switches between Kelola Saldo and Riwayat Dompet views
- Files created: src/app/api/admin/wallets/transactions/route.ts
- Files modified: src/components/admin/admin-wallet.tsx
- Clean lint (0 errors)

---
Task ID: 18
Agent: Main
Task: Customer - Fix cancel order, add Kurir navbar, order detail field ordering, Dana Talangan field, Pick from Map for pickup, MapPicker autocomplete

Work Log:
- **Fix Cancel Order**: Added "Batalkan" button to customer-order-tracking.tsx header (red outline style). Button visible only for cancellable statuses (PENDING, ACCEPTED_MERCHANT, PREPARING, READY). Added AlertDialog confirmation dialog with loading state. Calls PUT /api/orders/[id] with status CANCELLED. Shows refund message if payment was WALLET.
- **Add Kurir Navbar**: Added "Kurir" button with Truck icon to customer-navbar.tsx center position. Active state shows blue highlight when on kurir page.
- **Created Customer Kurir Page** (customer-kurir.tsx): Full courier service page with pickup/destination address forms, item details, fee calculation, and MapPicker integration. Created /api/orders/courier/route.ts POST endpoint.
- **Order Detail Field Ordering**: Fixed both customer-checkout.tsx and customer-order-tracking.tsx to show: Subtotal, Ongkos Kirim, Pajak, Biaya Layanan, Dana Talangan, Total.
- **Dana Talangan Always Visible**: Changed from conditional (danaTalangan > 0) to always shown in order tracking (shows Rp0 when 0).
- **Pick from Map for Pickup**: Added "Ubah Lokasi Pengambilan" button in checkout. MapPicker supports dual-mode via mapPickerTarget state.
- **MapPicker Autocomplete**: Enhanced with 500ms debounced autocomplete. Results show short address + city parts. Clear button, loading spinner, min 3 chars hint.

Stage Summary:
- Customer can cancel orders via Batalkan button with confirmation dialog
- Kurir added to customer navbar with new courier service page
- Order detail fields ordered correctly
- Dana Talangan always visible in order details
- Pick from Map button added for both pickup and destination addresses
- MapPicker enhanced with debounced autocomplete suggestions
- New files: customer-kurir.tsx, src/app/api/orders/courier/route.ts
- Files modified: customer-order-tracking.tsx, customer-checkout.tsx, customer-navbar.tsx, customer-layout.tsx, map-picker.tsx, types.ts
- Clean lint (0 errors)

---
Task ID: 19
Agent: Main
Task: Fix POST /api/orders/courier 500 Internal Server Error

Work Log:
- Root cause: `merchantId` was required (non-nullable String) with FK to Merchant, but courier orders have no merchant
- Route set `merchantId: ''` which violated the FK constraint → 500 error
- Updated `prisma/schema.prisma`: `merchantId String` → `merchantId String?`, `merchant Merchant` → `merchant Merchant?`
- Ran `bun run db:push` to sync schema changes to SQLite
- Updated courier route: `merchantId: ''` → `merchantId: null`
- Updated `src/lib/types.ts`: made `merchantId` optional in Order interface
- Verified frontend already handles nullable merchant (optional chaining, conditional rendering)
- Ran `bun run lint` — 0 errors

Stage Summary:
- Fixed 500 error by making merchantId optional on Order model
- Courier orders now create with merchantId: null
- All existing food orders continue to work normally
- Clean lint (0 errors)

---
Task ID: 20
Agent: Main
Task: Customer Home sync with Admin settings + Remove lokasi from welcome box + Landing page mobile redesign

Work Log:
- Updated `customer-navbar.tsx` to use `appSettings` from store for dynamic logo, appName, and slogan display
- Updated `customer-home.tsx` to show app logo + slogan in welcome banner, removed lokasi/city button from the blue welcome box
- Redesigned `landing-page.tsx` with mobile-first approach:
  - Hero section: compact on mobile with app logo/name/slogan synced from admin settings
  - Stats row: compact with background blur cards on mobile
  - CTA buttons: stacked layout on mobile, side-by-side on desktop
  - Feature cards: 2-column grid on mobile, 4-column on desktop
  - Cities: horizontal card layout on mobile
  - Footer: 2-column grid on mobile
  - All sections use smaller padding/text on mobile
- Fixed `api.ts` error handling: 401 auto-reloads (session expired), 403 throws error without reload (access denied)
- Added try/catch for localStorage parsing in api.ts token retrieval

Stage Summary:
- Customer Home, Navbar, and Landing Page now fully sync with Admin Pengaturan (logo, appName, slogan, companyName)
- Welcome banner blue box no longer shows lokasi
- Landing page is fully responsive with mobile-first design
- API error handling improved to prevent silent save failures
- Bottom navbar already correct (no Cari, has Pesanan for Riwayat)
- Merchant menu image upload already implemented (300x300px, 500KB max)
- Clean lint (0 errors)

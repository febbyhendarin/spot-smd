import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const BCRYPT_ROUNDS = 10;

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS);
}

async function main() {
  console.log("🌱 Seeding SPOT database...\n");

  // ============================================================
  // 1. APP SETTINGS
  // ============================================================
  console.log("📋 Creating AppSettings...");

  const appSettings = [
    { key: "appName", value: "SPOT" },
    { key: "slogan", value: "Semua Kebutuhan Kuliner & Kurir Dalam Satu Aplikasi" },
    { key: "companyName", value: "SPOT Technology" },
    { key: "logo", value: "/logo.svg" },
    { key: "whatsapp", value: "" },
    { key: "driverCommission", value: "20" },
    { key: "merchantCommission", value: "15" },
    { key: "taxRate", value: "10" },
    { key: "service_fee_rate", value: "5" },
  ];

  for (const setting of appSettings) {
    await prisma.appSetting.upsert({
      where: { key: setting.key },
      update: { value: setting.value },
      create: setting,
    });
  }
  console.log(`   ✅ ${appSettings.length} app settings created\n`);

  // ============================================================
  // 2. ZONE CITIES
  // ============================================================
  console.log("🏙️  Creating ZoneCities...");

  const citiesData = [
    {
      name: "Samarinda",
      latitude: -0.4948,
      longitude: 117.1436,
    },
    {
      name: "Balikpapan",
      latitude: -1.2379,
      longitude: 116.8529,
    },
    {
      name: "Tenggarong",
      latitude: -0.3833,
      longitude: 116.6667,
    },
    {
      name: "Bandung",
      latitude: -6.9175,
      longitude: 107.6191,
    },
  ];

  const cities: Record<string, { id: string; latitude: number; longitude: number }> = {};

  for (const city of citiesData) {
    const created = await prisma.zoneCity.upsert({
      where: { name: city.name },
      update: { latitude: city.latitude, longitude: city.longitude, isActive: true },
      create: { ...city, isActive: true },
    });
    cities[city.name] = { id: created.id, latitude: created.latitude, longitude: created.longitude };
    console.log(`   ✅ ${city.name} (id: ${created.id})`);
  }
  console.log(`   ✅ ${citiesData.length} cities created\n`);

  // ============================================================
  // 3. ZONE KECAMATAN
  // ============================================================
  console.log("📍 Creating ZoneKecamatan...");

  const kecamatanData: Record<string, { name: string; latOffset: number; lngOffset: number }[]> = {
    Samarinda: [
      { name: "Samarinda Ilir", latOffset: 0.003, lngOffset: 0.005 },
      { name: "Samarinda Ulu", latOffset: -0.005, lngOffset: -0.003 },
      { name: "Samarinda Utara", latOffset: 0.015, lngOffset: 0.002 },
      { name: "Samarinda Selatan", latOffset: -0.012, lngOffset: 0.008 },
      { name: "Sungai Pinang", latOffset: 0.008, lngOffset: -0.007 },
    ],
    Balikpapan: [
      { name: "Balikpapan Kota", latOffset: 0.002, lngOffset: 0.003 },
      { name: "Balikpapan Selatan", latOffset: -0.008, lngOffset: 0.005 },
      { name: "Balikpapan Utara", latOffset: 0.012, lngOffset: -0.004 },
      { name: "Balikpapan Timur", latOffset: 0.005, lngOffset: 0.01 },
    ],
    Tenggarong: [
      { name: "Tenggarong", latOffset: 0.001, lngOffset: 0.002 },
      { name: "Tenggarong Seberang", latOffset: -0.006, lngOffset: -0.004 },
      { name: "Muara Kaman", latOffset: -0.02, lngOffset: -0.015 },
      { name: "Loa Janan", latOffset: 0.01, lngOffset: -0.008 },
    ],
    Bandung: [
      { name: "Coblong", latOffset: -0.01, lngOffset: 0.008 },
      { name: "Cidadap", latOffset: -0.02, lngOffset: 0.005 },
      { name: "Sukajadi", latOffset: -0.008, lngOffset: -0.005 },
      { name: "Bandung Wetan", latOffset: 0.005, lngOffset: 0.003 },
      { name: "Sumur Bandung", latOffset: 0.002, lngOffset: -0.002 },
    ],
  };

  let kecamatanCount = 0;
  for (const [cityName, kecs] of Object.entries(kecamatanData)) {
    const city = cities[cityName];
    for (const kec of kecs) {
      await prisma.zoneKecamatan.upsert({
        where: {
          name_cityId: {
            name: kec.name,
            cityId: city.id,
          },
        },
        update: {
          latitude: city.latitude + kec.latOffset,
          longitude: city.longitude + kec.lngOffset,
        },
        create: {
          name: kec.name,
          cityId: city.id,
          latitude: city.latitude + kec.latOffset,
          longitude: city.longitude + kec.lngOffset,
        },
      });
      kecamatanCount++;
    }
  }
  console.log(`   ✅ ${kecamatanCount} kecamatan created\n`);

  // ============================================================
  // 4. USERS
  // ============================================================
  console.log("👤 Creating Users...");

  const hashedPassword = await hashPassword("password123");

  const usersData = [
    // Admin
    { email: "admin@spot.id", name: "Admin SPOT", role: "ADMIN", phone: "081234567890" },
    // Customers
    { email: "customer1@spot.id", name: "Budi Santoso", role: "CUSTOMER", phone: "081211111111" },
    { email: "customer2@spot.id", name: "Siti Aminah", role: "CUSTOMER", phone: "081222222222" },
    { email: "customer3@spot.id", name: "Ahmad Rizki", role: "CUSTOMER", phone: "081233333333" },
    { email: "customer4@spot.id", name: "Dewi Lestari", role: "CUSTOMER", phone: "081244444444" },
    { email: "customer5@spot.id", name: "Rina Wulandari", role: "CUSTOMER", phone: "081255555555" },
    // Merchants
    { email: "merchant1@spot.id", name: "Haji Syamsul", role: "MERCHANT", phone: "081277777777" },
    { email: "merchant2@spot.id", name: "Pak Joko Widodo", role: "MERCHANT", phone: "081288888888" },
    { email: "merchant3@spot.id", name: "Bu Siti Rahayu", role: "MERCHANT", phone: "081299999999" },
    // Drivers
    { email: "driver1@spot.id", name: "Dedi Kurniawan", role: "DRIVER", phone: "085211111111" },
    { email: "driver2@spot.id", name: "Agus Prasetyo", role: "DRIVER", phone: "085222222222" },
    { email: "driver3@spot.id", name: "Rudi Hermawan", role: "DRIVER", phone: "085233333333" },
  ];

  const users: Record<string, { id: string; email: string; role: string }> = {};

  for (const u of usersData) {
    const created = await prisma.user.upsert({
      where: { email: u.email },
      update: { name: u.name, phone: u.phone },
      create: {
        email: u.email,
        password: hashedPassword,
        name: u.name,
        phone: u.phone,
        role: u.role,
        isActive: true,
      },
    });
    users[u.email] = { id: created.id, email: created.email, role: created.role };
  }
  console.log(`   ✅ ${usersData.length} users created (Admin: 1, Customer: 5, Merchant: 3, Driver: 3)\n`);

  // ============================================================
  // 5. CUSTOMER PROFILES
  // ============================================================
  console.log("🛒 Creating Customer profiles...");

  const customersData = [
    {
      email: "customer1@spot.id",
      city: "Samarinda",
      address: "Jl. Gajah Mada No. 15, Samarinda Ilir",
      latOffset: 0.0035,
      lngOffset: 0.006,
    },
    {
      email: "customer2@spot.id",
      city: "Samarinda",
      address: "Jl. M. Yamin No. 22, Sungai Pinang",
      latOffset: 0.0085,
      lngOffset: -0.0065,
    },
    {
      email: "customer3@spot.id",
      city: "Balikpapan",
      address: "Jl. Jend. Sudirman No. 45, Balikpapan Kota",
      latOffset: 0.0025,
      lngOffset: 0.004,
    },
    {
      email: "customer4@spot.id",
      city: "Tenggarong",
      address: "Jl. Tenggarong No. 8, Tenggarong",
      latOffset: 0.0015,
      lngOffset: 0.003,
    },
    {
      email: "customer5@spot.id",
      city: "Bandung",
      address: "Jl. Dago No. 60, Coblong",
      latOffset: -0.0105,
      lngOffset: 0.009,
    },
  ];

  for (const c of customersData) {
    const city = cities[c.city];
    await prisma.customer.upsert({
      where: { userId: users[c.email].id },
      update: {
        zoneCityId: city.id,
        address: c.address,
        latitude: city.latitude + c.latOffset,
        longitude: city.longitude + c.lngOffset,
      },
      create: {
        userId: users[c.email].id,
        zoneCityId: city.id,
        address: c.address,
        latitude: city.latitude + c.latOffset,
        longitude: city.longitude + c.lngOffset,
      },
    });
  }
  console.log(`   ✅ ${customersData.length} customer profiles created\n`);

  // ============================================================
  // 6. MERCHANT PROFILES
  // ============================================================
  console.log("🏪 Creating Merchant profiles...");

  const merchantsData = [
    {
      email: "merchant1@spot.id",
      city: "Samarinda",
      name: "Warung Nasi Padang Minang",
      description: "Nasi Padang autentik langsung dari Ranah Minang. Rendang, gulai, dan sambal hijau yang bikin nagih!",
      address: "Jl. Lambung Mangkurat No. 10, Samarinda Ilir",
      latOffset: 0.004,
      lngOffset: 0.007,
    },
    {
      email: "merchant2@spot.id",
      city: "Balikpapan",
      name: "Ayam Geprek Juara",
      description: "Ayam geprek sambal bawang level pedas sesuai selera. Crispy, juicy, dan super pedas!",
      address: "Jl. MT Haryono No. 27, Balikpapan Kota",
      latOffset: 0.003,
      lngOffset: 0.005,
    },
    {
      email: "merchant3@spot.id",
      city: "Samarinda",
      name: "Bakso Solo Pak Kumis",
      description: "Bakso urat, bakso halus, dan mie ayam ala Solo. Kuah kaldu sapi yang gurih dan hangat.",
      address: "Jl. P. Diponegoro No. 33, Samarinda Ulu",
      latOffset: -0.0045,
      lngOffset: -0.0025,
    },
  ];

  const merchants: { id: string; userId: string; email: string; name: string; city: string }[] = [];

  for (const m of merchantsData) {
    const city = cities[m.city];
    const created = await prisma.merchant.upsert({
      where: { userId: users[m.email].id },
      update: {
        zoneCityId: city.id,
        name: m.name,
        description: m.description,
        address: m.address,
        latitude: city.latitude + m.latOffset,
        longitude: city.longitude + m.lngOffset,
        isOpen: true,
      },
      create: {
        userId: users[m.email].id,
        zoneCityId: city.id,
        name: m.name,
        description: m.description,
        address: m.address,
        latitude: city.latitude + m.latOffset,
        longitude: city.longitude + m.lngOffset,
        logo: "/images/merchants/default-logo.png",
        isOpen: true,
        rating: 4.5 + Math.random() * 0.5,
        totalOrders: Math.floor(100 + Math.random() * 900),
      },
    });
    merchants.push({
      id: created.id,
      userId: created.userId,
      email: m.email,
      name: created.name,
      city: m.city,
    });
    console.log(`   ✅ ${m.name} (id: ${created.id})`);
  }
  console.log(`   ✅ ${merchantsData.length} merchant profiles created\n`);

  // ============================================================
  // 7. MENU CATEGORIES & MENU ITEMS
  // ============================================================
  console.log("🍽️  Creating MenuCategories & MenuItems...");

  const menuData: {
    merchantName: string;
    categories: { name: string; sortOrder: number; items: { name: string; description: string; price: number }[] }[];
  }[] = [
    {
      merchantName: "Warung Nasi Padang Minang",
      categories: [
        {
          name: "Nasi",
          sortOrder: 1,
          items: [
            { name: "Nasi Padang Komplit", description: "Nasi putih dengan rendang, ayam pop, sayur nangka, dan sambal hijau", price: 35000 },
            { name: "Nasi Rendang", description: "Nasi putih dengan rendang daging sapi empuk dan gulai sayur", price: 30000 },
            { name: "Nasi Ayam Pop", description: "Nasi putih dengan ayam pop, sambal hijau, dan kerupuk", price: 28000 },
            { name: "Nasi Gulai Ikan", description: "Nasi putih dengan gulai ikan patin dan sayur cubadak", price: 32000 },
          ],
        },
        {
          name: "Lauk",
          sortOrder: 2,
          items: [
            { name: "Rendang Daging", description: "Rendang daging sapi masak empuk dengan bumbu rempah khas Minang", price: 25000 },
            { name: "Ayam Pop", description: "Ayam rebus gurih dengan sambal hijau pedas", price: 20000 },
            { name: "Dendeng Balado", description: "Dendeng tipis dengan sambal balado merah yang pedas", price: 22000 },
          ],
        },
        {
          name: "Minuman",
          sortOrder: 3,
          items: [
            { name: "Es Teh Manis", description: "Teh manis segar dingin", price: 5000 },
            { name: "Es Jeruk Segar", description: "Jeruk peras segar dengan es batu", price: 7000 },
            { name: "Teh Talua", description: "Teh telur khas Minang, manis dan kental", price: 10000 },
          ],
        },
      ],
    },
    {
      merchantName: "Ayam Geprek Juara",
      categories: [
        {
          name: "Ayam Geprek",
          sortOrder: 1,
          items: [
            { name: "Ayam Geprek Original", description: "Ayam geprek crispy dengan sambal bawang original", price: 18000 },
            { name: "Ayam Geprek Mozzarella", description: "Ayam geprek dengan lelehan keju mozzarella", price: 25000 },
            { name: "Ayam Geprek Level 10", description: "Ayam geprek sambal bawang level super pedas untuk yang berani", price: 20000 },
            { name: "Ayam Geprek Sambal Matah", description: "Ayam geprek dengan sambal matah khas Bali", price: 22000 },
          ],
        },
        {
          name: "Nasi",
          sortOrder: 2,
          items: [
            { name: "Nasi Ayam Geprek Komplit", description: "Nasi, ayam geprek, lalapan, dan es teh", price: 25000 },
            { name: "Nasi Geprek Mozarella Komplit", description: "Nasi, ayam geprek mozzarella, lalapan, dan es teh", price: 30000 },
            { name: "Nasi Box Geprek", description: "Nasi box dengan ayam geprek, tempe orek, dan sambal", price: 22000 },
          ],
        },
        {
          name: "Minuman",
          sortOrder: 3,
          items: [
            { name: "Es Teh Manis", description: "Teh manis dingin", price: 5000 },
            { name: "Es Jeruk Khas", description: "Jeruk peras dengan madu dan es", price: 8000 },
            { name: "Jus Alpukat", description: "Jus alpukat segar dengan susu coklat", price: 15000 },
          ],
        },
      ],
    },
    {
      merchantName: "Bakso Solo Pak Kumis",
      categories: [
        {
          name: "Bakso",
          sortOrder: 1,
          items: [
            { name: "Bakso Urat Jumbo", description: "Bakso urat besar jumbo dengan kuah kaldu sapi", price: 25000 },
            { name: "Bakso Campur Komplit", description: "Bakso urat, bakso halus, siomay, dan tahu goreng", price: 22000 },
            { name: "Bakso Beranak", description: "Bakso besar berisi bakso kecil-kecil di dalamnya", price: 28000 },
            { name: "Bakso Telur", description: "Bakso berisi telur puyuh di dalamnya", price: 20000 },
          ],
        },
        {
          name: "Mie",
          sortOrder: 2,
          items: [
            { name: "Mie Ayam Bakso", description: "Mie ayam dengan topping bakso urat dan pangsit goreng", price: 20000 },
            { name: "Mie Ayam Spesial", description: "Mie ayam dengan topping ayam suwir, bakso, dan pangsit", price: 25000 },
            { name: "Mie Telur Kering", description: "Mie telur goreng dengan sayuran dan topping bakso", price: 18000 },
          ],
        },
        {
          name: "Minuman",
          sortOrder: 3,
          items: [
            { name: "Es Teh Manis", description: "Teh manis segar dingin", price: 5000 },
            { name: "Es Jeruk Nipis", description: "Jeruk nipis peras segar dengan gula dan es", price: 7000 },
            { name: "Es Campur", description: "Es campur dengan cincau, kolang-kaling, dan buah segar", price: 12000 },
          ],
        },
      ],
    },
  ];

  let totalCategories = 0;
  let totalItems = 0;

  for (const menu of menuData) {
    const merchant = merchants.find((m) => m.name === menu.merchantName);
    if (!merchant) continue;

    console.log(`   🏪 ${menu.merchantName}:`);

    for (const cat of menu.categories) {
      const category = await prisma.menuCategory.upsert({
        where: {
          id: `${merchant.id}-${cat.name}`,
        },
        update: { name: cat.name, sortOrder: cat.sortOrder },
        create: {
          id: `${merchant.id}-${cat.name}`,
          merchantId: merchant.id,
          name: cat.name,
          sortOrder: cat.sortOrder,
        },
      });
      totalCategories++;

      for (const item of cat.items) {
        await prisma.menuItem.create({
          data: {
            merchantId: merchant.id,
            categoryId: category.id,
            name: item.name,
            description: item.description,
            price: item.price,
            isAvailable: true,
            totalSold: Math.floor(20 + Math.random() * 200),
          },
        });
        totalItems++;
        console.log(`      ✅ ${item.name} - Rp ${item.price.toLocaleString("id-ID")}`);
      }
    }
  }
  console.log(`   ✅ ${totalCategories} categories, ${totalItems} menu items created\n`);

  // ============================================================
  // 8. DRIVER PROFILES
  // ============================================================
  console.log("🏍️  Creating Driver profiles...");

  const driversData = [
    {
      email: "driver1@spot.id",
      city: "Samarinda",
      vehicleType: "motorcycle",
      vehiclePlate: "KT 1234 AB",
    },
    {
      email: "driver2@spot.id",
      city: "Balikpapan",
      vehicleType: "motorcycle",
      vehiclePlate: "KT 5678 CD",
    },
    {
      email: "driver3@spot.id",
      city: "Samarinda",
      vehicleType: "motorcycle",
      vehiclePlate: "KT 9012 EF",
    },
  ];

  for (const d of driversData) {
    const city = cities[d.city];
    await prisma.driver.upsert({
      where: { userId: users[d.email].id },
      update: {
        zoneCityId: city.id,
        vehicleType: d.vehicleType,
        vehiclePlate: d.vehiclePlate,
      },
      create: {
        userId: users[d.email].id,
        zoneCityId: city.id,
        vehicleType: d.vehicleType,
        vehiclePlate: d.vehiclePlate,
        isOnline: true,
        rating: 4.5 + Math.random() * 0.5,
        totalOrders: Math.floor(50 + Math.random() * 500),
      },
    });
  }
  console.log(`   ✅ ${driversData.length} driver profiles created\n`);

  // ============================================================
  // 9. WALLETS
  // ============================================================
  console.log("💰 Creating Wallets...");

  const walletBalances: Record<string, number> = {
    "admin@spot.id": 0,
    "customer1@spot.id": 350000,
    "customer2@spot.id": 500000,
    "customer3@spot.id": 150000,
    "customer4@spot.id": 250000,
    "customer5@spot.id": 100000,
    "merchant1@spot.id": 200000,
    "merchant2@spot.id": 200000,
    "merchant3@spot.id": 200000,
    "driver1@spot.id": 100000,
    "driver2@spot.id": 100000,
    "driver3@spot.id": 100000,
  };

  for (const [email, balance] of Object.entries(walletBalances)) {
    const userId = users[email].id;
    await prisma.wallet.upsert({
      where: { userId },
      update: { balance },
      create: {
        userId,
        balance,
      },
    });
  }
  console.log(`   ✅ ${Object.keys(walletBalances).length} wallets created\n`);

  // ============================================================
  // 10. PROMOS
  // ============================================================
  console.log("🎫 Creating Promos...");

  const promosData = [
    {
      code: "SPOTDISKON",
      description: "Diskon 20% untuk semua pesanan makanan. Maksimal potongan Rp 30.000",
      discountType: "PERCENTAGE",
      discountValue: 20,
      minOrder: 50000,
      maxDiscount: 30000,
      isActive: true,
      validFrom: new Date("2025-01-01"),
      validTo: new Date("2025-12-31"),
    },
    {
      code: "FREEONGKIR",
      description: "Gratis ongkos kirim hingga Rp 15.000 untuk semua pesanan",
      discountType: "FIXED",
      discountValue: 15000,
      minOrder: 30000,
      maxDiscount: null,
      isActive: true,
      validFrom: new Date("2025-01-01"),
      validTo: new Date("2025-12-31"),
    },
    {
      code: "SPOTNEW",
      description: "Diskon 30% khusus pengguna baru. Maksimal potongan Rp 50.000",
      discountType: "PERCENTAGE",
      discountValue: 30,
      minOrder: 30000,
      maxDiscount: 50000,
      isActive: true,
      validFrom: new Date("2025-01-01"),
      validTo: new Date("2025-12-31"),
    },
  ];

  for (const promo of promosData) {
    await prisma.promo.upsert({
      where: { code: promo.code },
      update: {
        description: promo.description,
        discountType: promo.discountType,
        discountValue: promo.discountValue,
        minOrder: promo.minOrder,
        maxDiscount: promo.maxDiscount,
        isActive: promo.isActive,
        validFrom: promo.validFrom,
        validTo: promo.validTo,
      },
      create: promo,
    });
  }
  console.log(`   ✅ ${promosData.length} promo codes created\n`);

  console.log("🎉 Seeding completed successfully!");
  console.log("===================================");
  console.log("Summary:");
  console.log(`  - App Settings: ${appSettings.length}`);
  console.log(`  - Cities: ${citiesData.length}`);
  console.log(`  - Kecamatan: ${kecamatanCount}`);
  console.log(`  - Users: ${usersData.length}`);
  console.log(`  - Customer Profiles: ${customersData.length}`);
  console.log(`  - Merchant Profiles: ${merchantsData.length}`);
  console.log(`  - Driver Profiles: ${driversData.length}`);
  console.log(`  - Menu Categories: ${totalCategories}`);
  console.log(`  - Menu Items: ${totalItems}`);
  console.log(`  - Wallets: ${Object.keys(walletBalances).length}`);
  console.log(`  - Promos: ${promosData.length}`);
  console.log("===================================");
  console.log("\n🔐 Default login credentials:");
  console.log("  Admin: admin@spot.id / password123");
  console.log("  Customer: customer1@spot.id / password123");
  console.log("  Merchant: merchant1@spot.id / password123");
  console.log("  Driver: driver1@spot.id / password123");
}

main()
  .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

# SPOT Platform - Panduan Setup di Windows

## Panduan lengkap menjalankan SPOT Platform di localhost (Windows)

---

## DAFTAR ISI

1. [Gambaran Proyek](#1-gambaran-proyek)
2. [Prasyarat Sistem](#2-prasyarat-sistem)
3. [Langkah 1 - Install Node.js](#3-langkah-1---install-nodejs)
4. [Langkah 2 - Install Bun (Opsional)](#4-langkah-2---install-bun-opsional)
5. [Langkah 3 - Ambil Kode Sumber](#5-langkah-3---ambil-kode-sumber)
6. [Langkah 4 - Konfigurasi Environment](#6-langkah-4---konfigurasi-environment)
7. [Langkah 5 - Install Dependencies](#7-langkah-5---install-dependencies)
8. [Langkah 6 - Setup Database](#8-langkah-6---setup-database)
9. [Langkah 7 - Seed Database](#9-langkah-7---seed-database)
10. [Langkah 8 - Jalankan Development Server](#10-langkah-8---jalankan-development-server)
11. [Langkah 9 - Jalankan Chat Service (Opsional)](#11-langkah-9---jalankan-chat-service-opsional)
12. [Akses Aplikasi](#12-akses-aplikasi)
13. [Akun Default](#13-akun-default)
14. [Troubleshooting](#14-troubleshooting)
15. [Struktur Proyek](#15-struktur-proyek)
16. [Tech Stack](#16-tech-stack)

---

## 1. Gambaran Proyek

**SPOT** adalah super app ala GoFood untuk layanan kuliner dan kurir. Platform ini dibangun dengan:

- **Multi-role**: Admin, Customer, Merchant, Driver
- **Fitur**: Food ordering, kurir, wallet, promo, live chat, maps
- **Database**: SQLite (ringan, tanpa install server database tambahan)
- **UI**: Responsive mobile-first dengan shadcn/ui

---

## 2. Prasyarat Sistem

| Kebutuhan | Versi Minimum | Keterangan |
|-----------|--------------|------------|
| Windows | 10 / 11 | 64-bit |
| Node.js | 18.x atau lebih baru | [Download di nodejs.org](https://nodejs.org/) |
| npm | 9.x+ (otomatis terinstall dengan Node.js) | |
| Git | 2.x+ | Untuk clone/download repository |
| RAM | Minimal 4 GB | 8 GB direkomendasikan |
| Disk | Minimal 2 GB ruang kosong | |

> **Catatan**: Disarankan menggunakan **Node.js LTS** (Long Term Support) versi 20.x untuk stabilitas terbaik.

---

## 3. Langkah 1 - Install Node.js

1. Buka browser, kunjungi: https://nodejs.org/
2. Download versi **LTS** (misal: 20.x.x LTS)
3. Jalankan file installer `.msi` yang sudah di-download
4. Ikuti wizard instalasi:
   - Klik **Next** terus
   - Pastikan opsi **"Add to PATH"** tercentang
   - Klik **Install**
5. Setelah selesai, restart komputer (disarankan)
6. Verifikasi instalasi:

   Buka **Command Prompt** (tekan `Win + R`, ketik `cmd`, Enter) atau **PowerShell**, lalu:

   ```cmd
   node --version
   ```

   Harus menampilkan versi, contoh: `v20.11.0`

   ```cmd
   npm --version
   ```

   Harus menampilkan versi, contoh: `10.2.4`

---

## 4. Langkah 2 - Install Bun (Opsional)

> **Bun adalah runtime JavaScript/TypeScript yang lebih cepat dari Node.js.**
> Proyek ini dikembangkan menggunakan Bun, tapi tetap bisa berjalan dengan Node.js + npm.

### Opsi A: Menggunakan Bun (Direkomendasikan untuk Development)

```powershell
# Buka PowerShell, jalankan:
powershell -c "irm bun.sh/install.ps1 | iex"
```

Verifikasi:
```cmd
bun --version
```

### Opsi B: Menggunakan npm (Tanpa Bun)

Tidak perlu install Bun. Ganti semua perintah `bun` dengan `npx` atau `npm` di panduan ini.

---

## 5. Langkah 3 - Ambil Kode Sumber

### Opsi A: Clone dari Git Repository

```cmd
git clone <URL_REPOSITORY_ANDA>
cd spot-platform
```

### Opsi B: Download ZIP

1. Download file ZIP dari repository
2. Extract ke folder yang diinginkan, contoh: `C:\Projects\spot-platform`
3. Buka Command Prompt di folder tersebut:

   ```cmd
   cd C:\Projects\spot-platform
   ```

---

## 6. Langkah 4 - Konfigurasi Environment

Buat file `.env` di root folder proyek. Gunakan **Notepad** atau **VS Code**.

1. Buka Command Prompt di folder proyek:

   ```cmd
   cd C:\Projects\spot-platform
   notepad .env
   ```

2. Ketikkan isi berikut:

   ```env
   DATABASE_URL=file:./db/custom.db
   ```

   > **Penting**: Path relatif `file:./db/custom.db` akan membuat file database di folder `db/` di dalam proyek.

3. Simpan dan tutup Notepad.

### Buat Folder Database

```cmd
mkdir db
```

---

## 7. Langkah 5 - Install Dependencies

### Jika Menggunakan Bun:

```cmd
bun install
```

### Jika Menggunakan npm:

```cmd
npm install
```

Tunggu proses instalasi selesai. Ini akan mendownload semua packages yang dibutuhkan (sekitar 200+ packages).

> **Waktu estimasi**: 2-5 menit tergantung kecepatan internet.

---

## 8. Langkah 6 - Setup Database

### Generate Prisma Client

Perintah ini membuat TypeScript types dari schema database.

**Dengan Bun:**
```cmd
bun run db:generate
```

**Dengan npm:**
```cmd
npx prisma generate
```

### Push Schema ke Database

Perintah ini membuat file SQLite database sesuai schema yang didefinisikan.

**Dengan Bun:**
```cmd
bun run db:push
```

**Dengan npm:**
```cmd
npx prisma db push
```

Jika berhasil, outputnya kurang lebih:

```
Your database is now in sync with your Prisma schema.
```

File database akan dibuat di: `db/custom.db`

---

## 9. Langkah 7 - Seed Database

Seed akan mengisi database dengan data awal (akun demo, menu, kota, dll).

**Dengan Bun:**
```cmd
bun run prisma/seed.ts
```

**Dengan npm:**
```cmd
npx tsx prisma/seed.ts
```

> Jika `tsx` belum terinstall, install dulu: `npm install -g tsx`

Jika berhasil, outputnya:

```
🌱 Seeding SPOT database...
📋 Creating AppSettings...
   ✅ 9 app settings created
🏙️  Creating ZoneCities...
   ✅ Samarinda (id: ...)
   ✅ Balikpapan (id: ...)
   ✅ Tenggarong (id: ...)
   ✅ Bandung (id: ...)
   ✅ 4 cities created
...
🎉 Seeding completed successfully!
```

---

## 10. Langkah 8 - Jalankan Development Server

### Dengan Bun:

```cmd
bun run dev
```

### Dengan npm:

```cmd
npm run dev
```

Tunggu hingga muncul:

```
  ▲ Next.js 16.x.x
  - Local:        http://localhost:3000
  - Environments: .env
```

> Jangan tutup terminal ini. Server harus tetap berjalan.

### Buka di Browser

Buka browser dan kunjungi:

```
http://localhost:3000
```

---

## 11. Langkah 9 - Jalankan Chat Service (Opsional)

Chat service digunakan untuk fitur live chat antara customer, merchant, dan driver.

### Install Dependencies Chat Service

```cmd
cd mini-services\chat-service
```

**Dengan Bun:**
```cmd
bun install
```

**Dengan npm:**
```cmd
npm install
```

### Jalankan Chat Service

Buka **terminal baru** (jangan tutup terminal Next.js), lalu:

```cmd
cd C:\Projects\spot-platform\mini-services\chat-service
```

**Dengan Bun:**
```cmd
bun run dev
```

**Dengan npm:**
```cmd
npx tsx --watch index.ts
```

Output:
```
Chat service running on port 3004
```

---

## 12. Akses Aplikasi

Setelah server berjalan, buka browser:

| URL | Keterangan |
|-----|-----------|
| `http://localhost:3000` | Landing Page SPOT |
| `http://localhost:3000` → Login | Customer App |
| `http://localhost:3000` → Login (Admin) | Admin Dashboard |
| `http://localhost:3000` → Login (Merchant) | Merchant Dashboard |
| `http://localhost:3000` → Login (Driver) | Driver Dashboard |

---

## 13. Akun Default

Semua akun menggunakan password yang sama: **`password123`**

| Role | Email | Password | Nama |
|------|-------|----------|------|
| **Admin** | `admin@spot.id` | `password123` | Admin SPOT |
| **Customer 1** | `customer1@spot.id` | `password123` | Budi Santoso |
| **Customer 2** | `customer2@spot.id` | `password123` | Siti Aminah |
| **Customer 3** | `customer3@spot.id` | `password123` | Ahmad Rizki |
| **Customer 4** | `customer4@spot.id` | `password123` | Dewi Lestari |
| **Customer 5** | `customer5@spot.id` | `password123` | Rina Wulandari |
| **Merchant 1** | `merchant1@spot.id` | `password123` | Haji Syamsul |
| **Merchant 2** | `merchant2@spot.id` | `password123` | Pak Joko Widodo |
| **Merchant 3** | `merchant3@spot.id` | `password123` | Bu Siti Rahayu |
| **Driver 1** | `driver1@spot.id` | `password123` | Dedi Kurniawan |
| **Driver 2** | `driver2@spot.id` | `password123` | Agus Prasetyo |
| **Driver 3** | `driver3@spot.id` | `password123` | Rudi Hermawan |

### Kode Promo Default

| Kode | Diskon | Min. Order | Maks. Diskon |
|------|--------|-----------|-------------|
| `SPOTDISKON` | 20% | Rp 50.000 | Rp 30.000 |
| `FREEONGKIR` | Rp 15.000 | Rp 30.000 | - |
| `SPOTNEW` | 30% | Rp 30.000 | Rp 50.000 |

---

## 14. Troubleshooting

### Error: "prisma: command not found"

```cmd
npx prisma generate
npx prisma db push
```

### Error: "DATABASE_URL is not set"

Pastikan file `.env` ada di root proyek dan berisi:
```env
DATABASE_URL=file:./db/custom.db
```

### Error: "Port 3000 is already in use"

Port 3000 sudah dipakai aplikasi lain. Cari dan matikan proses:

```cmd
netstat -ano | findstr :3000
taskkill /PID <PID_NUMBER> /F
```

Atau gunakan port berbeda:
```cmd
npx next dev -p 3001
```

### Error: "Module not found" setelah clone

Hapus folder `node_modules` dan install ulang:

```cmd
rmdir /s /q node_modules
del package-lock.json
npm install
```

### Error: "sharp" module gagal di Windows

```cmd
npm install sharp --force
```

Atau:
```cmd
npm rebuild sharp
```

### Error TypeScript saat build

Nonaktifkan pengecekan error di `next.config.ts` sudah diatur:
```ts
typescript: {
  ignoreBuildErrors: true,
}
```

### Reset Database (Mulai dari Awal)

```cmd
del db\custom.db
npx prisma db push
bun run prisma/seed.ts
```

### Hot Reload Tidak Bekerja

Pastikan tidak ada file yang di-lock oleh antivirus. Coba restart development server:
1. Tekan `Ctrl + C` di terminal
2. Jalankan ulang: `bun run dev` atau `npm run dev`

---

## 15. Struktur Proyek

```
spot-platform/
├── prisma/
│   ├── schema.prisma          # Database schema
│   └── seed.ts                # Data awal (akun demo, menu, dll)
├── db/
│   └── custom.db              # SQLite database file (auto-generated)
├── src/
│   ├── app/
│   │   ├── layout.tsx         # Root layout
│   │   ├── page.tsx           # Main page (router)
│   │   ├── globals.css        # Global styles & CSS variables
│   │   └── api/               # API routes
│   │       ├── auth/          # Login, Register, Profile
│   │       ├── admin/         # Admin API
│   │       ├── customer/      # Customer API
│   │       ├── merchant/      # Merchant API
│   │       ├── driver/        # Driver API
│   │       └── settings/      # App settings API
│   ├── components/
│   │   ├── ui/                # shadcn/ui components
│   │   ├── auth/              # Login/Register components
│   │   ├── admin/             # Admin dashboard components
│   │   ├── customer/          # Customer app components
│   │   ├── merchant/          # Merchant dashboard components
│   │   ├── driver/            # Driver app components
│   │   └── landing-page.tsx   # Landing page
│   ├── lib/
│   │   ├── api.ts             # API client helper
│   │   ├── auth.ts            # JWT authentication
│   │   ├── db.ts              # Prisma database client
│   │   └── store.ts           # Zustand global state
│   └── types/                 # TypeScript type definitions
├── mini-services/
│   └── chat-service/
│       ├── index.ts           # Socket.IO chat server
│       └── package.json
├── public/                    # Static assets (images, icons)
├── .env                       # Environment variables
├── package.json               # Dependencies & scripts
├── next.config.ts             # Next.js configuration
├── tsconfig.json              # TypeScript configuration
├── tailwind.config.ts         # Tailwind CSS configuration
└── Caddyfile                  # Gateway configuration (production)
```

---

## 16. Tech Stack

| Teknologi | Versi | Keterangan |
|-----------|-------|-----------|
| Next.js | 16.x | React Framework (App Router) |
| React | 19.x | UI Library |
| TypeScript | 5.x | Type-safe JavaScript |
| Prisma | 6.x | ORM (Object-Relational Mapping) |
| SQLite | - | Database (embedded, tanpa install) |
| Tailwind CSS | 4.x | Utility-first CSS |
| shadcn/ui | - | UI Component Library |
| Zustand | 5.x | Client State Management |
| Socket.IO | 4.x | Real-time WebSocket Chat |
| JWT | - | Authentication |
| bcryptjs | - | Password Hashing |
| Framer Motion | 12.x | Animations |
| Recharts | 2.x | Charts & Graphs |
| Leaflet | - | Maps |
| Lucide React | - | Icons |

---

## Perintah Singkat (Quick Reference)

```cmd
# Install dependencies
npm install

# Setup database
npx prisma generate
npx prisma db push

# Seed data demo
npx tsx prisma/seed.ts

# Jalankan development server
npm run dev

# Jalankan chat service (terminal terpisah)
cd mini-services\chat-service
npm install
npx tsx index.ts

# Reset database
del db\custom.db
npx prisma db push
npx tsx prisma/seed.ts

# Lint check
npm run lint
```

---

## Catatan Penting

1. **Jangan upload file `.env` ke Git** - file ini sudah ada di `.gitignore`
2. **File `db/custom.db`** adalah database SQLite lokal - hapus dan push ulang untuk reset
3. **Password default** (`password123`) hanya untuk development - ganti di production!
4. **JWT Secret** di `src/lib/auth.ts` harus diganti untuk production
5. **Port 3000** digunakan oleh Next.js, **Port 3004** digunakan oleh chat service

---

*Dibuat untuk SPOT Platform v0.2.0*
*Terakhir diperbarui: Juli 2025*

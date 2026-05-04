'use client';

import { useState, useEffect, useCallback } from 'react';
import { AuthDialog } from '@/components/auth/auth-dialog';
import { Button } from '@/components/ui/button';
import { useAppStore } from '@/store/app-store';
import type { AppPage } from '@/lib/types';
import {
  Search,
  ChefHat,
  Truck,
  Zap,
  Wallet,
  ShieldCheck,
  CreditCard,
  MapPin,
  Menu,
  X,
  ArrowRight,
  Users,
  Package,
  ClipboardList,
  Phone,
  Mail,
  Instagram,
  ChevronDown,
} from 'lucide-react';
import { motion, useInView } from 'framer-motion';
import { useRef } from 'react';

/* ─── helper: redirect map by role ─── */
function getDashboardPage(role: string): AppPage {
  switch (role) {
    case 'MERCHANT':
      return 'merchant-dashboard';
    case 'DRIVER':
      return 'driver-home';
    case 'ADMIN':
      return 'admin-dashboard';
    default:
      return 'customer-home';
  }
}

/* ─── tiny wrapper: animate-once when section enters viewport ─── */
function FadeIn({
  children,
  className = '',
  delay = 0,
  direction = 'up',
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  direction?: 'up' | 'down' | 'left' | 'right';
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: '-60px' });

  const dirMap = {
    up: { y: 36, x: 0 },
    down: { y: -36, x: 0 },
    left: { x: 36, y: 0 },
    right: { x: -36, y: 0 },
  };
  const { x, y } = dirMap[direction];

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, x, y }}
      animate={inView ? { opacity: 1, x: 0, y: 0 } : { opacity: 0, x, y }}
      transition={{ duration: 0.55, delay, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   LANDING PAGE
   ═══════════════════════════════════════════════════════════════ */
export function LandingPage() {
  /* ── state ── */
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<string>('CUSTOMER');

  const { isAuthenticated, user, navigate } = useAppStore();

  /* ── auto-redirect if already logged in ── */
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(getDashboardPage(user.role));
    }
  }, [isAuthenticated, user, navigate]);

  /* ── auth openers ── */
  const openLogin = useCallback(() => {
    setAuthRole('CUSTOMER');
    setAuthTab('login');
    setAuthOpen(true);
  }, []);

  const openRegister = useCallback(() => {
    setAuthRole('CUSTOMER');
    setAuthTab('register');
    setAuthOpen(true);
  }, []);

  const openOrder = useCallback(() => {
    setAuthRole('CUSTOMER');
    setAuthTab('login');
    setAuthOpen(true);
  }, []);

  const openMerchant = useCallback(() => {
    setAuthRole('MERCHANT');
    setAuthTab('register');
    setAuthOpen(true);
  }, []);

  const openDriver = useCallback(() => {
    setAuthRole('DRIVER');
    setAuthTab('register');
    setAuthOpen(true);
  }, []);

  /* ── smooth scroll helper ── */
  const scrollTo = (id: string) => {
    setMobileMenuOpen(false);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  /* ══════════════════════════════════════════════════════════════
     RENDER
     ══════════════════════════════════════════════════════════════ */
  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-hidden">
      {/* ──────────────────────────────────────────────────────
          NAVBAR
          ────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-lg border-b border-gray-200/60 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-16 md:h-[72px]">
          {/* Logo */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2.5 shrink-0"
          >
            <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center shadow-md shadow-blue-600/30">
              <span className="text-white font-extrabold text-lg leading-none">S</span>
            </div>
            <span className="font-extrabold text-[22px] tracking-tight text-blue-600 select-none">
              SPOT
            </span>
          </button>

          {/* Desktop nav links */}
          <nav className="hidden md:flex items-center gap-8">
            {[
              { label: 'Home', target: 'hero' },
              { label: 'Fitur', target: 'features' },
              { label: 'Kota', target: 'cities' },
              { label: 'Tentang', target: 'footer' },
            ].map((item) => (
              <button
                key={item.target}
                onClick={() => scrollTo(item.target)}
                className="text-sm font-medium text-gray-600 hover:text-blue-600 transition-colors relative group"
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-blue-600 transition-all group-hover:w-full rounded-full" />
              </button>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Button
              variant="outline"
              className="border-blue-600 text-blue-600 hover:bg-blue-50 font-semibold"
              onClick={openLogin}
            >
              Login
            </Button>
            <Button className="bg-blue-600 hover:bg-blue-700 text-white font-semibold shadow-md shadow-blue-600/25">
              Daftar
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>

        {/* Mobile slide-down menu */}
        {mobileMenuOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden bg-white border-b border-gray-200 overflow-hidden"
          >
            <div className="px-4 py-4 space-y-3">
              {[
                { label: 'Home', target: 'hero' },
                { label: 'Fitur', target: 'features' },
                { label: 'Kota', target: 'cities' },
                { label: 'Tentang', target: 'footer' },
              ].map((item) => (
                <button
                  key={item.target}
                  onClick={() => scrollTo(item.target)}
                  className="block w-full text-left px-3 py-2.5 rounded-lg text-gray-700 font-medium hover:bg-blue-50 hover:text-blue-600 transition"
                >
                  {item.label}
                </button>
              ))}
              <div className="pt-3 border-t border-gray-100 flex flex-col gap-2">
                <Button
                  variant="outline"
                  className="w-full border-blue-600 text-blue-600"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openLogin();
                  }}
                >
                  Login
                </Button>
                <Button
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white"
                  onClick={() => {
                    setMobileMenuOpen(false);
                    openRegister();
                  }}
                >
                  Daftar
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </header>

      {/* ──────────────────────────────────────────────────────
          HERO
          ────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative flex flex-col justify-center min-h-[100svh] bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 overflow-hidden"
      >
        {/* Decorative floating circles */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -left-20 w-72 h-72 rounded-full bg-white/5 blur-2xl" />
          <div className="absolute top-1/4 right-[10%] w-96 h-96 rounded-full bg-blue-400/10 blur-3xl" />
          <div className="absolute bottom-[15%] left-[5%] w-56 h-56 rounded-full bg-blue-300/10 blur-2xl" />
          <div className="absolute top-[60%] right-[25%] w-40 h-40 rounded-full bg-white/5 blur-xl" />
          {/* Small floating dots */}
          {[...Array(12)].map((_, i) => (
            <motion.div
              key={i}
              className="absolute rounded-full bg-white/10"
              style={{
                width: 4 + (i % 3) * 4,
                height: 4 + (i % 3) * 4,
                top: `${8 + (i * 7.5) % 85}%`,
                left: `${5 + (i * 8.5) % 90}%`,
              }}
              animate={{
                y: [0, -12, 0],
                opacity: [0.15, 0.35, 0.15],
              }}
              transition={{
                duration: 3 + (i % 3),
                repeat: Infinity,
                delay: i * 0.4,
                ease: 'easeInOut',
              }}
            />
          ))}
        </div>

        {/* Content */}
        <div className="relative z-10 mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 pt-24 pb-32 text-center">
          <motion.h1
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: 'easeOut' }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-[4rem] font-extrabold text-white leading-tight tracking-tight"
          >
            Semua Kebutuhan{' '}
            <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">
              Kuliner &amp; Kurir
            </span>{' '}
            Dalam Satu Aplikasi
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: 'easeOut' }}
            className="mt-6 text-base sm:text-lg md:text-xl text-blue-100/90 max-w-3xl mx-auto leading-relaxed"
          >
            Pesan makanan favorit, kirim paket, dan nikmati layanan kurir terpercaya di{' '}
            <strong className="text-white">Samarinda</strong>, <strong className="text-white">Balikpapan</strong>,{' '}
            <strong className="text-white">Tenggarong</strong>, dan <strong className="text-white">Bandung</strong>.
          </motion.p>

          {/* CTA buttons */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.3, ease: 'easeOut' }}
            className="mt-10 flex flex-col sm:flex-row items-center justify-center gap-3 sm:gap-4"
          >
            <Button
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 font-bold text-base sm:text-lg px-8 py-6 shadow-lg shadow-black/15 rounded-xl"
              onClick={openOrder}
            >
              Order Sekarang
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-2 border-white/40 text-white hover:bg-white/10 font-semibold text-base sm:text-lg px-8 py-6 rounded-xl backdrop-blur-sm"
              onClick={openMerchant}
            >
              Daftar Merchant
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-2 border-white/40 text-white hover:bg-white/10 font-semibold text-base sm:text-lg px-8 py-6 rounded-xl backdrop-blur-sm"
              onClick={openDriver}
            >
              Daftar Driver
            </Button>
          </motion.div>

          {/* Stats row */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.5, ease: 'easeOut' }}
            className="mt-16 grid grid-cols-3 gap-4 sm:gap-8 max-w-lg mx-auto"
          >
            {[
              { icon: Users, value: '1000+', label: 'Merchant' },
              { icon: Package, value: '500+', label: 'Driver' },
              { icon: ClipboardList, value: '50K+', label: 'Pesanan' },
            ].map((stat) => (
              <div key={stat.label} className="text-center">
                <div className="flex items-center justify-center gap-1.5 mb-1">
                  <stat.icon className="h-4 w-4 text-blue-200" />
                  <span className="text-2xl sm:text-3xl font-extrabold text-white">{stat.value}</span>
                </div>
                <span className="text-xs sm:text-sm text-blue-200 font-medium">{stat.label}</span>
              </div>
            ))}
          </motion.div>
        </div>

        {/* Wave SVG divider */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="relative block w-full h-[60px] sm:h-[80px] md:h-[100px]"
          >
            <path
              d="M0,64 C360,120 720,0 1080,64 C1260,96 1380,80 1440,64 L1440,120 L0,120 Z"
              fill="white"
            />
          </svg>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          HOW IT WORKS – Cara Kerja
          ────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="relative py-20 md:py-28 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <p className="text-sm font-semibold text-blue-600 tracking-wider uppercase mb-2">
              Cara Kerja
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Semudah <span className="text-blue-600">1-2-3</span>
            </h2>
            <p className="mt-3 text-gray-500 max-w-xl mx-auto">
              Pesan makanan favorit Anda hanya dalam tiga langkah sederhana
            </p>
          </FadeIn>

          <div className="relative grid grid-cols-1 md:grid-cols-3 gap-10 md:gap-6">
            {/* Dashed connecting line – desktop only */}
            <div className="hidden md:block absolute top-[52px] left-[calc(16.66%+20px)] right-[calc(16.66%+20px)] border-t-2 border-dashed border-blue-200" />

            {[
              {
                num: 1,
                icon: Search,
                title: 'Pilih & Pesan',
                desc: 'Temukan menu favorit dari merchant terdekat',
              },
              {
                num: 2,
                icon: ChefHat,
                title: 'Merchant Siapkan',
                desc: 'Merchant memproses pesanan Anda dengan cepat',
              },
              {
                num: 3,
                icon: Truck,
                title: 'Driver Antar',
                desc: 'Driver terpercaya mengantar pesanan ke tujuan',
              },
            ].map((step, i) => (
              <FadeIn key={step.num} delay={i * 0.15} className="flex flex-col items-center text-center">
                <div className="relative z-10 w-[72px] h-[72px] rounded-full bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/25 mb-5">
                  <step.icon className="h-8 w-8 text-white" />
                  <span className="absolute -top-2 -right-2 w-7 h-7 bg-amber-400 text-amber-900 text-xs font-extrabold rounded-full flex items-center justify-center shadow">
                    {step.num}
                  </span>
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">{step.title}</h3>
                <p className="text-gray-500 text-sm max-w-[220px]">{step.desc}</p>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          FEATURES – Kenapa Pilih SPOT?
          ────────────────────────────────────────────────────── */}
      <section id="features" className="relative py-20 md:py-28 bg-gray-50/80">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <p className="text-sm font-semibold text-blue-600 tracking-wider uppercase mb-2">
              Fitur Unggulan
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Kenapa Pilih <span className="text-blue-600">SPOT</span>?
            </h2>
            <p className="mt-3 text-gray-500 max-w-xl mx-auto">
              Dirancang untuk memberikan pengalaman terbaik bagi pelanggan, merchant, dan driver
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Zap,
                title: 'Pesan Antar Cepat',
                desc: 'Estimasi pengiriman 15-30 menit untuk area dalam kota',
              },
              {
                icon: Wallet,
                title: 'Harga Terjangkau',
                desc: 'Biaya kirim transparan tanpa biaya tersembunyi',
              },
              {
                icon: ShieldCheck,
                title: 'Driver Terpercaya',
                desc: 'Semua driver telah terverifikasi dan berpengalaman',
              },
              {
                icon: CreditCard,
                title: 'Pembayaran Mudah',
                desc: 'Bayar dengan wallet, tunai, atau metode lainnya',
              },
            ].map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.1}>
                <div className="group relative bg-white rounded-2xl p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-blue-100/50 hover:-translate-y-1 transition-all duration-300">
                  <div className="w-14 h-14 rounded-2xl bg-blue-50 group-hover:bg-blue-100 flex items-center justify-center mb-4 transition-colors duration-300">
                    <f.icon className="h-7 w-7 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{f.title}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          CITIES – Tersedia di Kota-Kota
          ────────────────────────────────────────────────────── */}
      <section id="cities" className="py-20 md:py-28 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-16">
            <p className="text-sm font-semibold text-blue-600 tracking-wider uppercase mb-2">
              Wilayah Layanan
            </p>
            <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
              Tersedia di <span className="text-blue-600">Kota-Kota</span>
            </h2>
            <p className="mt-3 text-gray-500 max-w-xl mx-auto">
              Kami hadir untuk melayani kebutuhan kuliner dan kurir Anda
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                name: 'Samarinda',
                subtitle: 'Ibu kota Kalimantan Timur',
                color: 'from-blue-500 to-blue-600',
              },
              {
                name: 'Balikpapan',
                subtitle: 'Kota minyak & gateway Borneo',
                color: 'from-emerald-500 to-emerald-600',
              },
              {
                name: 'Tenggarong',
                subtitle: 'Kota raja & wisata sejarah Kutai',
                color: 'from-amber-500 to-amber-600',
              },
              {
                name: 'Bandung',
                subtitle: 'Paris van Java & kota kreatif',
                color: 'from-purple-500 to-purple-600',
              },
            ].map((city, i) => (
              <FadeIn key={city.name} delay={i * 0.1}>
                <div className="group relative bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                  {/* Colored top accent */}
                  <div className={`h-2 w-full bg-gradient-to-r ${city.color}`} />
                  <div className="p-6 flex flex-col items-center text-center">
                    <div
                      className={`w-16 h-16 rounded-full bg-gradient-to-br ${city.color} flex items-center justify-center mb-4 shadow-lg group-hover:scale-110 transition-transform duration-300`}
                    >
                      <MapPin className="h-7 w-7 text-white" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-1">{city.name}</h3>
                    <p className="text-sm text-gray-500">{city.subtitle}</p>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          CTA BANNER – Mulai Sekarang
          ────────────────────────────────────────────────────── */}
      <section className="relative py-20 md:py-28 bg-gradient-to-br from-blue-600 via-blue-700 to-blue-900 overflow-hidden">
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-10 -right-10 w-80 h-80 rounded-full bg-blue-400/15 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-64 h-64 rounded-full bg-blue-300/15 blur-3xl" />
        </div>

        <FadeIn className="relative z-10 mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">
            Bergabung dengan ribuan{' '}
            <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">
              pengguna SPOT
            </span>
          </h2>
          <p className="mt-5 text-blue-100 text-base sm:text-lg max-w-xl mx-auto leading-relaxed">
            Daftar sekarang dan nikmati kemudahan pesan antar makanan serta layanan kurir terpercaya
          </p>
          <div className="mt-10">
            <Button
              size="lg"
              className="bg-white text-blue-700 hover:bg-blue-50 font-bold text-lg px-10 py-7 rounded-xl shadow-lg shadow-black/15"
              onClick={openRegister}
            >
              Daftar Sekarang
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </div>
        </FadeIn>
      </section>

      {/* ──────────────────────────────────────────────────────
          FOOTER
          ────────────────────────────────────────────────────── */}
      <footer id="footer" className="bg-gray-900 text-gray-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 md:py-20">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10">
            {/* Brand column */}
            <div className="sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2.5 mb-4">
                <div className="w-9 h-9 bg-blue-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-extrabold text-lg leading-none">S</span>
                </div>
                <span className="font-extrabold text-xl text-white select-none">SPOT</span>
              </div>
              <p className="text-sm leading-relaxed max-w-xs">
                Platform pesan antar makanan dan layanan kurir terpercaya di Kalimantan &amp; Jawa Barat.
              </p>
            </div>

            {/* Tentang */}
            <div>
              <h4 className="text-white font-bold text-sm mb-4 uppercase tracking-wider">Tentang</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button className="hover:text-white transition-colors">Tentang Kami</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Karir</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Blog</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Kebijakan Privasi</button>
                </li>
              </ul>
            </div>

            {/* Layanan */}
            <div>
              <h4 className="text-white font-bold text-sm mb-4 uppercase tracking-wider">Layanan</h4>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button className="hover:text-white transition-colors">Pesan Antar Makanan</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Kirim Paket</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Daftar Merchant</button>
                </li>
                <li>
                  <button className="hover:text-white transition-colors">Jadi Driver</button>
                </li>
              </ul>
            </div>

            {/* Kontak */}
            <div>
              <h4 className="text-white font-bold text-sm mb-4 uppercase tracking-wider">Kontak</h4>
              <ul className="space-y-3 text-sm">
                <li className="flex items-center gap-2">
                  <Mail className="h-4 w-4 shrink-0" />
                  <span>hello@spotapp.id</span>
                </li>
                <li className="flex items-center gap-2">
                  <Phone className="h-4 w-4 shrink-0" />
                  <span>+62 812 3456 7890</span>
                </li>
                <li className="flex items-center gap-2">
                  <Instagram className="h-4 w-4 shrink-0" />
                  <span>@spotapp.id</span>
                </li>
              </ul>
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="border-t border-gray-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs">
            <span>&copy; 2024 SPOT Technology. All rights reserved.</span>
            <span className="text-gray-500">Made with ❤️ in Indonesia</span>
          </div>
        </div>
      </footer>

      {/* ── Auth Dialog ── */}
      <AuthDialog
        open={authOpen}
        onOpenChange={(open) => {
          setAuthOpen(open);
          if (!open) {
            /* keep last role/tab for next open */
          }
        }}
        defaultTab={authTab}
        defaultRole={authRole}
      />
    </div>
  );
}

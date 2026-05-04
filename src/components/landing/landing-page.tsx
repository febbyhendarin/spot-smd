'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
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
} from 'lucide-react';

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

/* ─── CSS animation wrapper using IntersectionObserver ─── */
function FadeIn({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold: 0.1, rootMargin: '-40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: visible ? 1 : 0,
        transform: visible ? 'translateY(0)' : 'translateY(20px)',
        transition: `opacity 0.5s ease ${delay}s, transform 0.5s ease ${delay}s`,
      }}
    >
      {children}
    </div>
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

  const { isAuthenticated, user, navigate, appSettings } = useAppStore();

  const appName = appSettings?.appName || 'SPOT';
  const slogan = appSettings?.slogan || '';
  const logo = appSettings?.logo || '';
  const companyName = appSettings?.companyName || 'SPOT Technology';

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
      <header className="sticky top-0 z-50 w-full bg-white/90 backdrop-blur-lg border-b border-gray-100 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-14 sm:h-16">
          {/* Logo */}
          <button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            className="flex items-center gap-2 shrink-0"
          >
            <div className="w-8 h-8 sm:w-9 sm:h-9 bg-orange-600 rounded-lg flex items-center justify-center shadow-md shadow-orange-600/20 overflow-hidden">
              {logo ? (
                <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
              ) : (
                <span className="text-white font-extrabold text-base sm:text-lg leading-none">{appName.charAt(0) || 'S'}</span>
              )}
            </div>
            <span className="font-extrabold text-lg sm:text-[22px] tracking-tight text-orange-600 select-none">
              {appName}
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
                className="text-sm font-medium text-gray-600 hover:text-orange-600 transition-colors relative group"
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-orange-600 transition-all group-hover:w-full rounded-full" />
              </button>
            ))}
          </nav>

          {/* Desktop CTA */}
          <div className="hidden md:flex items-center gap-3">
            <Button
              variant="outline"
              className="border-orange-600 text-orange-600 hover:bg-orange-50 font-semibold"
              onClick={openLogin}
            >
              Login
            </Button>
            <Button className="bg-orange-600 hover:bg-orange-700 text-white font-semibold shadow-md shadow-orange-600/25"
              onClick={openRegister}
            >
              Daftar
            </Button>
          </div>

          {/* Mobile hamburger */}
          <button
            className="md:hidden p-2 rounded-lg hover:bg-gray-100 transition"
            onClick={() => setMobileMenuOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile slide-down menu */}
        <div
          className="md:hidden bg-white border-t border-gray-100 overflow-hidden transition-all duration-300"
          style={{ maxHeight: mobileMenuOpen ? '380px' : '0', opacity: mobileMenuOpen ? 1 : 0 }}
        >
          <div className="px-4 py-3 space-y-1">
            {[
              { label: 'Home', target: 'hero' },
              { label: 'Fitur', target: 'features' },
              { label: 'Kota', target: 'cities' },
              { label: 'Tentang', target: 'footer' },
            ].map((item) => (
              <button
                key={item.target}
                onClick={() => scrollTo(item.target)}
                className="block w-full text-left px-3 py-2.5 rounded-lg text-gray-700 font-medium hover:bg-orange-50 hover:text-orange-600 transition text-sm"
              >
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-gray-100 flex flex-col gap-2">
              <Button
                variant="outline"
                className="w-full border-orange-600 text-orange-600 text-sm"
                onClick={() => { setMobileMenuOpen(false); openLogin(); }}
              >
                Login
              </Button>
              <Button
                className="w-full bg-orange-600 hover:bg-orange-700 text-white text-sm"
                onClick={() => { setMobileMenuOpen(false); openRegister(); }}
              >
                Daftar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* ──────────────────────────────────────────────────────
          HERO - Mobile-first design
          ────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative flex flex-col justify-center min-h-[85svh] sm:min-h-[100svh] bg-gradient-to-br from-orange-600 via-orange-700 to-orange-900 overflow-hidden"
      >
        {/* Decorative elements */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-16 -left-16 w-56 h-56 sm:w-72 sm:h-72 rounded-full bg-white/5 blur-2xl" />
          <div className="absolute top-1/4 right-[5%] w-64 h-64 sm:w-96 sm:h-96 rounded-full bg-orange-400/10 blur-3xl" />
          <div className="absolute bottom-[10%] left-[5%] w-40 h-40 sm:w-56 sm:h-56 rounded-full bg-orange-300/10 blur-2xl" />
          {/* Subtle animated dots - fewer on mobile */}
          {[...Array(8)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-white/8 animate-float"
              style={{
                width: 3 + (i % 3) * 3,
                height: 3 + (i % 3) * 3,
                top: `${10 + (i * 11) % 80}%`,
                left: `${8 + (i * 12) % 85}%`,
                animationDuration: `${3 + (i % 3)}s`,
                animationDelay: `${i * 0.4}s`,
              }}
            />
          ))}
        </div>

        {/* Content - mobile first */}
        <div className="relative z-10 mx-auto max-w-5xl px-5 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-28 sm:pb-32 text-center">
          {/* Mobile: Logo + App Name */}
          <div className="flex flex-col items-center gap-3 mb-6 sm:mb-8">
            {logo && (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center overflow-hidden shadow-lg border border-white/20">
                <img src={logo} alt={appName} className="w-12 h-12 sm:w-16 sm:h-16 object-contain" />
              </div>
            )}
            <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold text-white leading-tight tracking-tight">
              {appName}
            </h1>
            {slogan && (
              <p className="text-base sm:text-lg md:text-xl text-orange-200 font-medium max-w-md sm:max-w-2xl">
                {slogan}
              </p>
            )}
          </div>

          {/* Desktop hero subtitle */}
          <div className="hidden sm:block">
            <h2 className="text-3xl sm:text-4xl md:text-[3.5rem] font-extrabold text-white leading-tight tracking-tight">
              Semua Kebutuhan{' '}
              <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">
                Kuliner &amp; Kurir
              </span>{' '}
              Dalam Satu Aplikasi
            </h2>
            <p className="mt-5 text-base sm:text-lg md:text-xl text-orange-100/90 max-w-3xl mx-auto leading-relaxed">
              Pesan makanan favorit, kirim paket, dan nikmati layanan kurir terpercaya di{' '}
              <strong className="text-white">Balikpapan</strong>,{' '}
              <strong className="text-white">Tenggarong</strong>, dan <strong className="text-white">Bandung</strong>.
            </p>
          </div>

          {/* CTA buttons - compact on mobile */}
          <div className="mt-8 sm:mt-10 flex flex-col sm:flex-row items-center justify-center gap-2.5 sm:gap-4 w-full max-w-xs sm:max-w-none mx-auto">
            <Button
              size="lg"
              className="w-full sm:w-auto bg-white text-orange-700 hover:bg-orange-50 font-bold text-sm sm:text-base px-6 sm:px-8 py-5 sm:py-6 shadow-lg shadow-black/10 rounded-xl"
              onClick={openOrder}
            >
              Order Sekarang
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <div className="flex gap-2.5 w-full sm:w-auto">
              <Button
                size="lg"
                variant="outline"
                className="flex-1 sm:flex-auto border-2 border-white/40 text-white hover:bg-white/10 font-semibold text-xs sm:text-sm px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm"
                onClick={openMerchant}
              >
                Daftar Merchant
              </Button>
              <Button
                size="lg"
                variant="outline"
                className="flex-1 sm:flex-auto border-2 border-white/40 text-white hover:bg-white/10 font-semibold text-xs sm:text-sm px-4 sm:px-6 py-4 sm:py-6 rounded-xl backdrop-blur-sm"
                onClick={openDriver}
              >
                Daftar Driver
              </Button>
            </div>
          </div>

          {/* Stats row - compact on mobile */}
          <div className="mt-12 sm:mt-16 grid grid-cols-3 gap-3 sm:gap-8 max-w-sm sm:max-w-lg mx-auto">
            {[
              { icon: Users, value: '1000+', label: 'Merchant' },
              { icon: Package, value: '500+', label: 'Driver' },
              { icon: ClipboardList, value: '50K+', label: 'Pesanan' },
            ].map((stat) => (
              <div key={stat.label} className="text-center bg-white/10 backdrop-blur-sm rounded-xl py-3 sm:py-0 sm:bg-transparent">
                <div className="flex items-center justify-center gap-1 mb-0.5 sm:mb-1">
                  <stat.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-orange-200" />
                  <span className="text-xl sm:text-2xl md:text-3xl font-extrabold text-white">{stat.value}</span>
                </div>
                <span className="text-[11px] sm:text-sm text-orange-200 font-medium">{stat.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Wave SVG divider */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="relative block w-full h-[40px] sm:h-[60px] md:h-[100px]"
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
      <section id="how-it-works" className="relative py-14 sm:py-20 md:py-28 bg-white">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-10 sm:mb-16">
            <p className="text-xs sm:text-sm font-semibold text-orange-600 tracking-wider uppercase mb-2">
              Cara Kerja
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
              Semudah <span className="text-orange-600">1-2-3</span>
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-gray-500 max-w-xl mx-auto">
              Pesan makanan favorit Anda hanya dalam tiga langkah sederhana
            </p>
          </FadeIn>

          <div className="relative grid grid-cols-1 sm:grid-cols-3 gap-8 sm:gap-6">
            {/* Dashed connecting line – desktop only */}
            <div className="hidden sm:block absolute top-[52px] left-[calc(16.66%+20px)] right-[calc(16.66%+20px)] border-t-2 border-dashed border-orange-200" />

            {[
              { num: 1, icon: Search, title: 'Pilih & Pesan', desc: 'Temukan menu favorit dari merchant terdekat' },
              { num: 2, icon: ChefHat, title: 'Merchant Siapkan', desc: 'Merchant memproses pesanan Anda dengan cepat' },
              { num: 3, icon: Truck, title: 'Driver Antar', desc: 'Driver terpercaya mengantar pesanan ke tujuan' },
            ].map((step, i) => (
              <FadeIn key={step.num} delay={i * 0.15} className="flex flex-col items-center text-center">
                <div className="relative z-10 w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-full bg-orange-600 flex items-center justify-center shadow-lg shadow-orange-600/25 mb-4 sm:mb-5">
                  <step.icon className="h-7 w-7 sm:h-8 sm:w-8 text-white" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 sm:w-7 sm:h-7 bg-amber-400 text-amber-900 text-[11px] sm:text-xs font-extrabold rounded-full flex items-center justify-center shadow">
                    {step.num}
                  </span>
                </div>
                <h3 className="text-base sm:text-lg font-bold text-gray-900 mb-1">{step.title}</h3>
                <p className="text-gray-500 text-xs sm:text-sm max-w-[200px] sm:max-w-[220px]">{step.desc}</p>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          FEATURES – Kenapa Pilih SPOT?
          ────────────────────────────────────────────────────── */}
      <section id="features" className="relative py-14 sm:py-20 md:py-28 bg-gray-50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-10 sm:mb-16">
            <p className="text-xs sm:text-sm font-semibold text-orange-600 tracking-wider uppercase mb-2">
              Fitur Unggulan
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
              Kenapa Pilih <span className="text-orange-600">{appName}</span>?
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-gray-500 max-w-xl mx-auto">
              Dirancang untuk memberikan pengalaman terbaik bagi pelanggan, merchant, dan driver
            </p>
          </FadeIn>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-6">
            {[
              { icon: Zap, title: 'Pesan Antar Cepat', desc: 'Estimasi pengiriman 15-30 menit' },
              { icon: Wallet, title: 'Harga Terjangkau', desc: 'Biaya transparan tanpa biaya tersembunyi' },
              { icon: ShieldCheck, title: 'Driver Terpercaya', desc: 'Terverifikasi & berpengalaman' },
              { icon: CreditCard, title: 'Pembayaran Mudah', desc: 'Wallet, tunai, atau metode lain' },
            ].map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.1}>
                <div className="group relative bg-white rounded-xl sm:rounded-2xl p-4 sm:p-6 shadow-sm border border-gray-100 hover:shadow-lg hover:shadow-orange-100/50 hover:-translate-y-1 transition-all duration-300 h-full">
                  <div className="w-11 h-11 sm:w-14 sm:h-14 rounded-xl sm:rounded-2xl bg-orange-50 group-hover:bg-orange-100 flex items-center justify-center mb-3 sm:mb-4 transition-colors duration-300">
                    <f.icon className="h-5 w-5 sm:h-7 sm:w-7 text-orange-600" />
                  </div>
                  <h3 className="text-sm sm:text-lg font-bold text-gray-900 mb-1 sm:mb-2">{f.title}</h3>
                  <p className="text-xs sm:text-sm text-gray-500 leading-relaxed">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          CITIES – Tersedia di Kota-Kota
          ────────────────────────────────────────────────────── */}
      <section id="cities" className="py-14 sm:py-20 md:py-28 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-10 sm:mb-16">
            <p className="text-xs sm:text-sm font-semibold text-orange-600 tracking-wider uppercase mb-2">
              Wilayah Layanan
            </p>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-gray-900 tracking-tight">
              Tersedia di <span className="text-orange-600">Kota-Kota</span>
            </h2>
            <p className="mt-2 sm:mt-3 text-sm sm:text-base text-gray-500 max-w-xl mx-auto">
              Kami hadir untuk melayani kebutuhan kuliner dan kurir Anda
            </p>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {[
              { name: 'Balikpapan', subtitle: 'Kota minyak & gateway Borneo', color: 'from-emerald-500 to-emerald-600' },
              { name: 'Tenggarong', subtitle: 'Kota raja & wisata sejarah Kutai', color: 'from-amber-500 to-amber-600' },
              { name: 'Bandung', subtitle: 'Paris van Java & kota kreatif', color: 'from-purple-500 to-purple-600' },
            ].map((city, i) => (
              <FadeIn key={city.name} delay={i * 0.1}>
                <div className="group relative bg-white rounded-xl sm:rounded-2xl border border-gray-100 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                  <div className={`h-1.5 sm:h-2 w-full bg-gradient-to-r ${city.color}`} />
                  <div className="p-5 sm:p-6 flex items-center sm:flex-col sm:items-center sm:text-center gap-4 sm:gap-0">
                    <div className={`w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-gradient-to-br ${city.color} flex items-center justify-center flex-shrink-0 shadow-lg group-hover:scale-110 transition-transform duration-300`}>
                      <MapPin className="h-5 w-5 sm:h-7 sm:w-7 text-white" />
                    </div>
                    <div className="sm:mt-3">
                      <h3 className="text-base sm:text-lg font-bold text-gray-900">{city.name}</h3>
                      <p className="text-xs sm:text-sm text-gray-500 mt-0.5 sm:mt-1">{city.subtitle}</p>
                    </div>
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
      <section className="relative py-14 sm:py-20 md:py-28 bg-gradient-to-br from-orange-600 via-orange-700 to-orange-900 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-10 -right-10 w-64 h-64 sm:w-80 sm:h-80 rounded-full bg-orange-400/15 blur-3xl" />
          <div className="absolute -bottom-10 -left-10 w-48 h-48 sm:w-64 sm:h-64 rounded-full bg-orange-300/15 blur-3xl" />
        </div>

        <FadeIn className="relative z-10 mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">
            Bergabung dengan ribuan{' '}
            <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">
              pengguna {appName}
            </span>
          </h2>
          <p className="mt-4 sm:mt-5 text-orange-100 text-sm sm:text-base md:text-lg max-w-xl mx-auto leading-relaxed">
            Daftar sekarang dan nikmati kemudahan pesan antar makanan serta layanan kurir terpercaya
          </p>
          <div className="mt-8 sm:mt-10">
            <Button
              size="lg"
              className="bg-white text-orange-700 hover:bg-orange-50 font-bold text-sm sm:text-base md:text-lg px-8 sm:px-10 py-5 sm:py-7 rounded-xl shadow-lg shadow-black/10 w-full sm:w-auto max-w-xs"
              onClick={openRegister}
            >
              Daftar Sekarang
              <ArrowRight className="ml-2 h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          </div>
        </FadeIn>
      </section>

      {/* ──────────────────────────────────────────────────────
          FOOTER
          ────────────────────────────────────────────────────── */}
      <footer id="footer" className="bg-gray-900 text-gray-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-20">
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
            {/* Brand column */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 mb-3 sm:mb-4">
                <div className="w-8 h-8 bg-orange-600 rounded-lg flex items-center justify-center overflow-hidden">
                  {logo ? (
                    <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
                  ) : (
                    <span className="text-white font-extrabold text-base leading-none">{appName.charAt(0) || 'S'}</span>
                  )}
                </div>
                <span className="font-extrabold text-lg sm:text-xl text-white select-none">{appName}</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed max-w-xs">
                Platform pesan antar makanan dan layanan kurir terpercaya di Kalimantan &amp; Jawa Barat.
              </p>
            </div>

            {/* Tentang */}
            <div>
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Tentang</h4>
              <ul className="space-y-2 sm:space-y-2.5 text-xs sm:text-sm">
                <li><button className="hover:text-white transition-colors">Tentang Kami</button></li>
                <li><button className="hover:text-white transition-colors">Karir</button></li>
                <li><button className="hover:text-white transition-colors">Blog</button></li>
                <li><button className="hover:text-white transition-colors">Kebijakan Privasi</button></li>
              </ul>
            </div>

            {/* Layanan */}
            <div>
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Layanan</h4>
              <ul className="space-y-2 sm:space-y-2.5 text-xs sm:text-sm">
                <li><button className="hover:text-white transition-colors">Pesan Antar Makanan</button></li>
                <li><button className="hover:text-white transition-colors">Kirim Paket</button></li>
                <li><button className="hover:text-white transition-colors">Daftar Merchant</button></li>
                <li><button className="hover:text-white transition-colors">Jadi Driver</button></li>
              </ul>
            </div>

            {/* Kontak */}
            <div className="col-span-2 sm:col-span-1">
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Kontak</h4>
              <ul className="space-y-2 sm:space-y-3 text-xs sm:text-sm">
                <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /><span>hello@spotapp.id</span></li>
                <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /><span>+62 812 3456 7890</span></li>
                <li className="flex items-center gap-2"><Instagram className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" /><span>@spotapp.id</span></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-gray-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span>&copy; 2024 {companyName}. All rights reserved.</span>
            <span className="text-gray-500">Made with love in Indonesia</span>
          </div>
        </div>
      </footer>

      {/* ── Auth Dialog ── */}
      <AuthDialog
        open={authOpen}
        onOpenChange={setAuthOpen}
        defaultTab={authTab}
        defaultRole={authRole}
      />
    </div>
  );
}

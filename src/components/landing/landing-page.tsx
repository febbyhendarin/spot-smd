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
  Phone,
  Mail,
  Instagram,
  Star,
  Clock,
  Utensils,
  ChevronRight,
  TrendingUp,
} from 'lucide-react';

/* ─── helper: redirect map by role ─── */
function getDashboardPage(role: string): AppPage {
  switch (role) {
    case 'MERCHANT': return 'merchant-dashboard';
    case 'DRIVER': return 'driver-home';
    case 'ADMIN': return 'admin-dashboard';
    default: return 'customer-home';
  }
}

/* ─── Fade-in on scroll ─── */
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
      { threshold: 0.08, rootMargin: '-20px 0px' }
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
        transform: visible ? 'translateY(0)' : 'translateY(24px)',
        transition: `opacity 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s, transform 0.6s cubic-bezier(0.16,1,0.3,1) ${delay}s`,
      }}
    >
      {children}
    </div>
  );
}

/* ═══════════════════════════════════════════════════════════════
   LANDING PAGE — Mobile-first Redesign
   ═══════════════════════════════════════════════════════════════ */
export function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [authOpen, setAuthOpen] = useState(false);
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authRole, setAuthRole] = useState<string>('CUSTOMER');

  const { isAuthenticated, user, navigate, appSettings } = useAppStore();

  const appName = appSettings?.appName || 'SPOT';
  const slogan = appSettings?.slogan || '';
  const logo = appSettings?.logo || '';
  const companyName = appSettings?.companyName || 'SPOT Technology';

  /* auto-redirect if logged in */
  useEffect(() => {
    if (isAuthenticated && user) navigate(getDashboardPage(user.role));
  }, [isAuthenticated, user, navigate]);

  /* auth openers */
  const openLogin = useCallback(() => { setAuthRole('CUSTOMER'); setAuthTab('login'); setAuthOpen(true); }, []);
  const openRegister = useCallback(() => { setAuthRole('CUSTOMER'); setAuthTab('register'); setAuthOpen(true); }, []);
  const openOrder = useCallback(() => { setAuthRole('CUSTOMER'); setAuthTab('login'); setAuthOpen(true); }, []);
  const openMerchant = useCallback(() => { setAuthRole('MERCHANT'); setAuthTab('register'); setAuthOpen(true); }, []);
  const openDriver = useCallback(() => { setAuthRole('DRIVER'); setAuthTab('register'); setAuthOpen(true); }, []);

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
          NAVBAR — Floating glass style on mobile
          ────────────────────────────────────────────────────── */}
      <header className="fixed top-0 left-0 right-0 z-50 bg-white/80 backdrop-blur-xl border-b border-white/50 shadow-sm">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex items-center justify-between h-14 sm:h-16">
          <button onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })} className="flex items-center gap-2 shrink-0">
            <div className="w-9 h-9 bg-sky-400 rounded-xl flex items-center justify-center shadow-md shadow-sky-400/30 overflow-hidden">
              {logo ? (
                <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
              ) : (
                <span className="text-white font-extrabold text-sm leading-none">{appName.charAt(0) || 'S'}</span>
              )}
            </div>
            <span className="font-extrabold text-lg sm:text-xl tracking-tight text-sky-400 select-none">{appName}</span>
          </button>

          {/* Desktop nav */}
          <nav className="hidden md:flex items-center gap-8">
            {[
              { label: 'Home', target: 'hero' },
              { label: 'Layanan', target: 'services' },
              { label: 'Kota', target: 'cities' },
              { label: 'Tentang', target: 'footer' },
            ].map((item) => (
              <button
                key={item.target}
                onClick={() => scrollTo(item.target)}
                className="text-sm font-medium text-slate-600 hover:text-sky-400 transition-colors relative group"
              >
                {item.label}
                <span className="absolute -bottom-1 left-0 w-0 h-0.5 bg-sky-400 transition-all group-hover:w-full rounded-full" />
              </button>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <Button variant="outline" className="border-sky-400 text-sky-400 hover:bg-sky-100 font-semibold" onClick={openLogin}>Login</Button>
            <Button className="bg-sky-500 hover:bg-sky-600 text-white font-semibold shadow-md shadow-sky-400/25" onClick={openRegister}>Daftar</Button>
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-2.5 -mr-2.5 rounded-xl hover:bg-slate-100 transition active:scale-95" onClick={() => setMobileMenuOpen((o) => !o)} aria-label="Toggle menu">
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile slide-down */}
        <div className="md:hidden bg-white/95 backdrop-blur-xl border-t border-slate-100 overflow-hidden transition-all duration-300" style={{ maxHeight: mobileMenuOpen ? '400px' : '0', opacity: mobileMenuOpen ? 1 : 0 }}>
          <div className="px-4 py-4 space-y-1">
            {[
              { label: 'Home', target: 'hero' },
              { label: 'Layanan', target: 'services' },
              { label: 'Kota', target: 'cities' },
              { label: 'Tentang', target: 'footer' },
            ].map((item) => (
              <button key={item.target} onClick={() => scrollTo(item.target)} className="block w-full text-left px-4 py-3 rounded-xl text-slate-700 font-medium hover:bg-sky-100 hover:text-sky-500 transition text-sm">
                {item.label}
              </button>
            ))}
            <div className="pt-3 mt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
              <Button variant="outline" className="border-sky-400 text-sky-400 text-sm h-12" onClick={() => { setMobileMenuOpen(false); openLogin(); }}>Login</Button>
              <Button className="bg-sky-500 hover:bg-sky-600 text-white text-sm h-12" onClick={() => { setMobileMenuOpen(false); openRegister(); }}>Daftar</Button>
            </div>
          </div>
        </div>
      </header>

      {/* ──────────────────────────────────────────────────────
          HERO — Immersive mobile-first
          ────────────────────────────────────────────────────── */}
      <section
        id="hero"
        className="relative min-h-[100svh] min-h-[100dvh] flex items-center bg-gradient-to-br from-sky-400 via-sky-500 to-sky-600 overflow-hidden"
      >
        {/* Decorative blobs */}
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          <div className="absolute -top-20 -right-20 w-80 h-80 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="absolute bottom-0 left-0 w-96 h-96 rounded-full bg-sky-600/30 blur-3xl translate-y-1/2" />
          <div className="absolute top-1/3 left-1/4 w-40 h-40 rounded-full bg-white/5 blur-2xl" />
          {/* Floating circles */}
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="absolute rounded-full bg-white/10 animate-float"
              style={{
                width: 4 + (i % 3) * 4,
                height: 4 + (i % 3) * 4,
                top: `${15 + (i * 14) % 70}%`,
                left: `${10 + (i * 17) % 80}%`,
                animationDuration: `${3.5 + (i % 3)}s`,
                animationDelay: `${i * 0.5}s`,
              }}
            />
          ))}
        </div>

        {/* Content */}
        <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-6 lg:px-8 pt-20 sm:pt-24 pb-32 sm:pb-36">
          <div className="flex flex-col items-center text-center">
            {/* Logo icon */}
            {logo && (
              <div className="w-18 h-18 sm:w-24 sm:h-24 rounded-3xl bg-white/15 backdrop-blur-md flex items-center justify-center overflow-hidden shadow-2xl border border-white/20 mb-5 sm:mb-8">
                <img src={logo} alt={appName} className="w-14 h-14 sm:w-18 sm:h-18 object-contain" />
              </div>
            )}

            <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold text-white leading-[1.1] tracking-tight mb-3 sm:mb-4">
              {appName}
            </h1>

            {slogan && (
              <p className="text-sky-100 font-medium text-base sm:text-lg md:text-xl mb-2 max-w-md">{slogan}</p>
            )}

            {/* Desktop subtitle */}
            <div className="hidden sm:block">
              <h2 className="text-3xl md:text-[3.25rem] font-extrabold text-white leading-tight tracking-tight">
                Pesan Makanan &amp; Kurir{' '}
                <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">Mudah</span>
              </h2>
              <p className="mt-4 text-sky-100/90 text-base md:text-lg max-w-2xl mx-auto leading-relaxed">
                Pesan makanan favorit, kirim paket, dan nikmati layanan kurir terpercaya
              </p>
            </div>

            {/* CTA Buttons */}
            <div className="mt-8 sm:mt-10 w-full max-w-sm sm:max-w-none flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
              <Button
                size="lg"
                className="w-full sm:w-auto bg-orange-500 hover:bg-orange-600 text-white font-bold text-base sm:text-lg px-8 py-[18px] shadow-xl shadow-orange-500/30 rounded-2xl"
                onClick={openOrder}
              >
                Order Sekarang
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
              <div className="hidden sm:flex gap-3 w-auto">
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold text-sm px-6 py-[14px] rounded-2xl backdrop-blur-sm"
                  onClick={openMerchant}
                >
                  Daftar Merchant
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="border-2 border-white/30 text-white hover:bg-white/10 font-semibold text-sm px-6 py-[14px] rounded-2xl backdrop-blur-sm"
                  onClick={openDriver}
                >
                  Daftar Driver
                </Button>
              </div>
            </div>

            {/* Mobile: Daftar Merchant / Driver as pills below CTA */}
            <div className="sm:hidden flex gap-3 mt-3 w-full max-w-sm">
              <button onClick={openMerchant} className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold py-3 rounded-xl active:bg-white/25 transition">
                <Utensils className="h-3.5 w-3.5" />
                Merchant
              </button>
              <button onClick={openDriver} className="flex-1 flex items-center justify-center gap-1.5 bg-white/15 backdrop-blur-sm border border-white/20 text-white text-xs font-semibold py-3 rounded-xl active:bg-white/25 transition">
                <Truck className="h-3.5 w-3.5" />
                Driver
              </button>
            </div>

            {/* Stats */}
            <div className="mt-10 sm:mt-14 flex items-center gap-6 sm:gap-10">
              {[
                { value: '1K+', label: 'Merchant' },
                { value: '500+', label: 'Driver' },
                { value: '50K+', label: 'Pesanan' },
              ].map((stat) => (
                <div key={stat.label} className="text-center">
                  <div className="text-xl sm:text-3xl font-extrabold text-white">{stat.value}</div>
                  <div className="text-[11px] sm:text-sm text-sky-200 font-medium mt-0.5">{stat.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Wave divider */}
        <div className="absolute bottom-0 left-0 w-full overflow-hidden leading-none">
          <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="relative block w-full h-8 sm:h-12 md:h-16">
            <path d="M0,40 C240,80 480,10 720,50 C960,90 1200,20 1440,50 L1440,100 L0,100 Z" fill="white" />
          </svg>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          SERVICES — Quick action cards (mobile-first)
          ────────────────────────────────────────────────────── */}
      <section id="services" className="py-10 sm:py-16 md:py-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-500 rounded-full px-3 py-1 text-xs font-semibold mb-3">
              <Zap className="h-3 w-3" />
              Layanan Kami
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Apa yang Bisa Kamu Lakukan?
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-500 max-w-lg mx-auto">
              Semua kebutuhan kuliner dan pengiriman dalam genggaman
            </p>
          </FadeIn>

          {/* Mobile: 2×2 grid / Desktop: 4 cols */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {[
              {
                icon: Utensils,
                title: 'Pesan Makanan',
                desc: 'Pilih dari ribuan menu restoran favorit',
                emoji: '🍜',
                color: 'from-orange-400 to-red-400',
                onClick: openOrder,
              },
              {
                icon: Truck,
                title: 'Kurir & Kirim',
                desc: 'Antar barang & dokumen dengan cepat',
                emoji: '📦',
                color: 'from-emerald-400 to-teal-400',
                onClick: openOrder,
              },
              {
                icon: TrendingUp,
                title: 'Gabung Merchant',
                desc: 'Jualan online tanpa ribet di platform kami',
                emoji: '🏪',
                color: 'from-violet-400 to-purple-400',
                onClick: openMerchant,
              },
              {
                icon: Users,
                title: 'Jadi Driver',
                desc: 'Raup penghasilan jadi driver andalan',
                emoji: '🏍️',
                color: 'from-sky-400 to-blue-400',
                onClick: openDriver,
              },
            ].map((s, i) => (
              <FadeIn key={s.title} delay={i * 0.08}>
                <button
                  onClick={s.onClick}
                  className="group relative w-full bg-white rounded-2xl sm:rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 active:scale-[0.98] transition-all duration-300 overflow-hidden text-left"
                >
                  {/* Color bar top */}
                  <div className={`h-1 w-full bg-gradient-to-r ${s.color}`} />

                  <div className="p-4 sm:p-5">
                    {/* Icon/Emoji */}
                    <div className={`w-11 h-11 sm:w-13 sm:h-13 rounded-xl sm:rounded-2xl bg-gradient-to-br ${s.color} flex items-center justify-center mb-3 shadow-sm`}>
                      <span className="text-xl sm:text-2xl">{s.emoji}</span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">{s.title}</h3>
                    <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">{s.desc}</p>
                    <div className="flex items-center gap-1 mt-3 text-sky-500 font-semibold text-xs sm:text-sm group-hover:gap-2 transition-all">
                      Mulai
                      <ChevronRight className="h-3.5 w-3.5" />
                    </div>
                  </div>
                </button>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          HOW IT WORKS — Step cards (vertical mobile / horizontal desktop)
          ────────────────────────────────────────────────────── */}
      <section id="how-it-works" className="py-10 sm:py-16 md:py-24 bg-slate-50/80">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-500 rounded-full px-3 py-1 text-xs font-semibold mb-3">
              <Clock className="h-3 w-3" />
              Cara Kerja
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Semudah <span className="text-sky-400">1-2-3</span>
            </h2>
            <p className="mt-2 text-sm sm:text-base text-slate-500 max-w-xl mx-auto">
              Pesan makanan hanya dalam tiga langkah
            </p>
          </FadeIn>

          {/* Mobile: vertical stepper / Desktop: horizontal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            {[
              { num: '01', icon: Search, title: 'Pilih Menu', desc: 'Cari dan pilih makanan favorit dari restoran terdekat di kota kamu' },
              { num: '02', icon: ChefHat, title: 'Diproses Merchant', desc: 'Merchant memasak pesananmu dengan cepat dan penuh perhatian' },
              { num: '03', icon: Truck, title: 'Diantar Driver', desc: 'Driver terverifikasi mengantar pesanan langsung ke lokasimu' },
            ].map((step, i) => (
              <FadeIn key={step.num} delay={i * 0.12}>
                <div className="relative bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 shadow-sm border border-slate-100 hover:shadow-lg transition-all h-full">
                  {/* Step number */}
                  <div className="absolute top-4 right-4 sm:top-5 sm:right-5 text-4xl sm:text-5xl font-black text-slate-100 leading-none select-none">
                    {step.num}
                  </div>
                  <div className="relative z-10">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-sky-100 flex items-center justify-center mb-4">
                      <step.icon className="h-6 w-6 sm:h-7 sm:w-7 text-sky-500" />
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 mb-1.5">{step.title}</h3>
                    <p className="text-xs sm:text-sm text-slate-500 leading-relaxed">{step.desc}</p>
                  </div>
                  {/* Mobile connector line */}
                  {i < 2 && (
                    <div className="sm:hidden flex justify-center py-1 -mx-1">
                      <div className="w-0.5 h-5 bg-sky-200 rounded-full" />
                    </div>
                  )}
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          FEATURES — Why choose us (compact mobile cards)
          ────────────────────────────────────────────────────── */}
      <section id="features" className="py-10 sm:py-16 md:py-24 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-500 rounded-full px-3 py-1 text-xs font-semibold mb-3">
              <Star className="h-3 w-3" />
              Keunggulan
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Kenapa Pilih <span className="text-sky-400">{appName}</span>?
            </h2>
          </FadeIn>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 md:gap-5">
            {[
              { icon: Zap, title: 'Antar Super Cepat', desc: 'Estimasi tiba 15-30 menit. Pesan, dan makananmu segera di depan mata.' },
              { icon: Wallet, title: 'Harga Transparan', desc: 'Biaya pengiriman jelas tanpa biaya tersembunyi. Bayar apa yang kamu lihat.' },
              { icon: ShieldCheck, title: 'Driver Terverifikasi', desc: 'Semua driver melalui proses verifikasi ketat untuk keamanan pesananmu.' },
              { icon: CreditCard, title: 'Bayar Fleksibel', desc: 'Pilih bayar pakai Wallet, tunai, atau metode pembayaran lainnya.' },
            ].map((f, i) => (
              <FadeIn key={f.title} delay={i * 0.08}>
                <div className="group bg-white rounded-2xl sm:rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm hover:shadow-lg hover:border-sky-200 transition-all duration-300 h-full">
                  <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-xl bg-sky-100 group-hover:bg-sky-400 flex items-center justify-center mb-3 transition-colors duration-300">
                    <f.icon className="h-5 w-5 sm:h-6 sm:w-6 text-sky-500 group-hover:text-white transition-colors duration-300" />
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mb-1">{f.title}</h3>
                  <p className="text-[11px] sm:text-xs text-slate-500 leading-relaxed">{f.desc}</p>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          CITIES — Horizontal scroll mobile / Grid desktop
          ────────────────────────────────────────────────────── */}
      <section id="cities" className="py-10 sm:py-16 md:py-24 bg-slate-50/80">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <FadeIn className="text-center mb-8 sm:mb-12">
            <div className="inline-flex items-center gap-1.5 bg-sky-100 text-sky-500 rounded-full px-3 py-1 text-xs font-semibold mb-3">
              <MapPin className="h-3 w-3" />
              Wilayah Layanan
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">
              Tersedia di <span className="text-sky-400">Kota Kamu</span>
            </h2>
          </FadeIn>

          {/* Mobile: horizontal scroll / Desktop: grid */}
          <div className="flex sm:grid sm:grid-cols-3 gap-3 sm:gap-5 overflow-x-auto pb-3 sm:pb-0 -mx-4 px-4 sm:mx-0 sm:px-0 snap-x snap-mandatory scrollbar-hide">
            {[
              { name: 'Balikpapan', subtitle: 'Gateway Borneo', emoji: '🗼', color: 'from-emerald-500 to-teal-500' },
              { name: 'Tenggarong', subtitle: 'Kota Raja Kutai', emoji: '🏛️', color: 'from-amber-500 to-orange-500' },
              { name: 'Bandung', subtitle: 'Paris van Java', emoji: '🌸', color: 'from-purple-500 to-violet-500' },
            ].map((city, i) => (
              <FadeIn key={city.name} delay={i * 0.1}>
                <div className="group min-w-[260px] sm:min-w-0 snap-start bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-xl hover:-translate-y-1 transition-all duration-300 cursor-pointer flex-shrink-0 sm:flex-shrink">
                  {/* Gradient header */}
                  <div className={`relative h-24 sm:h-28 bg-gradient-to-br ${city.color} flex items-center justify-center overflow-hidden`}>
                    <div className="absolute inset-0 bg-white/5" />
                    <span className="text-5xl sm:text-6xl drop-shadow-lg">{city.emoji}</span>
                    <div className="absolute bottom-2 left-4 flex items-center gap-1.5 bg-black/20 backdrop-blur-sm rounded-full px-2.5 py-1">
                      <MapPin className="h-3 w-3 text-white" />
                      <span className="text-[11px] text-white font-semibold">{city.subtitle}</span>
                    </div>
                  </div>
                  <div className="p-4">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900">{city.name}</h3>
                    <div className="flex items-center gap-1 mt-1 text-sky-500 text-xs font-medium">
                      Pesan sekarang
                      <ChevronRight className="h-3 w-3" />
                    </div>
                  </div>
                </div>
              </FadeIn>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────────────────────────────────
          CTA BANNER — Final call to action
          ────────────────────────────────────────────────────── */}
      <section className="relative py-12 sm:py-16 md:py-24 bg-gradient-to-br from-sky-400 via-sky-500 to-sky-600 overflow-hidden">
        <div className="absolute inset-0 pointer-events-none">
          <div className="absolute -top-16 -right-16 w-72 h-72 rounded-full bg-sky-300/20 blur-3xl" />
          <div className="absolute -bottom-16 -left-16 w-60 h-60 rounded-full bg-sky-600/30 blur-3xl" />
        </div>

        <FadeIn className="relative z-10 mx-auto max-w-2xl px-4 text-center">
          <div className="inline-flex items-center gap-2 bg-white/15 backdrop-blur-sm rounded-full px-4 py-1.5 mb-5 sm:mb-6">
            <TrendingUp className="h-4 w-4 text-sky-100" />
            <span className="text-sm font-semibold text-white">Mulai Sekarang</span>
          </div>

          <h2 className="text-2xl sm:text-3xl md:text-5xl font-extrabold text-white leading-tight tracking-tight">
            Yuk <span className="bg-gradient-to-r from-yellow-300 to-amber-300 bg-clip-text text-transparent">Order</span> di {appName}!
          </h2>
          <p className="mt-3 sm:mt-4 text-sky-100 text-sm sm:text-base max-w-md mx-auto leading-relaxed">
            Daftar gratis dan nikmati kemudahan pesan antar makanan serta layanan kurir terpercaya
          </p>

          <div className="mt-6 sm:mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Button
              size="lg"
              className="w-full sm:w-auto bg-white text-sky-500 hover:bg-sky-100 font-bold text-base sm:text-lg px-8 py-[16px] rounded-2xl shadow-xl shadow-black/10"
              onClick={openRegister}
            >
              Daftar Sekarang
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="w-full sm:w-auto border-2 border-white/30 text-white hover:bg-white/10 font-semibold text-sm px-6 py-[14px] rounded-2xl backdrop-blur-sm"
              onClick={openLogin}
            >
              Sudah Punya Akun? Login
            </Button>
          </div>
        </FadeIn>
      </section>

      {/* ──────────────────────────────────────────────────────
          FOOTER
          ────────────────────────────────────────────────────── */}
      <footer id="footer" className="bg-slate-900 text-slate-400">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-10 sm:py-14 md:py-20">
          {/* Mobile: stacked / Desktop: 4 cols */}
          <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-8 sm:gap-10">
            {/* Brand */}
            <div className="col-span-2 sm:col-span-2 lg:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-9 h-9 bg-sky-400 rounded-xl flex items-center justify-center overflow-hidden">
                  {logo ? (
                    <img src={logo} alt={appName} className="w-full h-full object-contain p-0.5" />
                  ) : (
                    <span className="text-white font-extrabold text-sm leading-none">{appName.charAt(0) || 'S'}</span>
                  )}
                </div>
                <span className="font-extrabold text-lg text-white select-none">{appName}</span>
              </div>
              <p className="text-xs sm:text-sm leading-relaxed max-w-xs">
                Platform pesan antar makanan dan layanan kurir terpercaya di Kalimantan &amp; Jawa Barat.
              </p>
              {/* Social icons */}
              <div className="flex items-center gap-3 mt-4">
                {[Instagram, Mail].map((Icon, i) => (
                  <button key={i} className="w-9 h-9 rounded-xl bg-white/5 hover:bg-white/10 flex items-center justify-center transition">
                    <Icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>

            {/* Tentang */}
            <div>
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Tentang</h4>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li><button className="hover:text-white transition-colors">Tentang Kami</button></li>
                <li><button className="hover:text-white transition-colors">Karir</button></li>
                <li><button className="hover:text-white transition-colors">Blog</button></li>
                <li><button className="hover:text-white transition-colors">Kebijakan Privasi</button></li>
              </ul>
            </div>

            {/* Layanan */}
            <div>
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Layanan</h4>
              <ul className="space-y-2 text-xs sm:text-sm">
                <li><button className="hover:text-white transition-colors">Pesan Antar Makanan</button></li>
                <li><button className="hover:text-white transition-colors">Kirim Paket</button></li>
                <li><button className="hover:text-white transition-colors">Daftar Merchant</button></li>
                <li><button className="hover:text-white transition-colors">Jadi Driver</button></li>
              </ul>
            </div>

            {/* Kontak */}
            <div className="col-span-2 sm:col-span-1">
              <h4 className="text-white font-bold text-xs sm:text-sm mb-3 sm:mb-4 uppercase tracking-wider">Kontak</h4>
              <ul className="space-y-2.5 text-xs sm:text-sm">
                <li className="flex items-center gap-2"><Mail className="h-3.5 w-3.5 shrink-0" /><span>hello@spotapp.id</span></li>
                <li className="flex items-center gap-2"><Phone className="h-3.5 w-3.5 shrink-0" /><span>+62 812 3456 7890</span></li>
                <li className="flex items-center gap-2"><Instagram className="h-3.5 w-3.5 shrink-0" /><span>@spotapp.id</span></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="border-t border-slate-800">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 sm:py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] sm:text-xs">
            <span>&copy; 2024 {companyName}. All rights reserved.</span>
            <span className="text-slate-500">Made with ❤️ in Indonesia</span>
          </div>
        </div>
      </footer>

      {/* Auth Dialog */}
      <AuthDialog open={authOpen} onOpenChange={setAuthOpen} defaultTab={authTab} defaultRole={authRole} />
    </div>
  );
}

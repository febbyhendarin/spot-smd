'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import { ORDER_STATUSES } from '@/lib/constants';
import type { MerchantProfile, Order } from '@/lib/types';
import {
  DollarSign,
  ShoppingBag,
  Star,
  Utensils,
  Plus,
  ClipboardList,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { toast } from 'sonner';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

interface MeResponse {
  user: { id: string; name: string; role: string };
  profile: MerchantProfile;
  wallet: { balance: number };
}

export function MerchantDashboard() {
  const { navigate } = useAppStore();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [meData, ordersData] = await Promise.all([
        api.get<MeResponse>('/auth/me'),
        api.get<{ orders: Order[] }>('/orders?limit=50'),
      ]);
      setMe(meData);
      setOrders(ordersData.orders || []);
    } catch (err) {
      toast.error('Gagal memuat data dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayOrders = orders.filter((o) => new Date(o.createdAt) >= today);
  const totalRevenue = orders
    .filter((o) => o.status === 'DELIVERED')
    .reduce((sum, o) => sum + o.total, 0);

  // Last 7 days revenue
  const last7Days: { date: string; revenue: number; orders: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dEnd = new Date(d);
    dEnd.setHours(23, 59, 59, 999);
    const dateStr = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
    const dayOrders = orders.filter((o) => {
      const cd = new Date(o.createdAt);
      return cd >= d && cd <= dEnd;
    });
    const dayRevenue = dayOrders
      .filter((o) => o.status === 'DELIVERED' || o.status === 'READY' || o.status === 'PICKED_UP')
      .reduce((s, o) => s + o.subtotal, 0);
    last7Days.push({ date: dateStr, revenue: dayRevenue, orders: dayOrders.length });
  }
  const maxRevenue = Math.max(...last7Days.map((d) => d.revenue), 1);

  const recentOrders = orders.slice(0, 10);

  const getStatusBadge = (status: string) => {
    const s = ORDER_STATUSES.find((o) => o.value === status);
    return s ? s.color : 'bg-gray-100 text-gray-800';
  };

  const getStatusLabel = (status: string) => {
    const s = ORDER_STATUSES.find((o) => o.value === status);
    return s ? s.label : status;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-4 w-24 mb-2" />
                <Skeleton className="h-8 w-32" />
              </CardContent>
            </Card>
          ))}
        </div>
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const merchant = me?.profile;
  const totalMenu = orders.length > 0 ? 0 : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            Selamat datang, {me?.user?.name || 'Merchant'}!
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => navigate('merchant-menu')} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            Tambah Menu
          </Button>
          <Button variant="outline" onClick={() => navigate('merchant-orders')} size="sm">
            <ClipboardList className="h-4 w-4 mr-1" />
            Lihat Pesanan
          </Button>
        </div>
      </div>

      {/* Stats Cards - 2-col on mobile for better use of space */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] lg:text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Penjualan</p>
                <p className="text-base lg:text-2xl font-bold mt-0.5 lg:mt-1">{formatRp(totalRevenue)}</p>
              </div>
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg bg-orange-50 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-orange-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] lg:text-xs font-medium text-muted-foreground uppercase tracking-wide">Pesanan Hari Ini</p>
                <p className="text-base lg:text-2xl font-bold mt-0.5 lg:mt-1">{todayOrders.length}</p>
              </div>
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg bg-emerald-50 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] lg:text-xs font-medium text-muted-foreground uppercase tracking-wide">Rating</p>
                <p className="text-base lg:text-2xl font-bold mt-0.5 lg:mt-1">
                  {merchant?.rating ? merchant.rating.toFixed(1) : '-'}
                  {merchant?.rating ? <span className="text-sm font-normal text-muted-foreground">/5</span> : ''}
                </p>
              </div>
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg bg-amber-50 flex items-center justify-center">
                <Star className="h-5 w-5 text-amber-500" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-purple-500">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[10px] lg:text-xs font-medium text-muted-foreground uppercase tracking-wide">Total Pesanan</p>
                <p className="text-base lg:text-2xl font-bold mt-0.5 lg:mt-1">{orders.length}</p>
              </div>
              <div className="h-8 w-8 lg:h-10 lg:w-10 rounded-lg bg-purple-50 flex items-center justify-center">
                <Utensils className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue Chart (simple bars) */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-orange-600" />
              Pendapatan 7 Hari Terakhir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {last7Days.map((day, i) => (
                <div key={i} className="flex items-center gap-2 lg:gap-3">
                  <span className="text-[10px] lg:text-xs text-muted-foreground w-14 lg:w-20 shrink-0">{day.date}</span>
                  <div className="flex-1 bg-gray-100 rounded-full h-6 lg:h-7 relative overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full transition-all duration-500 flex items-center justify-end pr-2"
                      style={{ width: `${Math.max((day.revenue / maxRevenue) * 100, day.orders > 0 ? 8 : 0)}%` }}
                    >
                      {day.revenue > 0 && (
                        <span className="text-[9px] lg:text-[10px] font-semibold text-white hidden sm:inline">{formatRp(day.revenue)}</span>
                      )}
                    </div>
                  </div>
                  <span className="text-[10px] lg:text-xs text-muted-foreground w-10 lg:w-12 text-right">{day.orders} ord</span>
                </div>
              ))}
            </div>
            {last7Days.every((d) => d.revenue === 0) && (
              <p className="text-center text-sm text-muted-foreground py-8">Belum ada data pendapatan</p>
            )}
          </CardContent>
        </Card>

        {/* Quick Stats */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold">Ringkasan Hari Ini</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between p-3 rounded-lg bg-emerald-50">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-emerald-100 flex items-center justify-center">
                  <ShoppingBag className="h-4 w-4 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Selesai</p>
                  <p className="font-bold">{todayOrders.filter((o) => o.status === 'DELIVERED').length}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-yellow-50">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-yellow-100 flex items-center justify-center">
                  <Clock className="h-4 w-4 text-yellow-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Menunggu</p>
                  <p className="font-bold">{todayOrders.filter((o) => o.status === 'PENDING').length}</p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-orange-50">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-orange-100 flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-orange-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Diproses</p>
                  <p className="font-bold">
                    {todayOrders.filter((o) => ['ACCEPTED_MERCHANT', 'PREPARING', 'READY'].includes(o.status)).length}
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-red-50">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-full bg-red-100 flex items-center justify-center">
                  <ShoppingBag className="h-4 w-4 text-red-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Dibatalkan</p>
                  <p className="font-bold">{todayOrders.filter((o) => o.status === 'CANCELLED').length}</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-orange-600" />
              Pesanan Terbaru
            </CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('merchant-orders')}>
              Lihat Semua
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">Belum ada pesanan</p>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {recentOrders.map((order) => (
                <div
                  key={order.id}
                  className="flex items-center justify-between p-3 rounded-lg border hover:bg-gray-50 transition-colors cursor-pointer"
                  onClick={() => {
                    useAppStore.getState().setSelectedOrderId(order.id);
                    navigate('merchant-orders');
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="h-9 w-9 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                      <ShoppingBag className="h-4 w-4 text-orange-600" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium truncate">
                        #{order.orderNumber.slice(-8)}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {(order as Order & { customer?: { user?: { name?: string } } })?.customer?.user?.name || 'Customer'} · {formatRp(order.total)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground hidden sm:inline">
                      {formatTime(order.createdAt)}
                    </span>
                    <Badge variant="secondary" className={`text-[10px] ${getStatusBadge(order.status)}`}>
                      {getStatusLabel(order.status)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

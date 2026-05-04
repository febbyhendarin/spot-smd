'use client';

import { useEffect, useState, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Progress } from '@/components/ui/progress';
import { api } from '@/lib/api';
import type { MenuItem, MerchantProfile, Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import { toast } from 'sonner';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Utensils,
  Award,
  BarChart3,
} from 'lucide-react';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const formatDateShort = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

interface MeResponse {
  user: { id: string; name: string; role: string };
  profile: MerchantProfile;
  wallet: { balance: number };
}

type ExtendedOrder = Order & {
  customer?: { id: string; userId: string; user?: { id: string; name: string } };
  items?: {
    id: string;
    quantity: number;
    price: number;
    menuItem?: MenuItem;
  }[];
}

export function MerchantAnalytics() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [orders, setOrders] = useState<ExtendedOrder[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [meData, ordersData] = await Promise.all([
        api.get<MeResponse>('/auth/me'),
        api.get<{ orders: ExtendedOrder[] }>('/orders?limit=200'),
      ]);
      setMe(meData);

      // Fetch menu items
      let items: MenuItem[] = [];
      try {
        const menuData = await api.get<{ categories: { items: MenuItem[] }[]; ungroupedItems: MenuItem[] }>(
          `/menu/${meData.profile.id}`
        );
        items = [
          ...menuData.categories.flatMap((c) => c.items),
          ...menuData.ungroupedItems,
        ];
      } catch {
        // menu fetch may fail
      }

      setOrders(ordersData.orders || []);
      setMenuItems(items);
    } catch {
      toast.error('Gagal memuat data analitik');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Computed analytics
  const completedOrders = orders.filter((o) => o.status === 'DELIVERED' && o.paymentStatus === 'PAID');
  const totalRevenue = completedOrders.reduce((sum, o) => sum + o.total, 0);
  const totalOrders = orders.length;
  const avgOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

  // Status distribution
  const statusCounts: Record<string, number> = {};
  for (const o of orders) {
    statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
  }
  const maxStatusCount = Math.max(...Object.values(statusCounts), 1);

  // Top selling items (from menu items sorted by totalSold)
  const topItems = [...menuItems]
    .sort((a, b) => b.totalSold - a.totalSold)
    .slice(0, 10);

  // Revenue by day (last 7 days)
  const dailyRevenue: { date: string; revenue: number; orders: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    d.setHours(0, 0, 0, 0);
    const dEnd = new Date(d);
    dEnd.setHours(23, 59, 59, 999);
    const dateStr = d.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
    const dayOrders = orders.filter((o) => {
      const cd = new Date(o.createdAt);
      return cd >= d && cd <= dEnd && o.status === 'DELIVERED';
    });
    const dayRevenue = dayOrders.reduce((s, o) => s + o.total, 0);
    dailyRevenue.push({ date: dateStr, revenue: dayRevenue, orders: dayOrders.length });
  }
  const maxDailyRevenue = Math.max(...dailyRevenue.map((d) => d.revenue), 1);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Analitik</h1>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Analitik</h1>

      {/* Summary Cards - 2-col on mobile */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-l-4 border-l-orange-500">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-lg bg-orange-50 flex items-center justify-center">
                <DollarSign className="h-5 w-5 text-orange-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Total Pendapatan</p>
                <p className="text-xl font-bold mt-0.5">{formatRp(totalRevenue)}</p>
                <p className="text-xs text-muted-foreground">{completedOrders.length} pesanan selesai</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-emerald-500">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-lg bg-emerald-50 flex items-center justify-center">
                <TrendingUp className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Rata-rata Pesanan</p>
                <p className="text-xl font-bold mt-0.5">{formatRp(avgOrderValue)}</p>
                <p className="text-xs text-muted-foreground">{totalOrders} total pesanan</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-l-4 border-l-amber-500">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 sm:h-11 sm:w-11 rounded-lg bg-amber-50 flex items-center justify-center">
                <ShoppingBag className="h-5 w-5 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground uppercase">Rating Toko</p>
                <p className="text-xl font-bold mt-0.5">
                  {me?.profile?.rating ? me.profile.rating.toFixed(1) : '-'}
                  <span className="text-sm font-normal text-muted-foreground">/5</span>
                </p>
                <p className="text-xs text-muted-foreground">{me?.profile?.totalOrders || 0} total order</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue by Day */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-orange-600" />
              Pendapatan 7 Hari Terakhir
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {dailyRevenue.map((day, i) => (
                <div key={i} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">{day.date}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground">{day.orders} order</span>
                      {day.revenue > 0 && <span className="font-medium text-orange-600">{formatRp(day.revenue)}</span>}
                    </div>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-5">
                    <div
                      className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full transition-all duration-500"
                      style={{ width: `${Math.max((day.revenue / maxDailyRevenue) * 100, 0)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
            {dailyRevenue.every((d) => d.revenue === 0) && (
              <p className="text-center text-sm text-muted-foreground py-8">Belum ada data pendapatan</p>
            )}
          </CardContent>
        </Card>

        {/* Order Status Distribution */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-orange-600" />
              Distribusi Status Pesanan
            </CardTitle>
          </CardHeader>
          <CardContent>
            {Object.keys(statusCounts).length === 0 ? (
              <p className="text-center text-sm text-muted-foreground py-8">Belum ada pesanan</p>
            ) : (
              <div className="space-y-3">
                {ORDER_STATUSES.filter((s) => statusCounts[s.value]).map((s) => {
                  const count = statusCounts[s.value] || 0;
                  const pct = totalOrders > 0 ? (count / totalOrders) * 100 : 0;
                  return (
                    <div key={s.value} className="space-y-1.5">
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center gap-2">
                          <Badge variant="secondary" className={`text-[10px] ${s.color}`}>
                            {s.label}
                          </Badge>
                        </div>
                        <span className="text-muted-foreground">
                          {count} ({pct.toFixed(0)}%)
                        </span>
                      </div>
                      <Progress value={pct} className="h-2" />
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Selling Items */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <Award className="h-4 w-4 text-amber-500" />
            Menu Terlaris
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topItems.length === 0 || topItems.every((i) => i.totalSold === 0) ? (
            <p className="text-center text-sm text-muted-foreground py-8">Belum ada data penjualan menu</p>
          ) : (
            <>
              {/* Mobile card view */}
              <div className="sm:hidden space-y-3">
                {topItems.filter((i) => i.totalSold > 0).map((item, idx) => (
                  <div key={item.id} className="flex items-center gap-3 p-3 rounded-lg border">
                    <div className={`h-7 w-7 rounded-full flex items-center justify-center text-xs font-bold text-white shrink-0 ${idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-gray-400' : idx === 2 ? 'bg-amber-700' : 'bg-orange-300'}`}>
                      {idx + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{item.name}</p>
                      <p className="text-xs text-muted-foreground">{formatRp(item.price)} × {item.totalSold}</p>
                    </div>
                    <p className="font-semibold text-sm text-orange-600 shrink-0">{formatRp(item.price * item.totalSold)}</p>
                  </div>
                ))}
              </div>
              {/* Desktop table view */}
              <div className="hidden sm:block overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">#</TableHead>
                      <TableHead>Nama Menu</TableHead>
                      <TableHead className="text-right">Harga</TableHead>
                      <TableHead className="text-right">Terjual</TableHead>
                      <TableHead className="text-right">Pendapatan</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {topItems.filter((i) => i.totalSold > 0).map((item, idx) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold text-white ${idx === 0 ? 'bg-amber-500' : idx === 1 ? 'bg-gray-400' : idx === 2 ? 'bg-amber-700' : 'bg-orange-300'}`}>
                            {idx + 1}
                          </div>
                        </TableCell>
                        <TableCell className="font-medium">{item.name}</TableCell>
                        <TableCell className="text-right">{formatRp(item.price)}</TableCell>
                        <TableCell className="text-right">
                          <Badge variant="outline" className="font-mono">
                            {item.totalSold}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-medium text-orange-600">
                          {formatRp(item.price * item.totalSold)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

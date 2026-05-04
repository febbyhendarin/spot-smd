'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUSES } from '@/lib/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, ShoppingCart, DollarSign, Store, TrendingUp, Star, Bike } from 'lucide-react';

interface AnalyticsData {
  overview: {
    totalUsers: number;
    totalCustomers: number;
    totalMerchants: number;
    totalDrivers: number;
    totalOrders: number;
    pendingOrders: number;
    completedOrders: number;
    cancelledOrders: number;
    totalRevenue: number;
    revenueInPeriod: number;
    ordersInPeriod: number;
    newUsersInPeriod: number;
    activeCities: number;
  };
  dailyOrders: { date: string; count: number; revenue: number }[];
  recentOrders: {
    id: string;
    orderNumber: string;
    status: string;
    total: number;
    createdAt: string;
    customer: { user: { name: string } };
    merchant: { name: string };
  }[];
  topMerchants: {
    id: string;
    name: string;
    rating: number;
    totalOrders: number;
    isOpen: boolean;
  }[];
  topDrivers: {
    id: string;
    user: { name: string; phone?: string };
    rating: number;
    totalOrders: number;
    isOnline: boolean;
    vehicleType: string;
  }[];
}

function getStatusBadge(status: string) {
  const found = ORDER_STATUSES.find(s => s.value === status);
  if (found) {
    return <Badge className={`${found.color} border-0 text-xs`}>{found.label}</Badge>;
  }
  return <Badge variant="secondary">{status}</Badge>;
}

export function AdminDashboard() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const result = await api.get<AnalyticsData>('/admin/analytics?period=30');
      setData(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal memuat data');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-16" /></CardContent></Card>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card><CardHeader><Skeleton className="h-5 w-40" /></CardHeader><CardContent><Skeleton className="h-64 w-full" /></CardContent></Card>
          <Card><CardHeader><Skeleton className="h-5 w-40" /></CardHeader><CardContent className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</CardContent></Card>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-6 text-center">
            <p className="text-red-600">{error || 'Data tidak tersedia'}</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const { overview, dailyOrders, recentOrders, topMerchants, topDrivers } = data;
  const maxDailyCount = Math.max(...dailyOrders.map(d => d.count), 1);

  const statsCards = [
    { title: 'Total User', value: overview.totalUsers, sub: `${overview.newUsersInPeriod} baru (30 hari)`, icon: Users, color: 'text-orange-600', bg: 'bg-orange-50' },
    { title: 'Total Pesanan', value: overview.totalOrders, sub: `${overview.ordersInPeriod} pesanan (30 hari)`, icon: ShoppingCart, color: 'text-emerald-600', bg: 'bg-emerald-50' },
    { title: 'Total Pendapatan', value: formatCurrency(overview.totalRevenue), sub: `${formatCurrency(overview.revenueInPeriod)} (30 hari)`, icon: DollarSign, color: 'text-amber-600', bg: 'bg-amber-50' },
    { title: 'Merchant Aktif', value: overview.totalMerchants, sub: `${overview.activeCities} kota`, icon: Store, color: 'text-purple-600', bg: 'bg-purple-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Badge variant="outline" className="text-xs">
          <TrendingUp className="h-3 w-3 mr-1" />
          30 Hari Terakhir
        </Badge>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statsCards.map((stat) => (
          <Card key={stat.title} className="hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.title}</p>
                  <p className="text-2xl font-bold mt-1">{stat.value}</p>
                  <p className="text-xs text-muted-foreground mt-1">{stat.sub}</p>
                </div>
                <div className={`${stat.bg} p-3 rounded-xl`}>
                  <stat.icon className={`h-6 w-6 ${stat.color}`} />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Order Summary Badges */}
      <div className="flex flex-wrap gap-3">
        <Badge variant="outline" className="px-4 py-2">
          <span className="text-yellow-600 font-semibold mr-1">{overview.pendingOrders}</span> Menunggu
        </Badge>
        <Badge variant="outline" className="px-4 py-2">
          <span className="text-emerald-600 font-semibold mr-1">{overview.completedOrders}</span> Selesai
        </Badge>
        <Badge variant="outline" className="px-4 py-2">
          <span className="text-red-600 font-semibold mr-1">{overview.cancelledOrders}</span> Dibatalkan
        </Badge>
        <Badge variant="outline" className="px-4 py-2">
          <span className="text-orange-600 font-semibold mr-1">{overview.totalCustomers}</span> Customer
        </Badge>
        <Badge variant="outline" className="px-4 py-2">
          <span className="text-purple-600 font-semibold mr-1">{overview.totalDrivers}</span> Driver
        </Badge>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Orders Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Pesanan 7 Hari Terakhir</CardTitle>
            <CardDescription>Jumlah pesanan harian</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-52">
              {dailyOrders.map((day) => {
                const height = Math.max((day.count / maxDailyCount) * 100, 4);
                const dayLabel = new Date(day.date).toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric' });
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-xs font-semibold text-muted-foreground">{day.count}</span>
                    <div
                      className="w-full bg-orange-500 rounded-t-md transition-all duration-500 min-h-[4px] hover:bg-orange-600 cursor-default"
                      style={{ height: `${height}%` }}
                      title={`${dayLabel}: ${day.count} pesanan, ${formatCurrency(day.revenue)}`}
                    />
                    <span className="text-[10px] text-muted-foreground text-center leading-tight">{dayLabel}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Top Merchants */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500" />
              Top Merchant
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topMerchants.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada data merchant</p>
            ) : (
              topMerchants.map((merchant, idx) => (
                <div key={merchant.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                  <div className="w-7 h-7 rounded-full bg-orange-100 flex items-center justify-center text-xs font-bold text-orange-600">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{merchant.name}</p>
                    <p className="text-xs text-muted-foreground">{merchant.totalOrders} pesanan</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-medium">{merchant.rating?.toFixed(1) || '-'}</span>
                    </div>
                    <Badge variant={merchant.isOpen ? 'default' : 'secondary'} className="text-[10px] mt-0.5">
                      {merchant.isOpen ? 'Buka' : 'Tutup'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Orders */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-lg">Pesanan Terbaru</CardTitle>
            <CardDescription>10 pesanan terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Pelanggan</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Tanggal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentOrders.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Belum ada pesanan
                      </TableCell>
                    </TableRow>
                  ) : (
                    recentOrders.map((order) => (
                      <TableRow key={order.id}>
                        <TableCell className="font-mono text-xs">{order.orderNumber}</TableCell>
                        <TableCell className="text-sm">{order.customer?.user?.name || '-'}</TableCell>
                        <TableCell className="text-sm">{order.merchant?.name || '-'}</TableCell>
                        <TableCell className="text-sm font-medium">{formatCurrency(order.total)}</TableCell>
                        <TableCell>{getStatusBadge(order.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>

        {/* Top Drivers */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Bike className="h-5 w-5 text-orange-500" />
              Top Driver
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {topDrivers.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">Belum ada data driver</p>
            ) : (
              topDrivers.map((driver, idx) => (
                <div key={driver.id} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50">
                  <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-600">
                    {idx + 1}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{driver.user?.name || '-'}</p>
                    <p className="text-xs text-muted-foreground">{driver.totalOrders} pengiriman · {driver.vehicleType}</p>
                  </div>
                  <div className="text-right">
                    <div className="flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                      <span className="text-xs font-medium">{driver.rating?.toFixed(1) || '-'}</span>
                    </div>
                    <Badge variant={driver.isOnline ? 'default' : 'secondary'} className="text-[10px] mt-0.5">
                      {driver.isOnline ? 'Online' : 'Offline'}
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

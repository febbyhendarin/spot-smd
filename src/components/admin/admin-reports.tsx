'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDateShort } from '@/lib/utils';
import { ORDER_STATUSES } from '@/lib/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { DollarSign, ShoppingBag, Users, TrendingUp, Star, Bike, Calendar } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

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
  topMerchants: { id: string; name: string; rating: number; totalOrders: number; isOpen: boolean }[];
  topDrivers: { id: string; user: { name: string }; rating: number; totalOrders: number; isOnline: boolean; vehicleType: string }[];
}

type Period = '1' | '7' | '30';

export function AdminReports() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<Period>('30');

  const fetchAnalytics = useCallback(async () => {
    try {
      setLoading(true);
      const result = await api.get<AnalyticsData>(`/admin/analytics?period=${period}`);
      setData(result);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data laporan');
    } finally {
      setLoading(false);
    }
  }, [period]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Laporan & Analitik</h1>
        <div className="flex gap-2">
          {[1, 7, 30].map(p => <Skeleton key={p} className="h-9 w-24" />)}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-20" /></CardContent></Card>
          ))}
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">Laporan & Analitik</h1>
        <Card className="border-red-200 bg-red-50"><CardContent className="p-6 text-center"><p className="text-red-600">Data tidak tersedia</p></CardContent></Card>
      </div>
    );
  }

  const { overview, dailyOrders, topMerchants, topDrivers } = data;
  const maxDailyRevenue = Math.max(...dailyOrders.map(d => d.revenue), 1);
  const maxDailyCount = Math.max(...dailyOrders.map(d => d.count), 1);

  const periodLabel: Record<Period, string> = { '1': 'Hari Ini', '7': '7 Hari', '30': '30 Hari' };

  // Status distribution for bar representation
  const statusDistribution = [
    { label: 'Menunggu', count: overview.pendingOrders, color: 'bg-yellow-500' },
    { label: 'Selesai', count: overview.completedOrders, color: 'bg-emerald-500' },
    { label: 'Dibatalkan', count: overview.cancelledOrders, color: 'bg-red-500' },
  ];
  const maxStatusCount = Math.max(...statusDistribution.map(s => s.count), 1);

  // User distribution
  const userDistribution = [
    { label: 'Customer', count: overview.totalCustomers, color: 'bg-blue-500' },
    { label: 'Merchant', count: overview.totalMerchants, color: 'bg-purple-500' },
    { label: 'Driver', count: overview.totalDrivers, color: 'bg-emerald-500' },
  ];
  const maxUserCount = Math.max(...userDistribution.map(u => u.count), 1);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Laporan & Analitik</h1>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {([['1', 'Hari Ini'], ['7', '7 Hari'], ['30', '30 Hari']] as const).map(([val, label]) => (
            <Button
              key={val}
              variant={period === val ? 'default' : 'ghost'}
              size="sm"
              className="text-xs h-8"
              onClick={() => setPeriod(val as Period)}
            >
              <Calendar className="h-3 w-3 mr-1" />
              {label}
            </Button>
          ))}
        </div>
      </div>

      {/* Revenue Report */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Pendapatan</p>
                <p className="text-2xl font-bold mt-1">{formatCurrency(overview.totalRevenue)}</p>
              </div>
              <div className="bg-amber-50 p-3 rounded-xl"><DollarSign className="h-6 w-6 text-amber-600" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Pendapatan ({periodLabel[period]})</p>
                <p className="text-2xl font-bold mt-1 text-emerald-600">{formatCurrency(overview.revenueInPeriod)}</p>
              </div>
              <div className="bg-emerald-50 p-3 rounded-xl"><TrendingUp className="h-6 w-6 text-emerald-600" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Total Pesanan ({periodLabel[period]})</p>
                <p className="text-2xl font-bold mt-1">{overview.ordersInPeriod}</p>
              </div>
              <div className="bg-blue-50 p-3 rounded-xl"><ShoppingBag className="h-6 w-6 text-blue-600" /></div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">User Baru ({periodLabel[period]})</p>
                <p className="text-2xl font-bold mt-1">{overview.newUsersInPeriod}</p>
              </div>
              <div className="bg-purple-50 p-3 rounded-xl"><Users className="h-6 w-6 text-purple-600" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Revenue Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pendapatan Harian</CardTitle>
            <CardDescription>Pendapatan {dailyOrders.length} hari terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-52">
              {dailyOrders.map(day => {
                const height = Math.max((day.revenue / maxDailyRevenue) * 100, 4);
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {day.revenue > 0 ? `${(day.revenue / 1000).toFixed(0)}k` : '0'}
                    </span>
                    <div
                      className="w-full bg-blue-500 rounded-t-md transition-all duration-500 min-h-[4px] hover:bg-blue-600 cursor-default"
                      style={{ height: `${height}%` }}
                      title={`${formatDateShort(day.date)}: ${formatCurrency(day.revenue)}`}
                    />
                    <span className="text-[10px] text-muted-foreground">{formatDateShort(day.date)}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Orders Chart */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Pesanan Harian</CardTitle>
            <CardDescription>Jumlah pesanan {dailyOrders.length} hari terakhir</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex items-end gap-2 h-52">
              {dailyOrders.map(day => {
                const height = Math.max((day.count / maxDailyCount) * 100, 4);
                return (
                  <div key={day.date} className="flex-1 flex flex-col items-center gap-1">
                    <span className="text-[10px] font-medium text-muted-foreground">{day.count}</span>
                    <div
                      className="w-full bg-emerald-500 rounded-t-md transition-all duration-500 min-h-[4px] hover:bg-emerald-600 cursor-default"
                      style={{ height: `${height}%` }}
                      title={`${formatDateShort(day.date)}: ${day.count} pesanan`}
                    />
                    <span className="text-[10px] text-muted-foreground">{formatDateShort(day.date)}</span>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Order Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Distribusi Status Pesanan</CardTitle>
            <CardDescription>Total: {overview.totalOrders} pesanan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {statusDistribution.map(s => (
              <div key={s.label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span>{s.label}</span>
                  <span className="font-semibold">{s.count}</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${s.color} rounded-full transition-all duration-500`}
                    style={{ width: `${(s.count / maxStatusCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* User Distribution */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Distribusi User</CardTitle>
            <CardDescription>Total: {overview.totalUsers} user</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {userDistribution.map(u => (
              <div key={u.label} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span>{u.label}</span>
                  <span className="font-semibold">{u.count}</span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${u.color} rounded-full transition-all duration-500`}
                    style={{ width: `${(u.count / maxUserCount) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Merchants */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500" /> Top Merchant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead className="text-center">Pesanan</TableHead>
                    <TableHead className="text-center">Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topMerchants.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-4 text-muted-foreground">Belum ada data</TableCell></TableRow>
                  ) : (
                    topMerchants.map((m, i) => (
                      <TableRow key={m.id}>
                        <TableCell>
                          <div className="w-6 h-6 rounded-full bg-blue-100 flex items-center justify-center text-xs font-bold text-blue-600">
                            {i + 1}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium">{m.name}</TableCell>
                        <TableCell className="text-center text-sm font-medium">{m.totalOrders}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                            <span className="text-sm">{m.rating?.toFixed(1) || '-'}</span>
                          </div>
                        </TableCell>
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
              <Bike className="h-5 w-5 text-blue-500" /> Top Driver
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-8">#</TableHead>
                    <TableHead>Nama</TableHead>
                    <TableHead className="text-center">Pengiriman</TableHead>
                    <TableHead className="text-center">Rating</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topDrivers.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="text-center py-4 text-muted-foreground">Belum ada data</TableCell></TableRow>
                  ) : (
                    topDrivers.map((d, i) => (
                      <TableRow key={d.id}>
                        <TableCell>
                          <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-600">
                            {i + 1}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium">{d.user?.name || '-'}</TableCell>
                        <TableCell className="text-center text-sm font-medium">{d.totalOrders}</TableCell>
                        <TableCell className="text-center">
                          <div className="flex items-center justify-center gap-1">
                            <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                            <span className="text-sm">{d.rating?.toFixed(1) || '-'}</span>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDateShort } from '@/lib/utils';
import { ORDER_STATUSES } from '@/lib/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import {
  DollarSign, ShoppingBag, Users, TrendingUp, Star, Bike, Calendar,
  Wallet, Store, TrendingDown, BarChart3, Layers, Trophy, CreditCard, History,
} from 'lucide-react';
import { toast } from 'sonner';

// ===== OVERVIEW ANALYTICS TYPES =====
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

// ===== WALLET REPORT TYPES =====
interface WalletReportData {
  overview: {
    totalMerchantBalance: number;
    totalDriverBalance: number;
    totalAllBalance: number;
    totalWallets: number;
    merchantWallets: number;
    driverWallets: number;
  };
  periodStats: {
    totalIncome: number;
    totalExpense: number;
    netFlow: number;
    totalTransactions: number;
    adminActions: number;
  };
  dailyFlow: { date: string; income: number; expense: number; net: number }[];
  typeBreakdown: { type: string; count: number; totalAmount: number }[];
  topWallets: {
    walletId: string;
    userId: string;
    name: string;
    role: string;
    balance: number;
    merchantName: string | null;
    vehicleType: string | null;
    vehiclePlate: string | null;
  }[];
}

const REPORT_TYPE_LABELS: Record<string, string> = {
  DELIVERY_FEE: 'Ongkir',
  DRIVER_FEE: 'Fee Platform (Driver)',
  ORDER_PAYMENT: 'Pembayaran Pesanan',
  MERCHANT_FEE: 'Fee Platform (Merchant)',
  ADMIN_TOPUP: 'Top Up Admin',
  ADMIN_DEDUCT: 'Potongan Admin',
  TOPUP: 'Top Up',
  PAYMENT: 'Pembayaran',
  REFUND: 'Refund',
  WITHDRAWAL: 'Tarik Dana',
  COMMISSION: 'Komisi',
};

const TYPE_COLORS = [
  'bg-emerald-500', 'bg-purple-500', 'bg-amber-500', 'bg-rose-500',
  'bg-sky-500', 'bg-indigo-500', 'bg-teal-500', 'bg-orange-500',
  'bg-pink-500', 'bg-lime-500', 'bg-cyan-500',
];

type Period = '1' | '7' | '30';

export function AdminReports() {
  const [activeTab, setActiveTab] = useState('overview');
  const [period, setPeriod] = useState<Period>('30');
  const [walletPeriod, setWalletPeriod] = useState(7);

  // Overview state
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  // Wallet state
  const [walletData, setWalletData] = useState<WalletReportData | null>(null);
  const [walletLoading, setWalletLoading] = useState(true);

  // ===== FETCH OVERVIEW =====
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

  // ===== FETCH WALLET =====
  const fetchWallet = useCallback(async () => {
    try {
      setWalletLoading(true);
      const result = await api.get<WalletReportData>(`/admin/wallets/report?period=${walletPeriod}`);
      setWalletData(result);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat laporan wallet');
    } finally {
      setWalletLoading(false);
    }
  }, [walletPeriod]);

  useEffect(() => {
    if (activeTab === 'wallet') {
      fetchWallet();
    }
  }, [fetchWallet, activeTab]);

  const periodLabel: Record<Period, string> = { '1': 'Hari Ini', '7': '7 Hari', '30': '30 Hari' };

  // ===== OVERVIEW RENDER =====
  const renderOverview = () => {
    if (loading) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-20" /></CardContent></Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card><CardContent className="p-6"><Skeleton className="h-52 w-full" /></CardContent></Card>
            <Card><CardContent className="p-6"><Skeleton className="h-52 w-full" /></CardContent></Card>
          </div>
        </div>
      );
    }

    if (!data) {
      return (
        <Card className="border-red-200 bg-red-50"><CardContent className="p-6 text-center"><p className="text-red-600">Data tidak tersedia</p></CardContent></Card>
      );
    }

    const { overview, dailyOrders, topMerchants, topDrivers } = data;
    const maxDailyRevenue = Math.max(...dailyOrders.map(d => d.revenue), 1);
    const maxDailyCount = Math.max(...dailyOrders.map(d => d.count), 1);

    const statusDistribution = [
      { label: 'Menunggu', count: overview.pendingOrders, color: 'bg-yellow-500' },
      { label: 'Selesai', count: overview.completedOrders, color: 'bg-emerald-500' },
      { label: 'Dibatalkan', count: overview.cancelledOrders, color: 'bg-red-500' },
    ];
    const maxStatusCount = Math.max(...statusDistribution.map(s => s.count), 1);

    const userDistribution = [
      { label: 'Customer', count: overview.totalCustomers, color: 'bg-orange-500' },
      { label: 'Merchant', count: overview.totalMerchants, color: 'bg-purple-500' },
      { label: 'Driver', count: overview.totalDrivers, color: 'bg-emerald-500' },
    ];
    const maxUserCount = Math.max(...userDistribution.map(u => u.count), 1);

    return (
      <div className="space-y-6">
        {/* Revenue Report Cards */}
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
                <div className="bg-orange-50 p-3 rounded-xl"><ShoppingBag className="h-6 w-6 text-orange-600" /></div>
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
                        className="w-full bg-orange-500 rounded-t-md transition-all duration-500 min-h-[4px] hover:bg-orange-600 cursor-default"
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
                            <div className="w-6 h-6 rounded-full bg-orange-100 flex items-center justify-center text-xs font-bold text-orange-600">{i + 1}</div>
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
                <Bike className="h-5 w-5 text-orange-500" /> Top Driver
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
                            <div className="w-6 h-6 rounded-full bg-emerald-100 flex items-center justify-center text-xs font-bold text-emerald-600">{i + 1}</div>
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
  };

  // ===== WALLET RENDER =====
  const renderWallet = () => {
    if (walletLoading) {
      return (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <Card key={i}><CardContent className="p-4"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-6 w-20" /></CardContent></Card>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card><CardContent className="p-6"><Skeleton className="h-52 w-full" /></CardContent></Card>
            <Card><CardContent className="p-6"><Skeleton className="h-52 w-full" /></CardContent></Card>
          </div>
        </div>
      );
    }

    if (!walletData) {
      return (
        <Card className="border-red-200 bg-red-50"><CardContent className="p-6 text-center"><p className="text-red-600">Data wallet tidak tersedia</p></CardContent></Card>
      );
    }

    return (
      <div className="space-y-6">
        {/* Wallet Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Saldo Merchant</p>
                  <p className="text-lg font-bold text-purple-700">{formatCurrency(walletData.overview.totalMerchantBalance)}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{walletData.overview.merchantWallets} dompet</p>
                </div>
                <div className="bg-purple-100 p-2.5 rounded-xl"><Store className="h-5 w-5 text-purple-600" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-emerald-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Saldo Driver</p>
                  <p className="text-lg font-bold text-emerald-700">{formatCurrency(walletData.overview.totalDriverBalance)}</p>
                  <p className="text-[10px] text-muted-foreground mt-0.5">{walletData.overview.driverWallets} dompet</p>
                </div>
                <div className="bg-emerald-100 p-2.5 rounded-xl"><Bike className="h-5 w-5 text-emerald-600" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Pemasukan ({walletPeriod} hari)</p>
                  <p className="text-lg font-bold text-green-700">{formatCurrency(walletData.periodStats.totalIncome)}</p>
                </div>
                <div className="bg-green-100 p-2.5 rounded-xl"><TrendingUp className="h-5 w-5 text-green-600" /></div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-red-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground">Pengeluaran ({walletPeriod} hari)</p>
                  <p className="text-lg font-bold text-red-700">{formatCurrency(walletData.periodStats.totalExpense)}</p>
                </div>
                <div className="bg-red-100 p-2.5 rounded-xl"><TrendingDown className="h-5 w-5 text-red-600" /></div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-orange-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Saldo Keseluruhan</p>
                  <p className="text-lg font-bold text-orange-700">{formatCurrency(walletData.overview.totalAllBalance)}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-amber-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-amber-100 flex items-center justify-center">
                  <CreditCard className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Transaksi ({walletPeriod} hari)</p>
                  <p className="text-lg font-bold text-amber-700">{walletData.periodStats.totalTransactions}</p>
                </div>
              </div>
            </CardContent>
          </Card>
          <Card className="border-l-4 border-l-sky-500">
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-sky-100 flex items-center justify-center">
                  <Layers className="w-5 h-5 text-sky-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Aksi Admin ({walletPeriod} hari)</p>
                  <p className="text-lg font-bold text-sky-700">{walletData.periodStats.adminActions}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Daily Flow Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Arus Kas Harian</CardTitle>
              <CardDescription>Pemasukan & pengeluaran {walletPeriod} hari terakhir</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex items-end gap-1 h-56">
                {walletData.dailyFlow.map((day) => {
                  const maxVal = Math.max(
                    ...walletData.dailyFlow.map((d) => Math.max(d.income, d.expense)),
                    1
                  );
                  const incomeHeight = Math.max((day.income / maxVal) * 100, 2);
                  const expenseHeight = Math.max((day.expense / maxVal) * 100, 2);
                  return (
                    <div key={day.date} className="flex-1 flex flex-col items-center gap-0.5">
                      <span className="text-[9px] font-medium text-green-600">
                        {day.income > 0 ? `${(day.income / 1000).toFixed(0)}k` : ''}
                      </span>
                      <div
                        className="w-[45%] bg-green-400 rounded-t-sm transition-all duration-500 min-h-[2px] hover:bg-green-500 cursor-default"
                        style={{ height: `${incomeHeight}%` }}
                        title={`${formatDateShort(day.date)} Pemasukan: ${formatCurrency(day.income)}`}
                      />
                      <div
                        className="w-[45%] bg-red-400 rounded-t-sm transition-all duration-500 min-h-[2px] hover:bg-red-500 cursor-default"
                        style={{ height: `${expenseHeight}%` }}
                        title={`${formatDateShort(day.date)} Pengeluaran: ${formatCurrency(day.expense)}`}
                      />
                      <span className="text-[9px] text-muted-foreground">{formatDateShort(day.date)}</span>
                    </div>
                  );
                })}
              </div>
              <div className="flex items-center gap-4 mt-3 justify-center">
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm bg-green-400" />
                  <span className="text-xs text-muted-foreground">Pemasukan</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <div className="w-3 h-3 rounded-sm bg-red-400" />
                  <span className="text-xs text-muted-foreground">Pengeluaran</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Type Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Distribusi Tipe Transaksi</CardTitle>
              <CardDescription>Total nominal per tipe transaksi</CardDescription>
            </CardHeader>
            <CardContent>
              {walletData.typeBreakdown.length === 0 ? (
                <div className="text-center py-12">
                  <Layers className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
                  <p className="text-muted-foreground text-sm">Belum ada data</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {walletData.typeBreakdown.map((item, i) => {
                    const maxAmount = Math.max(...walletData.typeBreakdown.map((t) => t.totalAmount), 1);
                    return (
                      <div key={item.type} className="space-y-1">
                        <div className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <div className={`w-2.5 h-2.5 rounded-sm ${TYPE_COLORS[i % TYPE_COLORS.length]}`} />
                            {REPORT_TYPE_LABELS[item.type] || item.type}
                          </span>
                          <span className="font-semibold text-xs">{formatCurrency(item.totalAmount)}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${TYPE_COLORS[i % TYPE_COLORS.length]} rounded-full transition-all duration-500`}
                            style={{ width: `${(item.totalAmount / maxAmount) * 100}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-muted-foreground">{item.count} transaksi</p>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Top Wallets Table */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Trophy className="h-5 w-5 text-amber-500" />
              Top 10 Saldo Tertinggi
            </CardTitle>
            <CardDescription>Wallet dengan saldo terbesar</CardDescription>
          </CardHeader>
          <CardContent>
            {walletData.topWallets.length === 0 ? (
              <div className="text-center py-8">
                <Wallet className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-muted-foreground text-sm">Belum ada data wallet</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-8">#</TableHead>
                      <TableHead>Nama</TableHead>
                      <TableHead>Tipe</TableHead>
                      <TableHead className="hidden md:table-cell">Detail</TableHead>
                      <TableHead className="text-right">Saldo</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {walletData.topWallets.map((w, i) => (
                      <TableRow key={w.walletId} className="hover:bg-gray-50">
                        <TableCell>
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                            i === 0 ? 'bg-amber-100 text-amber-600' :
                            i === 1 ? 'bg-gray-200 text-gray-600' :
                            i === 2 ? 'bg-orange-100 text-orange-600' :
                            'bg-gray-100 text-gray-500'
                          }`}>
                            {i + 1}
                          </div>
                        </TableCell>
                        <TableCell className="text-sm font-medium">{w.name}</TableCell>
                        <TableCell>
                          <Badge variant={w.role === 'MERCHANT' ? 'default' : 'secondary'} className="text-[10px]">
                            {w.role === 'MERCHANT' ? 'Merchant' : 'Driver'}
                          </Badge>
                        </TableCell>
                        <TableCell className="hidden md:table-cell text-xs text-muted-foreground">
                          {w.merchantName || `${w.vehicleType || ''} ${w.vehiclePlate || ''}`.trim() || '-'}
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={`font-bold text-sm ${w.balance >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
                            {formatCurrency(w.balance)}
                          </span>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-orange-600" />
          Laporan & Analitik
        </h1>
        <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
          {activeTab === 'overview' && (
            <>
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
            </>
          )}
          {activeTab === 'wallet' && (
            <>
              {([['1', 'Hari Ini'], ['7', '7 Hari'], ['30', '30 Hari']] as const).map(([val, label]) => (
                <Button
                  key={val}
                  variant={walletPeriod === parseInt(val) ? 'default' : 'ghost'}
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => setWalletPeriod(parseInt(val))}
                >
                  <Calendar className="h-3 w-3 mr-1" />
                  {label}
                </Button>
              ))}
            </>
          )}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="overview" className="gap-1.5">
            <BarChart3 className="w-4 h-4" />
            Overview
          </TabsTrigger>
          <TabsTrigger value="wallet" className="gap-1.5">
            <Wallet className="w-4 h-4" />
            Wallet
          </TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="mt-6">
          {renderOverview()}
        </TabsContent>

        <TabsContent value="wallet" className="mt-6">
          {renderWallet()}
        </TabsContent>
      </Tabs>
    </div>
  );
}

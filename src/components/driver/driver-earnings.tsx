'use client';

import { useState, useEffect, useCallback } from 'react';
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
import { Separator } from '@/components/ui/separator';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import type { Wallet, WalletTransaction, Order } from '@/lib/types';
import {
  DollarSign,
  TrendingUp,
  Calendar,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Package,
  Clock,
} from 'lucide-react';

const formatCurrency = (amount: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0, maximumFractionDigits: 0 }).format(amount);

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

interface MeResponse {
  wallet: Wallet | null;
}

interface OrdersResponse {
  orders: Order[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

const transactionTypeConfig: Record<string, { label: string; color: string; icon: typeof ArrowUpRight }> = {
  DELIVERY_FEE: { label: 'Pendapatan Ongkir', color: 'text-green-600', icon: ArrowUpRight },
  DRIVER_FEE: { label: 'Fee Platform', color: 'text-red-600', icon: ArrowDownRight },
  PAYMENT: { label: 'Pembayaran', color: 'text-red-600', icon: ArrowDownRight },
  TOPUP: { label: 'Top Up', color: 'text-green-600', icon: ArrowUpRight },
  REFUND: { label: 'Refund', color: 'text-orange-600', icon: ArrowUpRight },
  WITHDRAWAL: { label: 'Tarik Dana', color: 'text-red-600', icon: ArrowDownRight },
  COMMISSION: { label: 'Komisi', color: 'text-orange-600', icon: ArrowDownRight },
};

export function DriverEarnings() {
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [commissionFlat, setCommissionFlat] = useState(2000);

  const fetchData = useCallback(async () => {
    try {
      const [meRes, ordersRes, settingsRes] = await Promise.all([
        api.get<MeResponse>('/auth/me'),
        api.get<OrdersResponse>('/orders?limit=100'),
        api.get<Record<string, string>>('/settings').catch(() => ({})),
      ]);

      setWallet(meRes.wallet);
      setTransactions(meRes.wallet?.transactions ?? []);
      setOrders(ordersRes.orders);
      if (settingsRes.driver_commission) {
        setCommissionFlat(parseFloat(settingsRes.driver_commission));
      }
    } catch {
      toast.error('Gagal memuat data pendapatan');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Calculate earnings
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const deliveredOrders = orders.filter(
    (o) => o.status === 'DELIVERED' && o.driverId
  );

  const todayEarnings = deliveredOrders
    .filter((o) => new Date(o.createdAt) >= todayStart)
    .reduce((sum, o) => sum + o.deliveryFee, 0);

  const weekEarnings = deliveredOrders
    .filter((o) => new Date(o.createdAt) >= weekStart)
    .reduce((sum, o) => sum + o.deliveryFee, 0);

  const monthEarnings = deliveredOrders
    .filter((o) => new Date(o.createdAt) >= monthStart)
    .reduce((sum, o) => sum + o.deliveryFee, 0);

  const todayDeliveries = deliveredOrders.filter(
    (o) => new Date(o.createdAt) >= todayStart
  ).length;

  const totalDeliveryFees = deliveredOrders.reduce((sum, o) => sum + o.deliveryFee, 0);
  const totalCommissionDeducted = transactions
    .filter((t) => t.type === 'DRIVER_FEE')
    .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  const estimatedCommission = Math.min(commissionFlat, totalDeliveryFees);

  if (loading) {
    return (
      <div className="space-y-6 max-w-4xl mx-auto">
        <Skeleton className="h-40 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6 max-w-4xl mx-auto">
      {/* Balance Card */}
      <Card className="overflow-hidden border-2 border-orange-100">
        <div className="bg-gradient-to-r from-orange-600 to-orange-500 px-4 sm:px-6 py-6 sm:py-8">
          <div className="flex items-center gap-3 sm:gap-4 mb-3 sm:mb-4">
            <div className="w-10 h-10 sm:w-12 sm:h-12 bg-white/20 rounded-xl flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 sm:w-6 sm:h-6 text-white" />
            </div>
            <div className="min-w-0">
              <p className="text-orange-100 text-xs sm:text-sm font-medium">Saldo SPOT Wallet</p>
              <p className="text-2xl sm:text-3xl font-bold text-white truncate">{formatCurrency(wallet?.balance ?? 0)}</p>
            </div>
          </div>
          <p className="text-orange-200 text-[10px] sm:text-xs">
            Saldo dapat ditarik kapan saja ke rekening bank Anda
          </p>
        </div>
      </Card>

      {/* Earnings Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-3 sm:p-5">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-green-100 flex items-center justify-center">
                <Calendar className="w-4 h-4 sm:w-5 sm:h-5 text-green-600" />
              </div>
              <Badge className="bg-green-50 text-green-700 border-0 text-xs">
                {todayDeliveries} pesanan
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 font-medium">Hari Ini</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{formatCurrency(todayEarnings)}</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-3 sm:p-5">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-orange-100 flex items-center justify-center">
                <TrendingUp className="w-4 h-4 sm:w-5 sm:h-5 text-orange-600" />
              </div>
              <Badge className="bg-orange-50 text-orange-700 border-0 text-xs">
                Minggu ini
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 font-medium">Minggu Ini</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{formatCurrency(weekEarnings)}</p>
          </CardContent>
        </Card>

        <Card className="hover:shadow-md transition-shadow">
          <CardContent className="p-3 sm:p-5">
            <div className="flex items-center justify-between mb-2 sm:mb-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                <DollarSign className="w-4 h-4 sm:w-5 sm:h-5 text-purple-600" />
              </div>
              <Badge className="bg-purple-50 text-purple-700 border-0 text-xs">
                Bulan ini
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-gray-500 font-medium">Bulan Ini</p>
            <p className="text-xl sm:text-2xl font-bold text-gray-900">{formatCurrency(monthEarnings)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Earnings Breakdown */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Package className="w-5 h-5 text-orange-600" />
            Ringkasan Pendapatan
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <ArrowUpRight className="w-4 h-4 text-green-600" />
                  <span className="text-sm text-gray-700">Total Biaya Pengiriman</span>
                </div>
                <span className="font-bold text-green-600">{formatCurrency(totalDeliveryFees)}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-red-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <ArrowDownRight className="w-4 h-4 text-red-600" />
                  <span className="text-sm text-gray-700">Total Fee Platform Dipotong</span>
                </div>
                <span className="font-bold text-red-600">-{formatCurrency(totalCommissionDeducted)}</span>
              </div>
              <Separator />
              <div className="flex justify-between items-center p-3 bg-orange-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Wallet className="w-4 h-4 text-orange-600" />
                  <span className="text-sm font-medium text-gray-700">Pendapatan Bersih di Wallet</span>
                </div>
                <span className="font-bold text-orange-600 text-lg">
                  {formatCurrency(totalDeliveryFees - totalCommissionDeducted)}
                </span>
              </div>
              <p className="text-xs text-gray-400">
                *Fee platform Rp {commissionFlat.toLocaleString('id-ID')} dipotong dari ongkir setiap pesanan selesai
              </p>
            </div>
            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">Total Pesanan Selesai</span>
                <span className="font-bold text-gray-900">{deliveredOrders.length}</span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">Rata-rata per Pesanan</span>
                <span className="font-bold text-gray-900">
                  {deliveredOrders.length > 0
                    ? formatCurrency(totalDeliveryFees / deliveredOrders.length)
                    : formatCurrency(0)}
                </span>
              </div>
              <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <span className="text-sm text-gray-600">Pesanan Hari Ini</span>
                <span className="font-bold text-gray-900">{todayDeliveries}</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Transaction History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            <Clock className="w-5 h-5 text-orange-600" />
            Riwayat Transaksi
          </CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
                <Package className="w-8 h-8 text-gray-300" />
              </div>
              <p className="text-gray-500 font-medium">Belum ada transaksi</p>
              <p className="text-sm text-gray-400 mt-1">
                Transaksi akan muncul setelah Anda menyelesaikan pengiriman
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto -mx-4 sm:-mx-6">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Jenis</TableHead>
                    <TableHead className="text-xs hidden sm:table-cell">Deskripsi</TableHead>
                    <TableHead className="text-xs text-right">Jumlah</TableHead>
                    <TableHead className="text-xs text-right hidden md:table-cell">Tanggal</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {transactions.map((tx) => {
                    const config = transactionTypeConfig[tx.type] || {
                      label: tx.type,
                      color: 'text-gray-600',
                      icon: ArrowUpRight,
                    };
                    const Icon = config.icon;
                    const isPositive = tx.amount > 0;

                    return (
                      <TableRow key={tx.id}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isPositive ? 'bg-green-50' : 'bg-red-50'}`}>
                              <Icon className={`w-4 h-4 ${config.color}`} />
                            </div>
                            <span className="text-sm font-medium">{config.label}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm text-gray-600 truncate max-w-[200px]">
                            {tx.description || '-'}
                          </p>
                        </TableCell>
                        <TableCell className="text-right">
                          <span className={`font-bold text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                            {isPositive ? '+' : ''}{formatCurrency(tx.amount)}
                          </span>
                        </TableCell>
                        <TableCell className="text-right hidden sm:table-cell">
                          <span className="text-xs text-gray-500">{formatDate(tx.createdAt)}</span>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

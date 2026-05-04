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
import { api } from '@/lib/api';
import type { WalletTransaction, MerchantProfile } from '@/lib/types';
import { toast } from 'sonner';
import {
  Wallet as WalletIcon,
  ArrowUpRight,
  ArrowDownLeft,
  Plus,
  TrendingUp,
} from 'lucide-react';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

interface MeResponse {
  user: { id: string; name: string; role: string };
  profile: MerchantProfile;
  wallet: { id: string; userId: string; balance: number };
}

interface WalletData {
  balance: number;
  transactions: WalletTransaction[];
}

const TX_TYPE_CONFIG: Record<string, { label: string; color: string; amountColor: string; icon: React.ElementType }> = {
  ORDER_PAYMENT: {
    label: 'Pembayaran Pesanan',
    color: 'bg-green-100 text-green-800',
    amountColor: 'text-green-600',
    icon: ArrowDownLeft,
  },
  MERCHANT_FEE: {
    label: 'Fee Platform',
    color: 'bg-red-100 text-red-800',
    amountColor: 'text-red-600',
    icon: ArrowUpRight,
  },
  COMMISSION: {
    label: 'Komisi',
    color: 'bg-red-100 text-red-800',
    amountColor: 'text-red-600',
    icon: ArrowUpRight,
  },
  TOPUP: {
    label: 'Top Up',
    color: 'bg-orange-100 text-orange-800',
    amountColor: 'text-orange-600',
    icon: Plus,
  },
  PAYMENT: {
    label: 'Pembayaran',
    color: 'bg-red-100 text-red-800',
    amountColor: 'text-red-600',
    icon: ArrowUpRight,
  },
  REFUND: {
    label: 'Refund',
    color: 'bg-orange-100 text-orange-800',
    amountColor: 'text-orange-600',
    icon: TrendingUp,
  },
};

export function MerchantWallet() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [walletData, setWalletData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const meData = await api.get<MeResponse>('/auth/me');
      setMe(meData);

      // Fetch full wallet data
      try {
        const wallet = await api.get<WalletData>(`/wallet/${meData.user.id}`);
        setWalletData(wallet);
      } catch {
        // Use wallet data from /auth/me
        if (meData.wallet) {
          setWalletData({
            balance: meData.wallet.balance,
            transactions: [],
          });
        }
      }
    } catch {
      toast.error('Gagal memuat data wallet');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Compute income / expense totals
  const totalIncome = walletData?.transactions
    ?.filter((t) => t.amount > 0)
    .reduce((s, t) => s + t.amount, 0) || 0;
  const totalExpense = walletData?.transactions
    ?.filter((t) => t.amount < 0)
    .reduce((s, t) => s + Math.abs(t.amount), 0) || 0;

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Wallet</h1>
        <Skeleton className="h-48 rounded-2xl" />
        <div className="grid grid-cols-2 gap-4">
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Wallet</h1>

      {/* Balance Card */}
      <Card className="bg-gradient-to-br from-orange-600 to-orange-800 text-white overflow-hidden">
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-orange-100 text-sm font-medium">Saldo Saat Ini</p>
              <p className="text-3xl font-bold mt-1">
                {formatRp(walletData?.balance || me?.wallet?.balance || 0)}
              </p>
              <p className="text-orange-200 text-xs mt-2">
                {me?.profile?.name || me?.user?.name || 'Merchant'}
              </p>
            </div>
            <div className="h-16 w-16 rounded-2xl bg-white/10 flex items-center justify-center">
              <WalletIcon className="h-8 w-8" />
            </div>
          </div>
        </CardContent>
        <div className="h-1 bg-gradient-to-r from-orange-400 via-cyan-400 to-orange-400" />
      </Card>

      {/* Income / Expense Summary */}
      <div className="grid grid-cols-2 gap-4">
        <Card className="border-l-4 border-l-green-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-green-50 flex items-center justify-center">
                <ArrowDownLeft className="h-4 w-4 text-green-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pemasukan</p>
                <p className="text-lg font-bold text-green-600">{formatRp(totalIncome)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="border-l-4 border-l-red-500">
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-red-50 flex items-center justify-center">
                <ArrowUpRight className="h-4 w-4 text-red-600" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Pengeluaran</p>
                <p className="text-lg font-bold text-red-600">{formatRp(totalExpense)}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Transaction History */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-semibold">Riwayat Transaksi</CardTitle>
        </CardHeader>
        <CardContent>
          {!walletData?.transactions || walletData.transactions.length === 0 ? (
            <div className="text-center py-12">
              <WalletIcon className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
              <p className="text-muted-foreground text-sm">Belum ada transaksi</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="min-w-[140px]">Tanggal</TableHead>
                    <TableHead>Tipe</TableHead>
                    <TableHead className="hidden sm:table-cell">Deskripsi</TableHead>
                    <TableHead className="text-right">Jumlah</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {walletData.transactions.map((tx) => {
                    const config = TX_TYPE_CONFIG[tx.type] || {
                      label: tx.type,
                      color: 'bg-gray-100 text-gray-800',
                      amountColor: tx.amount >= 0 ? 'text-green-600' : 'text-red-600',
                      icon: WalletIcon,
                    };
                    const IconComponent = config.icon;
                    const isPositive = tx.amount >= 0;

                    return (
                      <TableRow key={tx.id}>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDateTime(tx.createdAt)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <div className={`h-7 w-7 rounded-full flex items-center justify-center ${config.color}`}>
                              <IconComponent className="h-3.5 w-3.5" />
                            </div>
                            <span className="text-xs font-medium">{config.label}</span>
                          </div>
                        </TableCell>
                        <TableCell className="hidden sm:table-cell text-xs text-muted-foreground max-w-[200px] truncate">
                          {tx.description || '-'}
                        </TableCell>
                        <TableCell className={`text-right font-semibold text-sm ${config.amountColor}`}>
                          {isPositive ? '+' : '-'}{formatRp(Math.abs(tx.amount))}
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

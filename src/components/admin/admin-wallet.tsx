'use client';

import { useState, useEffect, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Wallet,
  Store,
  Bike,
  Plus,
  Minus,
  Search,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  ArrowDownRight,
  Eye,
  Clock,
  User,
  Phone,
  Mail,
  Car,
  History,
  Filter,
} from 'lucide-react';
import { toast } from 'sonner';

interface WalletUser {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  avatar?: string;
  isActive: boolean;
  merchant?: { id: string; name: string } | null;
  driver?: { id: string; vehicleType?: string; vehiclePlate?: string; isOnline: boolean } | null;
}

interface WalletRecord {
  id: string;
  userId: string;
  balance: number;
  createdAt: string;
  user: WalletUser;
  _count: { transactions: number };
}

interface WalletTransaction {
  id: string;
  type: string;
  amount: number;
  description?: string;
  createdAt: string;
  wallet: {
    id: string;
    user: WalletUser;
  };
}

interface WalletsResponse {
  wallets: WalletRecord[];
  totalBalance: number;
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface TransactionsResponse {
  transactions: WalletTransaction[];
  summary: {
    totalIncome: number;
    totalExpense: number;
    netFlow: number;
    totalTransactions: number;
  };
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface SimpleTx {
  id: string;
  type: string;
  amount: number;
  description?: string;
  createdAt: string;
}

const TX_TYPE_CONFIG: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  DELIVERY_FEE: { label: 'Ongkir', color: 'bg-green-100 text-green-800', icon: ArrowUpRight },
  DRIVER_FEE: { label: 'Fee Platform', color: 'bg-red-100 text-red-800', icon: ArrowDownRight },
  ORDER_PAYMENT: { label: 'Pembayaran Pesanan', color: 'bg-green-100 text-green-800', icon: ArrowUpRight },
  MERCHANT_FEE: { label: 'Fee Platform', color: 'bg-red-100 text-red-800', icon: ArrowDownRight },
  ADMIN_TOPUP: { label: 'Top Up Admin', color: 'bg-blue-100 text-blue-800', icon: ArrowUpRight },
  ADMIN_DEDUCT: { label: 'Potongan Admin', color: 'bg-orange-100 text-orange-800', icon: ArrowDownRight },
  TOPUP: { label: 'Top Up', color: 'bg-blue-100 text-blue-800', icon: ArrowUpRight },
  PAYMENT: { label: 'Pembayaran', color: 'bg-red-100 text-red-800', icon: ArrowDownRight },
  REFUND: { label: 'Refund', color: 'bg-cyan-100 text-cyan-800', icon: ArrowUpRight },
  WITHDRAWAL: { label: 'Tarik Dana', color: 'bg-red-100 text-red-800', icon: ArrowDownRight },
  COMMISSION: { label: 'Komisi', color: 'bg-orange-100 text-orange-800', icon: ArrowDownRight },
};

const TX_TYPE_OPTIONS = [
  { value: '', label: 'Semua Tipe' },
  { value: 'ORDER_PAYMENT', label: 'Pembayaran Pesanan' },
  { value: 'DELIVERY_FEE', label: 'Ongkir' },
  { value: 'DRIVER_FEE', label: 'Fee Platform (Driver)' },
  { value: 'MERCHANT_FEE', label: 'Fee Platform (Merchant)' },
  { value: 'ADMIN_TOPUP', label: 'Top Up Admin' },
  { value: 'ADMIN_DEDUCT', label: 'Potongan Admin' },
  { value: 'TOPUP', label: 'Top Up' },
  { value: 'PAYMENT', label: 'Pembayaran' },
  { value: 'REFUND', label: 'Refund' },
  { value: 'WITHDRAWAL', label: 'Tarik Dana' },
];

function WalletRow({ wallet, onAdjust, onViewTransactions }: {
  wallet: WalletRecord;
  onAdjust: (wallet: WalletRecord, type: 'TOPUP' | 'DEDUCT') => void;
  onViewTransactions: (wallet: WalletRecord) => void;
}) {
  const u = wallet.user;
  const isMerchant = !!u.merchant;
  const label = u.merchant?.name || `${u.name}${u.driver?.vehiclePlate ? ` (${u.driver.vehiclePlate})` : ''}`;

  return (
    <TableRow className="hover:bg-gray-50">
      <TableCell>
        <div className="flex items-center gap-3">
          <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${isMerchant ? 'bg-purple-100' : 'bg-emerald-100'}`}>
            {isMerchant ? <Store className="w-4 h-4 text-purple-600" /> : <Bike className="w-4 h-4 text-emerald-600" />}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
            <p className="text-xs text-gray-500 truncate">{label}</p>
          </div>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Phone className="w-3 h-3" />
          <span>{u.phone || '-'}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1.5 text-xs text-gray-500">
          <Mail className="w-3 h-3" />
          <span className="truncate max-w-[160px]">{u.email || '-'}</span>
        </div>
      </TableCell>
      <TableCell>
        {u.driver?.vehicleType && (
          <div className="flex items-center gap-1.5 text-xs text-gray-500">
            <Car className="w-3 h-3" />
            <span>{u.driver.vehicleType} {u.driver.vehiclePlate || ''}</span>
          </div>
        )}
        {!u.driver?.vehicleType && <span className="text-gray-300">-</span>}
      </TableCell>
      <TableCell>
        <Badge variant={u.isActive ? 'default' : 'secondary'} className="text-[10px]">
          {u.isActive ? 'Aktif' : 'Ditangguhkan'}
        </Badge>
      </TableCell>
      <TableCell className="text-right">
        <span className={`font-bold text-sm ${wallet.balance >= 0 ? 'text-gray-900' : 'text-red-600'}`}>
          {formatCurrency(wallet.balance)}
        </span>
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-1 justify-end">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onViewTransactions(wallet)}
            title="Riwayat Transaksi"
          >
            <Eye className="w-4 w-4 text-gray-500" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onAdjust(wallet, 'TOPUP')}
            title="Top Up"
          >
            <Plus className="w-4 h-4 text-green-600" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8"
            onClick={() => onAdjust(wallet, 'DEDUCT')}
            title="Potong Saldo"
          >
            <Minus className="w-4 h-4 text-red-600" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );
}

export function AdminWallets() {
  // Main section
  const [mainSection, setMainSection] = useState<'dompet' | 'riwayat'>('dompet');

  // === DOMPET SECTION STATE ===
  const [activeTab, setActiveTab] = useState('merchant');
  const [merchantWallets, setMerchantWallets] = useState<WalletRecord[]>([]);
  const [driverWallets, setDriverWallets] = useState<WalletRecord[]>([]);
  const [merchantTotal, setMerchantTotal] = useState(0);
  const [driverTotal, setDriverTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  const [mPage, setMPage] = useState(1);
  const [dPage, setDPage] = useState(1);
  const [mTotalPages, setMTotalPages] = useState(1);
  const [dTotalPages, setDTotalPages] = useState(1);

  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');

  // Adjust dialog
  const [adjustDialog, setAdjustDialog] = useState<{
    open: boolean;
    wallet: WalletRecord | null;
    type: 'TOPUP' | 'DEDUCT';
  }>({ open: false, wallet: null, type: 'TOPUP' });
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustDesc, setAdjustDesc] = useState('');
  const [adjusting, setAdjusting] = useState(false);

  // Per-wallet transaction dialog
  const [txDialog, setTxDialog] = useState<{
    open: boolean;
    wallet: WalletRecord | null;
  }>({ open: false, wallet: null });
  const [transactions, setTransactions] = useState<SimpleTx[]>([]);
  const [txLoading, setTxLoading] = useState(false);

  // === RIWAYAT SECTION STATE ===
  const [riwayatTab, setRiwayatTab] = useState('merchant');
  const [riwayatTx, setRiwayatTx] = useState<WalletTransaction[]>([]);
  const [riwayatLoading, setRiwayatLoading] = useState(true);
  const [riwayatSummary, setRiwayatSummary] = useState({
    totalIncome: 0,
    totalExpense: 0,
    netFlow: 0,
    totalTransactions: 0,
  });
  const [rPage, setRPage] = useState(1);
  const [rTotalPages, setRTotalPages] = useState(1);
  const [rSearchInput, setRSearchInput] = useState('');
  const [rSearch, setRSearch] = useState('');
  const [rTypeFilter, setRTypeFilter] = useState('');

  // === FETCH WALLETS ===
  const fetchWallets = useCallback(async (role: string, page: number, searchStr: string) => {
    try {
      let query = `/admin/wallets?role=${role}&page=${page}&limit=20`;
      if (searchStr) query += `&search=${encodeURIComponent(searchStr)}`;

      const res = await api.get<WalletsResponse>(query);

      if (role === 'MERCHANT') {
        setMerchantWallets(res.wallets);
        setMerchantTotal(res.totalBalance);
        setMTotalPages(res.pagination.totalPages);
      } else {
        setDriverWallets(res.wallets);
        setDriverTotal(res.totalBalance);
        setDTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data wallet');
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchAll = useCallback(() => {
    setLoading(true);
    fetchWallets('MERCHANT', mPage, search);
    fetchWallets('DRIVER', dPage, search);
  }, [fetchWallets, mPage, dPage, search]);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setMPage(1);
    setDPage(1);
    setLoading(true);
  };

  // === FETCH RIWAYAT TRANSACTIONS ===
  const fetchRiwayat = useCallback(async () => {
    setRiwayatLoading(true);
    try {
      let query = `/admin/wallets/transactions?role=${riwayatTab.toUpperCase()}&page=${rPage}&limit=20`;
      if (rSearch) query += `&search=${encodeURIComponent(rSearch)}`;
      if (rTypeFilter) query += `&type=${rTypeFilter}`;

      const res = await api.get<TransactionsResponse>(query);
      setRiwayatTx(res.transactions);
      setRiwayatSummary(res.summary);
      setRTotalPages(res.pagination.totalPages);
    } catch {
      toast.error('Gagal memuat riwayat transaksi');
    } finally {
      setRiwayatLoading(false);
    }
  }, [riwayatTab, rPage, rSearch, rTypeFilter]);

  useEffect(() => {
    fetchRiwayat();
  }, [fetchRiwayat]);

  const handleRiwayatSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setRSearch(rSearchInput);
    setRPage(1);
  };

  const handleRiwayatTabChange = (val: string) => {
    setRiwayatTab(val);
    setRPage(1);
  };

  const handleRiwayatTypeChange = (val: string) => {
    setRTypeFilter(val);
    setRPage(1);
  };

  // === ADJUST WALLET ===
  const handleAdjust = async () => {
    if (!adjustDialog.wallet) return;
    const amount = parseFloat(adjustAmount);
    if (isNaN(amount) || amount <= 0) {
      toast.error('Masukkan jumlah yang valid');
      return;
    }

    setAdjusting(true);
    try {
      await api.post('/admin/wallets', {
        walletId: adjustDialog.wallet.id,
        amount,
        type: adjustDialog.type,
        description: adjustDesc || undefined,
      });

      toast.success(
        adjustDialog.type === 'TOPUP'
          ? `Top up ${formatCurrency(amount)} berhasil untuk ${adjustDialog.wallet.user.name}`
          : `Potongan ${formatCurrency(amount)} berhasil dari ${adjustDialog.wallet.user.name}`
      );

      setAdjustDialog({ open: false, wallet: null, type: 'TOPUP' });
      setAdjustAmount('');
      setAdjustDesc('');
      fetchAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah saldo');
    } finally {
      setAdjusting(false);
    }
  };

  // === VIEW PER-WALLET TRANSACTIONS ===
  const handleViewTransactions = async (wallet: WalletRecord) => {
    setTxDialog({ open: true, wallet });
    setTxLoading(true);
    try {
      const res = await api.get<{ balance: number; transactions: SimpleTx[] }>(
        `/wallet/${wallet.user.id}`
      );
      setTransactions(res.transactions || []);
    } catch {
      toast.error('Gagal memuat riwayat transaksi');
    } finally {
      setTxLoading(false);
    }
  };

  // === COMPUTED ===
  const currentWallets = activeTab === 'merchant' ? merchantWallets : driverWallets;
  const currentTotal = activeTab === 'merchant' ? merchantTotal : driverTotal;
  const currentPage = activeTab === 'merchant' ? mPage : dPage;
  const totalPages = activeTab === 'merchant' ? mTotalPages : dTotalPages;
  const setCurrentPage = activeTab === 'merchant' ? setMPage : setDPage;
  const totalAll = merchantTotal + driverTotal;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Wallet className="w-6 h-6 text-blue-600" />
            Kelola Dompet
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Kelola saldo dompet merchant dan driver
          </p>
        </div>
        <Button
          variant={mainSection === 'riwayat' ? 'default' : 'outline'}
          size="sm"
          onClick={() => {
            setMainSection(mainSection === 'dompet' ? 'riwayat' : 'dompet');
            if (mainSection === 'dompet') {
              fetchRiwayat();
            } else {
              fetchAll();
            }
          }}
        >
          {mainSection === 'dompet' ? (
            <><History className="h-4 w-4 mr-1" /> Riwayat Dompet</>
          ) : (
            <><Wallet className="h-4 w-4 mr-1" /> Kelola Saldo</>
          )}
        </Button>
      </div>

      {/* ==================== DOMPET SECTION ==================== */}
      {mainSection === 'dompet' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-l-4 border-l-purple-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center">
                    <Store className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Saldo Merchant</p>
                    <p className="text-lg font-bold text-purple-700">{formatCurrency(merchantTotal)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-emerald-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-emerald-100 flex items-center justify-center">
                    <Bike className="w-5 h-5 text-emerald-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Saldo Driver</p>
                    <p className="text-lg font-bold text-emerald-700">{formatCurrency(driverTotal)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Keseluruhan</p>
                    <p className="text-lg font-bold text-blue-700">{formatCurrency(totalAll)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search */}
          <form onSubmit={handleSearch}>
            <div className="relative max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Cari nama, telepon, email..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-9"
              />
            </div>
          </form>

          {/* Tabs & Table */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList>
              <TabsTrigger value="merchant" className="gap-1.5">
                <Store className="w-4 h-4" />
                Merchant
              </TabsTrigger>
              <TabsTrigger value="driver" className="gap-1.5">
                <Bike className="w-4 h-4" />
                Driver
              </TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab}>
              <Card>
                <CardContent className="p-0">
                  {loading ? (
                    <div className="p-6 space-y-3">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                      ))}
                    </div>
                  ) : currentWallets.length === 0 ? (
                    <div className="text-center py-16">
                      <Wallet className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground font-medium">Tidak ada dompet ditemukan</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-[200px]">Nama</TableHead>
                            <TableHead>Telepon</TableHead>
                            <TableHead className="hidden lg:table-cell">Email</TableHead>
                            <TableHead className="hidden md:table-cell">Kendaraan</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead className="text-right">Saldo</TableHead>
                            <TableHead className="text-right w-[120px]">Aksi</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {currentWallets.map((wallet) => (
                            <WalletRow
                              key={wallet.id}
                              wallet={wallet}
                              onAdjust={(w, type) => setAdjustDialog({ open: true, wallet: w, type })}
                              onViewTransactions={handleViewTransactions}
                            />
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Pagination */}
              {!loading && totalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Total saldo halaman ini: <span className="font-semibold">{formatCurrency(currentTotal)}</span>
                  </p>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" disabled={currentPage <= 1} onClick={() => setCurrentPage((p) => p - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      let p = i + 1;
                      if (totalPages > 5) {
                        if (currentPage <= 3) p = i + 1;
                        else if (currentPage >= totalPages - 2) p = totalPages - 4 + i;
                        else p = currentPage - 2 + i;
                      }
                      return (
                        <Button key={p} variant={currentPage === p ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0" onClick={() => setCurrentPage(p)}>
                          {p}
                        </Button>
                      );
                    })}
                    <Button variant="outline" size="sm" disabled={currentPage >= totalPages} onClick={() => setCurrentPage((p) => p + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* ==================== RIWAYAT SECTION ==================== */}
      {mainSection === 'riwayat' && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Card className="border-l-4 border-l-green-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Pemasukan</p>
                    <p className="text-lg font-bold text-green-700">{formatCurrency(riwayatSummary.totalIncome)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-red-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-red-100 flex items-center justify-center">
                    <TrendingDown className="w-5 h-5 text-red-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Total Pengeluaran</p>
                    <p className="text-lg font-bold text-red-700">{formatCurrency(riwayatSummary.totalExpense)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            <Card className="border-l-4 border-l-blue-500">
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                    <History className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Arus Bersih</p>
                    <p className={`text-lg font-bold ${riwayatSummary.netFlow >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                      {formatCurrency(riwayatSummary.netFlow)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Search + Filter */}
          <div className="flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleRiwayatSearch} className="flex-1 max-w-md">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama, telepon, email..."
                  value={rSearchInput}
                  onChange={(e) => setRSearchInput(e.target.value)}
                  className="pl-9"
                />
              </div>
            </form>
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={rTypeFilter} onValueChange={handleRiwayatTypeChange}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Semua Tipe" />
                </SelectTrigger>
                <SelectContent>
                  {TX_TYPE_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value || 'all'} value={opt.value || 'all'}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Tabs & Table */}
          <Tabs value={riwayatTab} onValueChange={handleRiwayatTabChange}>
            <TabsList>
              <TabsTrigger value="merchant" className="gap-1.5">
                <Store className="w-4 h-4" />
                Riwayat Merchant
              </TabsTrigger>
              <TabsTrigger value="driver" className="gap-1.5">
                <Bike className="w-4 h-4" />
                Riwayat Driver
              </TabsTrigger>
            </TabsList>

            <TabsContent value={riwayatTab}>
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {riwayatTab === 'merchant' ? 'Riwayat Dompet Merchant' : 'Riwayat Dompet Driver'}
                    <span className="ml-2">({riwayatSummary.totalTransactions} transaksi)</span>
                  </CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  {riwayatLoading ? (
                    <div className="p-6 space-y-3">
                      {Array.from({ length: 8 }).map((_, i) => (
                        <Skeleton key={i} className="h-12 w-full" />
                      ))}
                    </div>
                  ) : riwayatTx.length === 0 ? (
                    <div className="text-center py-16">
                      <History className="h-12 w-12 mx-auto text-muted-foreground/30 mb-3" />
                      <p className="text-muted-foreground font-medium">Belum ada transaksi</p>
                      <p className="text-xs text-muted-foreground mt-1">Transaksi akan muncul ketika ada pesanan yang selesai</p>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead className="min-w-[130px]">Tanggal</TableHead>
                            <TableHead className="min-w-[160px]">Nama</TableHead>
                            <TableHead>Tipe</TableHead>
                            <TableHead className="hidden md:table-cell">Deskripsi</TableHead>
                            <TableHead className="text-right">Jumlah</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {riwayatTx.map((tx) => {
                            const config = TX_TYPE_CONFIG[tx.type] || {
                              label: tx.type,
                              color: 'bg-gray-100 text-gray-800',
                              icon: Wallet,
                            };
                            const IconComponent = config.icon;
                            const isPositive = tx.amount > 0;
                            const u = tx.wallet.user;
                            const isMerchant = !!u.merchant;

                            return (
                              <TableRow key={tx.id} className="hover:bg-gray-50">
                                <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                                  {formatDate(tx.createdAt)}
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-2">
                                    <div className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${isMerchant ? 'bg-purple-100' : 'bg-emerald-100'}`}>
                                      {isMerchant
                                        ? <Store className="w-3.5 h-3.5 text-purple-600" />
                                        : <Bike className="w-3.5 h-3.5 text-emerald-600" />}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-sm font-medium text-gray-900 truncate">{u.name}</p>
                                      {u.merchant?.name && (
                                        <p className="text-[10px] text-muted-foreground truncate">{u.merchant.name}</p>
                                      )}
                                      {u.driver?.vehiclePlate && (
                                        <p className="text-[10px] text-muted-foreground">{u.driver.vehiclePlate}</p>
                                      )}
                                    </div>
                                  </div>
                                </TableCell>
                                <TableCell>
                                  <div className="flex items-center gap-1.5">
                                    <div className={`w-6 h-6 rounded-full flex items-center justify-center ${config.color}`}>
                                      <IconComponent className="w-3 h-3" />
                                    </div>
                                    <span className="text-xs font-medium">{config.label}</span>
                                  </div>
                                </TableCell>
                                <TableCell className="hidden md:table-cell text-xs text-muted-foreground max-w-[250px] truncate">
                                  {tx.description || '-'}
                                </TableCell>
                                <TableCell className="text-right">
                                  <span className={`font-semibold text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                                    {isPositive ? '+' : ''}{formatCurrency(tx.amount)}
                                  </span>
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

              {/* Pagination */}
              {!riwayatLoading && rTotalPages > 1 && (
                <div className="flex items-center justify-between mt-4">
                  <p className="text-sm text-muted-foreground">
                    Halaman {rPage} dari {rTotalPages}
                  </p>
                  <div className="flex gap-1">
                    <Button variant="outline" size="sm" disabled={rPage <= 1} onClick={() => setRPage((p) => p - 1)}>
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    {Array.from({ length: Math.min(rTotalPages, 5) }, (_, i) => {
                      let p = i + 1;
                      if (rTotalPages > 5) {
                        if (rPage <= 3) p = i + 1;
                        else if (rPage >= rTotalPages - 2) p = rTotalPages - 4 + i;
                        else p = rPage - 2 + i;
                      }
                      return (
                        <Button key={p} variant={rPage === p ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0" onClick={() => setRPage(p)}>
                          {p}
                        </Button>
                      );
                    })}
                    <Button variant="outline" size="sm" disabled={rPage >= rTotalPages} onClick={() => setRPage((p) => p + 1)}>
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </>
      )}

      {/* ==================== ADJUST DIALOG ==================== */}
      <Dialog open={adjustDialog.open} onOpenChange={(open) => setAdjustDialog({ ...adjustDialog, open })}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              {adjustDialog.type === 'TOPUP' ? (
                <>
                  <div className="w-8 h-8 rounded-full bg-green-100 flex items-center justify-center">
                    <Plus className="w-4 h-4 text-green-600" />
                  </div>
                  Top Up Saldo
                </>
              ) : (
                <>
                  <div className="w-8 h-8 rounded-full bg-red-100 flex items-center justify-center">
                    <Minus className="w-4 h-4 text-red-600" />
                  </div>
                  Potong Saldo
                </>
              )}
            </DialogTitle>
            <DialogDescription>
              {adjustDialog.type === 'TOPUP'
                ? `Tambah saldo ke dompet ${adjustDialog.wallet?.user.name || '-'}`
                : `Kurangi saldo dari dompet ${adjustDialog.wallet?.user.name || '-'}`}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-2">
            <div className="bg-gray-50 rounded-lg p-3 space-y-1">
              <div className="flex items-center gap-2">
                <User className="w-4 h-4 text-gray-400" />
                <span className="text-sm font-medium">{adjustDialog.wallet?.user.name}</span>
              </div>
              <p className="text-xs text-muted-foreground">
                Saldo saat ini: <span className="font-semibold">{formatCurrency(adjustDialog.wallet?.balance || 0)}</span>
              </p>
            </div>

            <div>
              <Label htmlFor="adjust-amount">
                Jumlah ({adjustDialog.type === 'TOPUP' ? 'Tambah' : 'Kurangi'})
              </Label>
              <div className="relative mt-1">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">Rp</span>
                <Input
                  id="adjust-amount"
                  type="number"
                  min="1"
                  step="1000"
                  placeholder="0"
                  value={adjustAmount}
                  onChange={(e) => setAdjustAmount(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="adjust-desc">Keterangan (opsional)</Label>
              <Input
                id="adjust-desc"
                placeholder="Contoh: Bonus bulanan, Koreksi saldo..."
                value={adjustDesc}
                onChange={(e) => setAdjustDesc(e.target.value)}
                className="mt-1"
              />
            </div>

            {adjustAmount && parseFloat(adjustAmount) > 0 && (
              <div className={`p-3 rounded-lg ${adjustDialog.type === 'TOPUP' ? 'bg-green-50' : 'bg-red-50'}`}>
                <p className="text-xs text-muted-foreground mb-1">Saldo setelah {adjustDialog.type === 'TOPUP' ? 'top up' : 'potong'}:</p>
                <p className={`text-lg font-bold ${adjustDialog.type === 'TOPUP' ? 'text-green-700' : 'text-red-700'}`}>
                  {formatCurrency(
                    (adjustDialog.wallet?.balance || 0) +
                    (adjustDialog.type === 'TOPUP'
                      ? parseFloat(adjustAmount)
                      : -parseFloat(adjustAmount))
                  )}
                </p>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setAdjustDialog({ open: false, wallet: null, type: 'TOPUP' })}>
              Batal
            </Button>
            <Button
              onClick={handleAdjust}
              disabled={adjusting || !adjustAmount || parseFloat(adjustAmount) <= 0}
              className={adjustDialog.type === 'TOPUP'
                ? 'bg-green-600 hover:bg-green-700'
                : 'bg-red-600 hover:bg-red-700'}
            >
              {adjusting ? (
                <><RefreshCw className="w-4 h-4 mr-2 animate-spin" /> Memproses...</>
              ) : adjustDialog.type === 'TOPUP' ? (
                <><Plus className="w-4 h-4 mr-2" /> Top Up</>
              ) : (
                <><Minus className="w-4 h-4 mr-2" /> Potong Saldo</>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ==================== PER-WALLET TRANSACTION DIALOG ==================== */}
      <Dialog open={txDialog.open} onOpenChange={(open) => setTxDialog({ ...txDialog, open })}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-blue-600" />
              Riwayat Transaksi
            </DialogTitle>
            <DialogDescription>
              {txDialog.wallet?.user.name} — {txDialog.wallet && formatCurrency(txDialog.wallet.balance)}
            </DialogDescription>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto">
            {txLoading ? (
              <div className="space-y-2 p-4">
                {Array.from({ length: 5 }).map((_, i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : transactions.length === 0 ? (
              <div className="text-center py-12">
                <Wallet className="h-10 w-10 mx-auto text-muted-foreground/30 mb-2" />
                <p className="text-muted-foreground text-sm">Belum ada transaksi</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="min-w-[130px]">Tanggal</TableHead>
                      <TableHead>Tipe</TableHead>
                      <TableHead className="hidden sm:table-cell">Deskripsi</TableHead>
                      <TableHead className="text-right">Jumlah</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {transactions.map((tx) => {
                      const config = TX_TYPE_CONFIG[tx.type] || {
                        label: tx.type,
                        color: 'bg-gray-100 text-gray-800',
                        icon: Wallet,
                      };
                      const IconComponent = config.icon;
                      const isPositive = tx.amount > 0;

                      return (
                        <TableRow key={tx.id}>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            {formatDate(tx.createdAt)}
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <div className={`w-6 h-6 rounded-full flex items-center justify-center ${config.color}`}>
                                <IconComponent className="w-3 h-3" />
                              </div>
                              <span className="text-xs font-medium">{config.label}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell text-xs text-muted-foreground max-w-[200px] truncate">
                            {tx.description || '-'}
                          </TableCell>
                          <TableCell className="text-right">
                            <span className={`font-semibold text-sm ${isPositive ? 'text-green-600' : 'text-red-600'}`}>
                              {isPositive ? '+' : ''}{formatCurrency(tx.amount)}
                            </span>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

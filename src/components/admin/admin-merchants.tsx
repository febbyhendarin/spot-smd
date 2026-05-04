'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Eye, Ban, CheckCircle, Wallet, RefreshCw, Star, Store, MapPin } from 'lucide-react';
import { toast } from 'sonner';

interface MerchantUser {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: string;
  isActive: boolean;
  createdAt: string;
  merchant: {
    id: string;
    name: string;
    rating: number;
    totalOrders: number;
    isOpen: boolean;
    address?: string;
    zoneCity?: { id: string; name: string } | null;
  } | null;
  wallet?: { balance: number } | null;
}

interface MerchantsResponse {
  users: MerchantUser[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

const ITEMS_PER_PAGE = 10;

export function AdminMerchants() {
  const [merchants, setMerchants] = useState<MerchantUser[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [cityFilter, setCityFilter] = useState('');
  const [page, setPage] = useState(1);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // Topup dialog
  const [topupOpen, setTopupOpen] = useState(false);
  const [topupUser, setTopupUser] = useState<MerchantUser | null>(null);
  const [topupAmount, setTopupAmount] = useState('');
  const [topupDesc, setTopupDesc] = useState('');
  const [topupLoading, setTopupLoading] = useState(false);

  // Detail dialog
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailUser, setDetailUser] = useState<MerchantUser | null>(null);

  const fetchMerchants = useCallback(async () => {
    try {
      setLoading(true);
      let query = `/admin/users?role=MERCHANT&page=${page}&limit=${ITEMS_PER_PAGE}`;
      if (search) query += `&search=${encodeURIComponent(search)}`;
      const result = await api.get<MerchantsResponse>(query);
      let filtered = result.users;
      if (cityFilter) {
        filtered = filtered.filter(m => m.merchant?.zoneCity?.name === cityFilter);
      }
      setMerchants(filtered);
      setTotal(result.pagination.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data merchant');
    } finally {
      setLoading(false);
    }
  }, [page, search, cityFilter]);

  useEffect(() => {
    fetchMerchants();
  }, [fetchMerchants]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleToggleActive = async (userId: string, isActive: boolean) => {
    setTogglingId(userId);
    try {
      await api.put('/admin/users', { userId, isActive });
      toast.success(`Merchant ${isActive ? 'diaktifkan' : 'ditangguhkan'}`);
      fetchMerchants();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah status');
    } finally {
      setTogglingId(null);
    }
  };

  const handleTopup = async () => {
    if (!topupUser) return;
    const amount = parseFloat(topupAmount);
    if (!amount || amount <= 0) {
      toast.error('Masukkan jumlah yang valid');
      return;
    }
    setTopupLoading(true);
    try {
      await api.post(`/wallet/${topupUser.id}`, { amount, description: topupDesc || 'Admin top-up' });
      toast.success(`Top-up berhasil: ${formatCurrency(amount)}`);
      setTopupOpen(false);
      setTopupAmount('');
      setTopupDesc('');
      setTopupUser(null);
      fetchMerchants();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal melakukan top-up');
    } finally {
      setTopupLoading(false);
    }
  };

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  // Extract unique cities
  const cities = Array.from(new Set(merchants.map(m => m.merchant?.zoneCity?.name).filter(Boolean) as string[]));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Kelola Merchant</h1>
        <Button variant="outline" size="sm" onClick={fetchMerchants}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-purple-50 p-2 rounded-lg"><Store className="h-5 w-5 text-purple-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Total Merchant</p>
              <p className="text-xl font-bold">{total}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-green-50 p-2 rounded-lg"><CheckCircle className="h-5 w-5 text-green-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Aktif</p>
              <p className="text-xl font-bold">{merchants.filter(m => m.isActive).length}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-amber-50 p-2 rounded-lg"><Star className="h-5 w-5 text-amber-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Rata-rata Rating</p>
              <p className="text-xl font-bold">
                {merchants.length > 0
                  ? (merchants.reduce((sum, m) => sum + (m.merchant?.rating || 0), 0) / merchants.length).toFixed(1)
                  : '-'}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama, email..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit" size="sm">Cari</Button>
            </form>
            {cities.length > 0 && (
              <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto">
                <Button
                  variant={cityFilter === '' ? 'default' : 'ghost'}
                  size="sm"
                  className="text-xs h-8 whitespace-nowrap"
                  onClick={() => setCityFilter('')}
                >
                  Semua Kota
                </Button>
                {cities.map(city => (
                  <Button
                    key={city}
                    variant={cityFilter === city ? 'default' : 'ghost'}
                    size="sm"
                    className="text-xs h-8 whitespace-nowrap"
                    onClick={() => setCityFilter(city)}
                  >
                    {city}
                  </Button>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Merchants Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Kota</TableHead>
                  <TableHead>Rating</TableHead>
                  <TableHead>Total Pesanan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Aksi</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 7 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-24" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : merchants.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Tidak ada merchant ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  merchants.map(merchant => (
                    <TableRow key={merchant.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{merchant.merchant?.name || merchant.name}</p>
                          {merchant.phone && <p className="text-xs text-muted-foreground">{merchant.phone}</p>}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{merchant.email}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          {merchant.merchant?.zoneCity?.name || '-'}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Star className="h-3.5 w-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-sm font-medium">{merchant.merchant?.rating?.toFixed(1) || '0.0'}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm font-medium">{merchant.merchant?.totalOrders || 0}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant={merchant.isActive ? 'default' : 'destructive'} className="text-xs w-fit">
                            {merchant.isActive ? 'Aktif' : 'Ditangguhkan'}
                          </Badge>
                          <Badge variant={merchant.merchant?.isOpen ? 'outline' : 'secondary'} className="text-[10px] w-fit">
                            {merchant.merchant?.isOpen ? 'Buka' : 'Tutup'}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => { setDetailUser(merchant); setDetailOpen(true); }}>
                            <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                          </Button>
                          <Button variant="ghost" size="sm" className="h-8 text-xs text-emerald-600" onClick={() => { setTopupUser(merchant); setTopupOpen(true); }}>
                            <Wallet className="h-3.5 w-3.5 mr-1" /> Top Up
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 text-xs ${merchant.isActive ? 'text-red-600' : 'text-orange-600'}`}
                            onClick={() => handleToggleActive(merchant.id, !merchant.isActive)}
                            disabled={togglingId === merchant.id}
                          >
                            {togglingId === merchant.id ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : merchant.isActive ? (
                              <Ban className="h-3.5 w-3.5" />
                            ) : (
                              <CheckCircle className="h-3.5 w-3.5" />
                            )}
                          </Button>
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

      {/* Pagination */}
      {!loading && totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Menampilkan {(page - 1) * ITEMS_PER_PAGE + 1}-{Math.min(page * ITEMS_PER_PAGE, total)} dari {total}
          </p>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>←</Button>
            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
              let p = i + 1;
              if (totalPages > 5) {
                if (page <= 3) p = i + 1;
                else if (page >= totalPages - 2) p = totalPages - 4 + i;
                else p = page - 2 + i;
              }
              return (
                <Button key={p} variant={page === p ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0" onClick={() => setPage(p)}>{p}</Button>
              );
            })}
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>→</Button>
          </div>
        </div>
      )}

      {/* Topup Dialog */}
      <Dialog open={topupOpen} onOpenChange={setTopupOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Top Up Wallet Merchant</DialogTitle>
            <DialogDescription>Tambah saldo untuk {topupUser?.merchant?.name || topupUser?.name}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-gray-50 p-3 rounded-lg">
              <p className="text-sm text-muted-foreground">Saldo saat ini</p>
              <p className="text-lg font-bold">{formatCurrency(topupUser?.wallet?.balance || 0)}</p>
            </div>
            <div>
              <Label>Jumlah (Rp)</Label>
              <Input
                type="number"
                placeholder="Contoh: 50000"
                value={topupAmount}
                onChange={e => setTopupAmount(e.target.value)}
                min="1"
              />
            </div>
            <div>
              <Label>Deskripsi (opsional)</Label>
              <Input
                placeholder="Contoh: Top-up bulanan"
                value={topupDesc}
                onChange={e => setTopupDesc(e.target.value)}
              />
            </div>
            {topupAmount && parseFloat(topupAmount) > 0 && (
              <div className="bg-orange-50 p-3 rounded-lg">
                <p className="text-sm text-muted-foreground">Saldo setelah top-up</p>
                <p className="text-lg font-bold text-orange-600">
                  {formatCurrency((topupUser?.wallet?.balance || 0) + parseFloat(topupAmount))}
                </p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setTopupOpen(false)}>Batal</Button>
            <Button onClick={handleTopup} disabled={topupLoading}>
              {topupLoading ? <><RefreshCw className="h-4 w-4 mr-1 animate-spin" /> Memproses...</> : 'Top Up'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Detail Dialog */}
      <Dialog open={detailOpen} onOpenChange={setDetailOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Detail Merchant</DialogTitle>
          </DialogHeader>
          {detailUser && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-muted-foreground">Nama</p>
                  <p className="font-medium">{detailUser.merchant?.name || detailUser.name}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Email</p>
                  <p className="font-medium">{detailUser.email}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Telepon</p>
                  <p className="font-medium">{detailUser.phone || '-'}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Bergabung</p>
                  <p className="font-medium">{formatDate(detailUser.createdAt)}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Rating</p>
                  <div className="flex items-center gap-1">
                    <Star className="h-4 w-4 text-amber-400 fill-amber-400" />
                    <span className="font-medium">{detailUser.merchant?.rating?.toFixed(1) || '0.0'}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Total Pesanan</p>
                  <p className="font-medium">{detailUser.merchant?.totalOrders || 0}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Kota</p>
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="font-medium">{detailUser.merchant?.zoneCity?.name || '-'}</span>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Saldo Wallet</p>
                  <p className="font-medium">{formatCurrency(detailUser.wallet?.balance || 0)}</p>
                </div>
              </div>
              {detailUser.merchant?.address && (
                <div>
                  <p className="text-xs text-muted-foreground">Alamat</p>
                  <p className="text-sm">{detailUser.merchant.address}</p>
                </div>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailOpen(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

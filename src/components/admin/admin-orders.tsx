'use client';

import { useEffect, useState, useCallback, Fragment } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUSES } from '@/lib/constants';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { Search, ChevronDown, ChevronUp, ChevronLeft, ChevronRight, RefreshCw, ShoppingBag, MapPin, Clock, Bike, Store, Receipt, Calculator, TrendingUp, ArrowDownRight } from 'lucide-react';
import { toast } from 'sonner';

interface OrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  subtotal: number;
  deliveryFee: number;
  tax: number;
  serviceFee: number;
  danaTalangan: number;
  total: number;
  paymentMethod: string;
  paymentStatus: string;
  pickupAddress: string;
  destinationAddress: string;
  notes?: string;
  createdAt: string;
  customer: {
    id: string;
    user: { id: string; name: string; phone?: string; avatar?: string };
  };
  merchant: {
    id: string;
    name: string;
    user?: { id: string; name: string };
  };
  driver?: {
    id: string;
    user: { id: string; name: string; phone?: string; avatar?: string };
  } | null;
  items?: {
    id: string;
    quantity: number;
    price: number;
    notes?: string;
    menuItem?: {
      id: string;
      name: string;
      price: number;
      image?: string;
    };
  }[];
}

interface OrdersResponse {
  orders: OrderRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface CommissionSettings {
  driver_commission: number;
  merchant_commission: number;
  tax_rate: number;
  service_fee_rate: number;
}

const DEFAULT_COMMISSION: CommissionSettings = {
  driver_commission: 2000,
  merchant_commission: 1500,
  tax_rate: 10,
  service_fee_rate: 2500,
};

const ITEMS_PER_PAGE = 15;

function getStatusBadge(status: string) {
  const found = ORDER_STATUSES.find(s => s.value === status);
  if (found) return <Badge className={`${found.color} border-0 text-xs`}>{found.label}</Badge>;
  return <Badge variant="secondary">{status}</Badge>;
}

export function AdminOrders() {
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [commission, setCommission] = useState<CommissionSettings>(DEFAULT_COMMISSION);

  // Fetch commission settings
  const fetchCommission = useCallback(async () => {
    try {
      const settings = await api.get<Record<string, string>>('/settings');
      setCommission({
        driver_commission: parseFloat(settings.driver_commission) || DEFAULT_COMMISSION.driver_commission,
        merchant_commission: parseFloat(settings.merchant_commission) || DEFAULT_COMMISSION.merchant_commission,
        tax_rate: parseFloat(settings.tax_rate) || DEFAULT_COMMISSION.tax_rate,
        service_fee_rate: parseFloat(settings.service_fee_rate) || DEFAULT_COMMISSION.service_fee_rate,
      });
    } catch {
      // use defaults
    }
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      setLoading(true);
      let query = `/orders?page=${page}&limit=${ITEMS_PER_PAGE}`;
      if (statusFilter) query += `&status=${statusFilter}`;
      const result = await api.get<OrdersResponse>(query);
      let filtered = result.orders;
      if (search) {
        const s = search.toLowerCase();
        filtered = filtered.filter(o =>
          o.orderNumber.toLowerCase().includes(s) ||
          o.customer?.user?.name.toLowerCase().includes(s) ||
          o.merchant?.name.toLowerCase().includes(s)
        );
      }
      setOrders(filtered);
      setTotal(result.pagination.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data pesanan');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, search]);

  useEffect(() => {
    fetchOrders();
    fetchCommission();
  }, [fetchOrders, fetchCommission]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const toggleExpand = (id: string) => {
    setExpandedId(prev => (prev === id ? null : id));
  };

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Pesanan</h1>
        <Button variant="outline" size="sm" onClick={fetchOrders}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg overflow-x-auto flex-shrink-0">
              <Button
                variant={statusFilter === '' ? 'default' : 'ghost'}
                size="sm"
                className="text-xs h-8 whitespace-nowrap"
                onClick={() => { setStatusFilter(''); setPage(1); }}
              >
                Semua
              </Button>
              {ORDER_STATUSES.map(s => (
                <Button
                  key={s.value}
                  variant={statusFilter === s.value ? 'default' : 'ghost'}
                  size="sm"
                  className="text-xs h-8 whitespace-nowrap"
                  onClick={() => { setStatusFilter(s.value); setPage(1); }}
                >
                  {s.label}
                </Button>
              ))}
            </div>
            <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md ml-auto">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nomor order, pelanggan..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit" size="sm">Cari</Button>
            </form>
          </div>
        </CardContent>
      </Card>

      {/* Orders Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8"></TableHead>
                  <TableHead>Order #</TableHead>
                  <TableHead>Pelanggan</TableHead>
                  <TableHead>Merchant</TableHead>
                  <TableHead>Driver</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tanggal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      {Array.from({ length: 8 }).map((_, j) => (
                        <TableCell key={j}><Skeleton className="h-4 w-20" /></TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : orders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                      <ShoppingBag className="h-8 w-8 mx-auto mb-2 opacity-50" />
                      Tidak ada pesanan ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  orders.map(order => (
                    <Fragment key={order.id}>
                      <TableRow className="cursor-pointer hover:bg-gray-50" onClick={() => toggleExpand(order.id)}>
                        <TableCell>
                          {expandedId === order.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </TableCell>
                        <TableCell className="font-mono text-xs font-medium">{order.orderNumber}</TableCell>
                        <TableCell className="text-sm">{order.customer?.user?.name || '-'}</TableCell>
                        <TableCell className="text-sm">{order.merchant?.name || '-'}</TableCell>
                        <TableCell className="text-sm">{order.driver?.user?.name || <span className="text-muted-foreground">-</span>}</TableCell>
                        <TableCell className="text-sm font-semibold">{formatCurrency(order.total)}</TableCell>
                        <TableCell>{getStatusBadge(order.status)}</TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
                      </TableRow>
                      {expandedId === order.id && (
                        <TableRow key={`${order.id}-detail`} className="bg-gray-50/50">
                          <TableCell colSpan={8} className="p-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                              {/* Order Info */}
                              <div className="space-y-4">
                                <div>
                                  <h4 className="text-sm font-semibold mb-2">Detail Pesanan</h4>
                                  <div className="space-y-1.5 text-sm">
                                    <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span>{formatCurrency(order.subtotal)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Ongkos Kirim</span><span>{formatCurrency(order.deliveryFee)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Pajak</span><span>{formatCurrency(order.tax)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Biaya Layanan</span><span>{formatCurrency(order.serviceFee)}</span></div>
                                    {order.danaTalangan > 0 && (
                                      <div className="flex justify-between"><span className="text-muted-foreground">Dana Talangan</span><span>{formatCurrency(order.danaTalangan)}</span></div>
                                    )}
                                    <Separator />
                                    <div className="flex justify-between font-semibold"><span>Total</span><span className="text-orange-600">{formatCurrency(order.total)}</span></div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Pembayaran</span>
                                      <Badge variant="outline" className="text-xs">{order.paymentMethod}</Badge>
                                    </div>
                                    <div className="flex justify-between"><span className="text-muted-foreground">Status Bayar</span>
                                      <Badge variant={order.paymentStatus === 'PAID' ? 'default' : 'secondary'} className="text-xs">{order.paymentStatus}</Badge>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Komisi dan Biaya */}
                              <div className="space-y-4">
                                <div>
                                  <h4 className="text-sm font-semibold mb-2 flex items-center gap-1.5">
                                    <TrendingUp className="h-4 w-4 text-orange-600" />
                                    Komisi dan Biaya
                                  </h4>
                                  <div className="space-y-1.5 text-sm">
                                    <div className="flex justify-between items-center">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Bike className="h-3.5 w-3.5 text-emerald-500" />
                                        Pendapatan Driver
                                      </span>
                                      <span className="font-medium text-emerald-700">
                                        +{formatCurrency(order.deliveryFee)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center pl-5">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <ArrowDownRight className="h-3 w-3 text-red-400" />
                                        Fee Driver
                                        <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded font-medium">
                                          Rp {commission.driver_commission.toLocaleString('id-ID')}/transaksi
                                        </span>
                                      </span>
                                      <span className="font-medium text-red-600">
                                        -{formatCurrency(Math.min(commission.driver_commission, order.deliveryFee))}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center pl-5">
                                      <span className="text-emerald-600 font-medium">Bersih Driver</span>
                                      <span className="font-semibold text-emerald-700">
                                        {formatCurrency(order.deliveryFee - Math.min(commission.driver_commission, order.deliveryFee))}
                                      </span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between items-center">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Store className="h-3.5 w-3.5 text-purple-500" />
                                        Pendapatan Merchant
                                      </span>
                                      <span className="font-medium text-purple-700">
                                        +{formatCurrency(order.subtotal)}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center pl-5">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <ArrowDownRight className="h-3 w-3 text-red-400" />
                                        Fee Merchant
                                        <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded font-medium">
                                          Rp {commission.merchant_commission.toLocaleString('id-ID')}/transaksi
                                        </span>
                                      </span>
                                      <span className="font-medium text-red-600">
                                        -{formatCurrency(Math.min(commission.merchant_commission, order.subtotal))}
                                      </span>
                                    </div>
                                    <div className="flex justify-between items-center pl-5">
                                      <span className="text-purple-600 font-medium">Bersih Merchant</span>
                                      <span className="font-semibold text-purple-700">
                                        {formatCurrency(order.subtotal - Math.min(commission.merchant_commission, order.subtotal))}
                                      </span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between items-center">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Calculator className="h-3.5 w-3.5 text-amber-500" />
                                        Pajak
                                        <span className="text-[10px] bg-amber-50 text-amber-600 px-1.5 py-0.5 rounded font-medium">
                                          {commission.tax_rate}%
                                        </span>
                                      </span>
                                      <span className="font-medium text-amber-700">{formatCurrency(order.tax)}</span>
                                    </div>
                                    <div className="flex justify-between items-center">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <Receipt className="h-3.5 w-3.5 text-orange-500" />
                                        Biaya Layanan
                                        <span className="text-[10px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded font-medium">
                                          Rp {commission.service_fee_rate.toLocaleString('id-ID')}/transaksi
                                        </span>
                                      </span>
                                      <span className="font-medium text-orange-700">{formatCurrency(order.serviceFee)}</span>
                                    </div>
                                    <Separator />
                                    <div className="flex justify-between items-center font-semibold">
                                      <span className="text-muted-foreground flex items-center gap-1.5">
                                        <TrendingUp className="h-3.5 w-3.5 text-gray-500" />
                                        Total Pendapatan Platform
                                      </span>
                                      <span className="text-gray-900">
                                        {formatCurrency(
                                          Math.min(commission.driver_commission, order.deliveryFee) +
                                          Math.min(commission.merchant_commission, order.subtotal) +
                                          order.serviceFee
                                        )}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Addresses */}
                              <div className="space-y-4">
                                <div>
                                  <h4 className="text-sm font-semibold mb-2">Alamat</h4>
                                  <div className="space-y-3">
                                    <div className="flex gap-2">
                                      <div className="bg-orange-100 p-1.5 rounded mt-0.5"><MapPin className="h-3.5 w-3.5 text-orange-600" /></div>
                                      <div>
                                        <p className="text-xs font-medium text-orange-600">Penjemputan</p>
                                        <p className="text-sm">{order.pickupAddress}</p>
                                      </div>
                                    </div>
                                    <div className="flex gap-2">
                                      <div className="bg-emerald-100 p-1.5 rounded mt-0.5"><MapPin className="h-3.5 w-3.5 text-emerald-600" /></div>
                                      <div>
                                        <p className="text-xs font-medium text-emerald-600">Tujuan</p>
                                        <p className="text-sm">{order.destinationAddress}</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>

                                {order.notes && (
                                  <div>
                                    <h4 className="text-sm font-semibold mb-1">Catatan</h4>
                                    <p className="text-sm text-muted-foreground">{order.notes}</p>
                                  </div>
                                )}
                              </div>

                              {/* Items */}
                              {order.items && order.items.length > 0 && (
                                <div className="md:col-span-2">
                                  <h4 className="text-sm font-semibold mb-2">Item Pesanan</h4>
                                  <div className="border rounded-lg overflow-hidden">
                                    <Table>
                                      <TableHeader>
                                        <TableRow>
                                          <TableHead>Menu</TableHead>
                                          <TableHead className="text-center">Qty</TableHead>
                                          <TableHead className="text-right">Harga</TableHead>
                                          <TableHead className="text-right">Subtotal</TableHead>
                                        </TableRow>
                                      </TableHeader>
                                      <TableBody>
                                        {order.items.map(item => (
                                          <TableRow key={item.id}>
                                            <TableCell className="text-sm">
                                              <div>
                                                <p className="font-medium">{item.menuItem?.name || 'Item'}</p>
                                                {item.notes && <p className="text-xs text-muted-foreground">Catatan: {item.notes}</p>}
                                              </div>
                                            </TableCell>
                                            <TableCell className="text-center text-sm">{item.quantity}x</TableCell>
                                            <TableCell className="text-right text-sm">{formatCurrency(item.price)}</TableCell>
                                            <TableCell className="text-right text-sm font-medium">{formatCurrency(item.price * item.quantity)}</TableCell>
                                          </TableRow>
                                        ))}
                                      </TableBody>
                                    </Table>
                                  </div>
                                </div>
                              )}

                              {/* Timeline */}
                              <div className="md:col-span-2">
                                <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                                  <Clock className="h-4 w-4" /> Timeline Pesanan
                                </h4>
                                <div className="flex flex-wrap gap-2">
                                  {ORDER_STATUSES.filter(s => {
                                    const statusOrder = ['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP', 'DELIVERED', 'CANCELLED'];
                                    const currentIdx = statusOrder.indexOf(order.status);
                                    const thisIdx = statusOrder.indexOf(s.value);
                                    return order.status === 'CANCELLED'
                                      ? s.value === order.status || statusOrder.indexOf(s.value) < currentIdx
                                      : s.value !== 'CANCELLED' && thisIdx <= currentIdx;
                                  }).map((s, idx) => (
                                    <div key={s.value} className="flex items-center gap-1">
                                      {idx > 0 && <div className="w-4 h-0.5 bg-gray-300" />}
                                      <div className={`px-2 py-1 rounded text-xs font-medium ${s.color}`}>
                                        {s.label}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </TableCell>
                        </TableRow>
                      )}
                    </Fragment>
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
            Menampilkan {(page - 1) * ITEMS_PER_PAGE + 1}-{Math.min(page * ITEMS_PER_PAGE, total)} dari {total} pesanan
          </p>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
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
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

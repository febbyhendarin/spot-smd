'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatCurrency, formatDate } from '@/lib/utils';
import { ORDER_STATUSES } from '@/lib/constants';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Shield, AlertTriangle, XCircle, RefreshCw, TrendingDown, Eye, Ban, Search } from 'lucide-react';
import { toast } from 'sonner';

interface FraudOrder {
  id: string;
  orderNumber: string;
  status: string;
  total: number;
  subtotal: number;
  createdAt: string;
  customer: {
    id: string;
    user: { id: string; name: string; phone?: string };
  };
  merchant: {
    id: string;
    name: string;
  };
  notes?: string;
}

interface UserCancellation {
  userId: string;
  userName: string;
  userEmail: string;
  cancelledCount: number;
  totalOrders: number;
  cancelRate: number;
  lastCancelledAt: string;
}

type FilterType = 'all' | 'cancelled' | 'suspicious';

export function AdminFraud() {
  const [orders, setOrders] = useState<FraudOrder[]>([]);
  const [cancelledUsers, setCancelledUsers] = useState<UserCancellation[]>([]);
  const [suspiciousOrders, setSuspiciousOrders] = useState<FraudOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>('all');

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);

      // Fetch all orders - we'll need multiple pages potentially, but start with a large limit
      const [allOrdersRes, cancelledRes] = await Promise.all([
        api.get<{ orders: FraudOrder[]; pagination: { total: number } }>('/orders?limit=100'),
        api.get<{ orders: FraudOrder[]; pagination: { total: number } }>('/orders?status=CANCELLED&limit=50'),
      ]);

      const allOrders = allOrdersRes.orders;
      const cancelledOrders = cancelledRes.orders;

      // Calculate average order total to find unusual amounts
      const completedOrders = allOrders.filter(o => o.status === 'DELIVERED');
      const avgTotal = completedOrders.length > 0
        ? completedOrders.reduce((sum, o) => sum + o.total, 0) / completedOrders.length
        : 0;
      const highThreshold = avgTotal * 3; // 3x average is considered suspicious

      // Find suspicious orders (unusually high amounts or many cancellations)
      const suspicious = allOrders.filter(o => {
        if (o.status === 'DELIVERED' && avgTotal > 0 && o.total > highThreshold) return true;
        return false;
      });

      // Count cancellations per user
      const userCancelMap = new Map<string, { userId: string; userName: string; userEmail: string; cancelledCount: number; totalOrders: number; lastCancelledAt: string }>();

      for (const order of allOrders) {
        const uid = order.customer?.id;
        if (!uid) continue;
        const existing = userCancelMap.get(uid) || {
          userId: uid,
          userName: order.customer.user?.name || 'Unknown',
          userEmail: '',
          cancelledCount: 0,
          totalOrders: 0,
          lastCancelledAt: '',
        };
        existing.totalOrders++;
        if (order.status === 'CANCELLED') {
          existing.cancelledCount++;
          if (!existing.lastCancelledAt || new Date(order.createdAt) > new Date(existing.lastCancelledAt)) {
            existing.lastCancelledAt = order.createdAt;
          }
        }
        userCancelMap.set(uid, existing);
      }

      // Only show users with 2+ cancellations
      const frequentCancellers: UserCancellation[] = [];
      for (const [, val] of userCancelMap) {
        if (val.cancelledCount >= 2 && val.totalOrders >= 3) {
          frequentCancellers.push({
            ...val,
            cancelRate: val.cancelledCount / val.totalOrders,
          });
        }
      }
      frequentCancellers.sort((a, b) => b.cancelRate - a.cancelRate);

      setOrders(allOrders);
      setCancelledUsers(frequentCancellers);
      setSuspiciousOrders(suspicious);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data fraud');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const getFraudLevel = (cancelRate: number) => {
    if (cancelRate >= 0.7) return { label: 'Tinggi', color: 'bg-red-100 text-red-800 border-red-200' };
    if (cancelRate >= 0.4) return { label: 'Sedang', color: 'bg-orange-100 text-orange-800 border-orange-200' };
    return { label: 'Rendah', color: 'bg-yellow-100 text-yellow-800 border-yellow-200' };
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Fraud & Log Aktivitas</h1>
        <div className="flex gap-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-9 w-32" />)}</div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}><CardContent className="p-6"><Skeleton className="h-4 w-24 mb-2" /><Skeleton className="h-8 w-12" /></CardContent></Card>
          ))}
        </div>
        <Card><CardContent className="p-6">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full mb-2" />)}</CardContent></Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold">Fraud & Log Aktivitas</h1>
          <p className="text-sm text-muted-foreground mt-1">Deteksi aktivitas mencurigakan dan pola pembatalan</p>
        </div>
        <Button variant="outline" size="sm" onClick={fetchData}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="border-red-100">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-red-50 p-2 rounded-lg"><XCircle className="h-5 w-5 text-red-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Pesanan Dibatalkan</p>
              <p className="text-xl font-bold text-red-600">{orders.filter(o => o.status === 'CANCELLED').length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-orange-100">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-orange-50 p-2 rounded-lg"><AlertTriangle className="h-5 w-5 text-orange-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">User Sering Batalkan</p>
              <p className="text-xl font-bold text-orange-600">{cancelledUsers.length}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="border-amber-100">
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-amber-50 p-2 rounded-lg"><TrendingDown className="h-5 w-5 text-amber-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Jumlah Unik</p>
              <p className="text-xl font-bold text-amber-600">{suspiciousOrders.length}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
        {([
          ['all', 'Semua Aktivitas', Shield],
          ['cancelled', 'Pesanan Dibatalkan', XCircle],
          ['suspicious', 'Aktivitas Mencurigakan', AlertTriangle],
        ] as const).map(([val, label, Icon]) => (
          <Button
            key={val}
            variant={filter === val ? 'default' : 'ghost'}
            size="sm"
            className="text-xs h-8"
            onClick={() => setFilter(val)}
          >
            <Icon className="h-3.5 w-3.5 mr-1" />
            {label}
          </Button>
        ))}
      </div>

      {/* Content based on filter */}
      {filter === 'all' || filter === 'suspicious' ? (
        <div className="space-y-6">
          {/* Users with many cancellations */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg flex items-center gap-2">
                <Ban className="h-5 w-5 text-orange-500" />
                User dengan Banyak Pembatalan
              </CardTitle>
              <CardDescription>Users dengan rasio pembatalan ≥ 40% (minimal 2 pembatalan dari 3 pesanan)</CardDescription>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead className="text-center">Total Pesanan</TableHead>
                      <TableHead className="text-center">Dibatalkan</TableHead>
                      <TableHead className="text-center">Rasio Batal</TableHead>
                      <TableHead className="text-center">Level Risiko</TableHead>
                      <TableHead>Pembatalan Terakhir</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {cancelledUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                          <Shield className="h-8 w-8 mx-auto mb-2 text-emerald-400" />
                          Tidak ada user yang terdeteksi
                        </TableCell>
                      </TableRow>
                    ) : (
                      cancelledUsers.map(user => {
                        const level = getFraudLevel(user.cancelRate);
                        return (
                          <TableRow key={user.userId}>
                            <TableCell>
                              <div>
                                <p className="font-medium text-sm">{user.userName}</p>
                              </div>
                            </TableCell>
                            <TableCell className="text-center text-sm">{user.totalOrders}</TableCell>
                            <TableCell className="text-center text-sm text-red-600 font-medium">{user.cancelledCount}</TableCell>
                            <TableCell className="text-center">
                              <div className="flex items-center justify-center gap-2">
                                <div className="w-16 h-2 bg-gray-100 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-red-500 rounded-full"
                                    style={{ width: `${Math.min(user.cancelRate * 100, 100)}%` }}
                                  />
                                </div>
                                <span className="text-xs font-medium">{(user.cancelRate * 100).toFixed(0)}%</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-center">
                              <Badge variant="outline" className={`${level.color} text-xs`}>{level.label}</Badge>
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground">{formatDate(user.lastCancelledAt)}</TableCell>
                          </TableRow>
                        );
                      })
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Unusual amounts */}
          {suspiciousOrders.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-amber-500" />
                  Pesanan dengan Jumlah Unik
                </CardTitle>
                <CardDescription>Pesanan dengan nilai jauh di atas rata-rata</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Order #</TableHead>
                        <TableHead>Pelanggan</TableHead>
                        <TableHead>Merchant</TableHead>
                        <TableHead className="text-right">Total</TableHead>
                        <TableHead>Tanggal</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {suspiciousOrders.map(order => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-xs">{order.orderNumber}</TableCell>
                          <TableCell className="text-sm">{order.customer?.user?.name || '-'}</TableCell>
                          <TableCell className="text-sm">{order.merchant?.name || '-'}</TableCell>
                          <TableCell className="text-right font-semibold text-amber-600">{formatCurrency(order.total)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground">{formatDate(order.createdAt)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      ) : null}

      {/* Cancelled Orders Table (shown when filter is 'all' or 'cancelled') */}
      {(filter === 'all' || filter === 'cancelled') && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <XCircle className="h-5 w-5 text-red-500" />
              Riwayat Pesanan Dibatalkan
            </CardTitle>
            <CardDescription>Daftar pesanan yang dibatalkan oleh pelanggan atau merchant</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Order #</TableHead>
                    <TableHead>Pelanggan</TableHead>
                    <TableHead>Merchant</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead>Tanggal</TableHead>
                    <TableHead>Catatan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {orders.filter(o => o.status === 'CANCELLED').length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Tidak ada pesanan yang dibatalkan
                      </TableCell>
                    </TableRow>
                  ) : (
                    orders
                      .filter(o => o.status === 'CANCELLED')
                      .map(order => (
                        <TableRow key={order.id}>
                          <TableCell className="font-mono text-xs">{order.orderNumber}</TableCell>
                          <TableCell className="text-sm">{order.customer?.user?.name || '-'}</TableCell>
                          <TableCell className="text-sm">{order.merchant?.name || '-'}</TableCell>
                          <TableCell className="text-right text-sm">{formatCurrency(order.total)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">{formatDate(order.createdAt)}</TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-48 truncate">{order.notes || '-'}</TableCell>
                        </TableRow>
                      ))
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';
import { formatDate } from '@/lib/utils';
import type { UserRole } from '@/lib/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Search, Users, Store, Bike, Eye, Ban, CheckCircle, ChevronLeft, ChevronRight, RefreshCw, MapPin, Filter } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { toast } from 'sonner';

interface ZoneCityInfo {
  id: string;
  name: string;
}

interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
  customer?: { id: string; zoneCity?: ZoneCityInfo | null } | null;
  merchant?: { id: string; name: string; rating: number; totalOrders: number; zoneCity?: ZoneCityInfo | null } | null;
  driver?: { id: string; vehicleType: string; isOnline: boolean; totalOrders: number; zoneCity?: ZoneCityInfo | null } | null;
  wallet?: { balance: number } | null;
}

interface UsersResponse {
  users: UserRecord[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

const ROLES: { value: string; label: string }[] = [
  { value: '', label: 'Semua' },
  { value: 'CUSTOMER', label: 'Customer' },
  { value: 'MERCHANT', label: 'Merchant' },
  { value: 'DRIVER', label: 'Driver' },
];

interface ZoneOption {
  id: string;
  name: string;
}

const ITEMS_PER_PAGE = 10;

export function AdminUsers() {
  const [users, setUsers] = useState<UserRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState('');
  const [search, setSearch] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(1);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [stats, setStats] = useState<{ customers: number; merchants: number; drivers: number; total: number } | null>(null);
  const [zones, setZones] = useState<ZoneOption[]>([]);
  const [zoneFilter, setZoneFilter] = useState('');

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      let query = `/admin/users?page=${page}&limit=${ITEMS_PER_PAGE}`;
      if (role) query += `&role=${role}`;
      if (search) query += `&search=${encodeURIComponent(search)}`;
      if (zoneFilter) query += `&zoneCityId=${zoneFilter}`;
      const result = await api.get<UsersResponse>(query);
      setUsers(result.users);
      setTotal(result.pagination.total);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal memuat data user');
    } finally {
      setLoading(false);
    }
  }, [page, role, search, zoneFilter]);

  const fetchZones = useCallback(async () => {
    try {
      const result = await api.get<ZoneOption[]>('/zones');
      setZones(result);
    } catch {
      // silently fail
    }
  }, []);

  const fetchStats = useCallback(async () => {
    try {
      const [allRes, custRes, merchRes, drivRes] = await Promise.all([
        api.get<UsersResponse>('/admin/users?limit=1'),
        api.get<UsersResponse>('/admin/users?role=CUSTOMER&limit=1'),
        api.get<UsersResponse>('/admin/users?role=MERCHANT&limit=1'),
        api.get<UsersResponse>('/admin/users?role=DRIVER&limit=1'),
      ]);
      setStats({
        total: allRes.pagination.total,
        customers: custRes.pagination.total,
        merchants: merchRes.pagination.total,
        drivers: drivRes.pagination.total,
      });
    } catch {
      // silently fail stats
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  useEffect(() => {
    fetchZones();
  }, [fetchZones]);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  };

  const handleToggleActive = async (userId: string, isActive: boolean) => {
    setTogglingId(userId);
    try {
      await api.put('/admin/users', { userId, isActive });
      toast.success(`User ${isActive ? 'diaktifkan' : 'ditangguhkan'}`);
      fetchUsers();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Gagal mengubah status');
    } finally {
      setTogglingId(null);
    }
  };

  const totalPages = Math.ceil(total / ITEMS_PER_PAGE);

  const roleBadgeClass: Record<string, string> = {
    CUSTOMER: 'bg-orange-100 text-orange-800',
    MERCHANT: 'bg-purple-100 text-purple-800',
    DRIVER: 'bg-emerald-100 text-emerald-800',
    ADMIN: 'bg-red-100 text-red-800',
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <h1 className="text-2xl font-bold">Kelola User</h1>
        <Button variant="outline" size="sm" onClick={() => { fetchUsers(); fetchStats(); }}>
          <RefreshCw className="h-4 w-4 mr-1" /> Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-orange-50 p-2 rounded-lg"><Users className="h-5 w-5 text-orange-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Total</p>
              <p className="text-xl font-bold">{stats?.total ?? '-'}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-orange-50 p-2 rounded-lg"><Users className="h-5 w-5 text-orange-500" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Customer</p>
              <p className="text-xl font-bold">{stats?.customers ?? '-'}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-purple-50 p-2 rounded-lg"><Store className="h-5 w-5 text-purple-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Merchant</p>
              <p className="text-xl font-bold">{stats?.merchants ?? '-'}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-3">
            <div className="bg-emerald-50 p-2 rounded-lg"><Bike className="h-5 w-5 text-emerald-600" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Driver</p>
              <p className="text-xl font-bold">{stats?.drivers ?? '-'}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            {/* Role Tabs */}
            <div className="flex gap-1 bg-gray-100 p-1 rounded-lg">
              {ROLES.map(r => (
                <Button
                  key={r.value}
                  variant={role === r.value ? 'default' : 'ghost'}
                  size="sm"
                  className="text-xs h-8"
                  onClick={() => { setRole(r.value); setPage(1); }}
                >
                  {r.label}
                </Button>
              ))}
            </div>
            {/* Search */}
            <form onSubmit={handleSearch} className="flex gap-2 flex-1 max-w-md">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Cari nama, email, atau telepon..."
                  value={searchInput}
                  onChange={e => setSearchInput(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Button type="submit" size="sm">Cari</Button>
            </form>
            {/* Kota Filter */}
            <Select value={zoneFilter} onValueChange={(v) => { setZoneFilter(v === '__all__' ? '' : v); setPage(1); }}>
              <SelectTrigger className="w-[160px] h-9">
                <Filter className="h-3.5 w-3.5 mr-1 text-muted-foreground" />
                <SelectValue placeholder="Semua Kota" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__all__">Semua Kota</SelectItem>
                {zones.map(z => (
                  <SelectItem key={z.id} value={z.id}>{z.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Users Table */}
      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Kota</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Bergabung</TableHead>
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
                ) : users.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      Tidak ada user ditemukan
                    </TableCell>
                  </TableRow>
                ) : (
                  users.map(user => (
                    <TableRow key={user.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium text-sm">{user.name}</p>
                          {user.phone && <p className="text-xs text-muted-foreground">{user.phone}</p>}
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">{user.email}</TableCell>
                      <TableCell>
                        <Badge className={`${roleBadgeClass[user.role] || 'bg-gray-100 text-gray-800'} border-0 text-xs`}>
                          {user.role}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {(user.customer?.zoneCity?.name || user.merchant?.zoneCity?.name || user.driver?.zoneCity?.name) ? (
                          <Badge variant="outline" className="gap-1 text-xs bg-orange-50 border-orange-200 text-orange-700">
                            <MapPin className="h-3 w-3" />
                            {user.customer?.zoneCity?.name || user.merchant?.zoneCity?.name || user.driver?.zoneCity?.name}
                          </Badge>
                        ) : (
                          <span className="text-xs text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={user.isActive ? 'default' : 'destructive'} className="text-xs">
                          {user.isActive ? 'Aktif' : 'Ditangguhkan'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{formatDate(user.createdAt)}</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-end gap-1">
                          {user.merchant && (
                            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => toast.info(`Merchant: ${user.merchant?.name}\nRating: ${user.merchant?.rating}\nTotal Orders: ${user.merchant?.totalOrders}`)}>
                              <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                            </Button>
                          )}
                          {user.driver && (
                            <Button variant="ghost" size="sm" className="h-8 text-xs" onClick={() => toast.info(`Driver: ${user.driver.vehicleType}\nKota: ${user.driver.zoneCity?.name || '-'}\nOnline: ${user.driver.isOnline ? 'Ya' : 'Tidak'}\nTotal Deliveries: ${user.driver.totalOrders}`)}>
                              <Eye className="h-3.5 w-3.5 mr-1" /> Detail
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            className={`h-8 text-xs ${user.isActive ? 'text-red-600 hover:text-red-700' : 'text-emerald-600 hover:text-emerald-700'}`}
                            onClick={() => handleToggleActive(user.id, !user.isActive)}
                            disabled={togglingId === user.id}
                          >
                            {togglingId === user.id ? (
                              <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                            ) : user.isActive ? (
                              <><Ban className="h-3.5 w-3.5 mr-1" /> Tangguhkan</>
                            ) : (
                              <><CheckCircle className="h-3.5 w-3.5 mr-1" /> Aktifkan</>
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
            Menampilkan {(page - 1) * ITEMS_PER_PAGE + 1}-{Math.min(page * ITEMS_PER_PAGE, total)} dari {total} user
          </p>
          <div className="flex gap-1">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(p => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="flex gap-1">
              {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                let pageNum: number;
                if (totalPages <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= totalPages - 2) {
                  pageNum = totalPages - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                return (
                  <Button key={pageNum} variant={page === pageNum ? 'default' : 'outline'} size="sm" className="w-8 h-8 p-0" onClick={() => setPage(pageNum)}>
                    {pageNum}
                  </Button>
                );
              })}
            </div>
            <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage(p => p + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

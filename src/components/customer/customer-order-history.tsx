'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import type { Order, OrderStatus } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import { ArrowLeft, ChevronRight, Clock, Package } from 'lucide-react';
import { toast } from 'sonner';

function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(amount);
}

type FilterTab = 'all' | 'active' | 'completed' | 'cancelled';

const FILTER_TABS: { value: FilterTab; label: string }[] = [
  { value: 'all', label: 'Semua' },
  { value: 'active', label: 'Aktif' },
  { value: 'completed', label: 'Selesai' },
  { value: 'cancelled', label: 'Dibatalkan' },
];

function filterOrder(order: Order, filter: FilterTab): boolean {
  switch (filter) {
    case 'active':
      return ['PENDING', 'ACCEPTED_MERCHANT', 'PREPARING', 'READY', 'PICKED_UP'].includes(order.status);
    case 'completed':
      return order.status === 'DELIVERED';
    case 'cancelled':
      return order.status === 'CANCELLED';
    default:
      return true;
  }
}

function getStatusBadge(status: OrderStatus) {
  const found = ORDER_STATUSES.find(s => s.value === status);
  if (!found) return <Badge variant="secondary">{status}</Badge>;
  return <Badge className={found.color}>{found.label}</Badge>;
}

function formatDate(dateStr: string): string {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return `Hari ini, ${date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}`;
  } else if (diffDays === 1) {
    return 'Kemarin';
  } else if (diffDays < 7) {
    return `${diffDays} hari lalu`;
  }
  return date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function CustomerOrderHistory() {
  const { navigate, setSelectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');

  useEffect(() => {
    async function fetchOrders() {
      setLoading(true);
      try {
        const data = await api.get<{ orders: Order[] }>('/orders?role=customer');
        setOrders(data.orders || []);
      } catch {
        toast.error('Gagal memuat pesanan');
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, []);

  const filteredOrders = orders.filter(o => filterOrder(o, activeFilter));

  const handleOrderClick = (order: Order) => {
    setSelectedOrderId(order.id);
    navigate('customer-order-tracking');
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Riwayat Pesanan</h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        {FILTER_TABS.map(tab => (
          <Button
            key={tab.value}
            variant={activeFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            className="flex-shrink-0"
            onClick={() => setActiveFilter(tab.value)}
          >
            {tab.label}
            {tab.value === 'all' && orders.length > 0 && (
              <Badge variant="secondary" className="ml-1.5 h-5 px-1.5 text-xs">{orders.length}</Badge>
            )}
          </Button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-[100px] rounded-xl" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">📦</div>
          <h3 className="text-lg font-semibold text-gray-700">
            {activeFilter === 'all' ? 'Belum ada pesanan' : `Tidak ada pesanan ${FILTER_TABS.find(t => t.value === activeFilter)?.label.toLowerCase()}`}
          </h3>
          <p className="text-gray-500 mt-1 text-sm">
            Pesanan Anda akan muncul di sini
          </p>
          {activeFilter !== 'all' && (
            <Button
              variant="link"
              className="text-blue-600 mt-2"
              onClick={() => setActiveFilter('all')}
            >
              Lihat semua pesanan
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => (
            <Card
              key={order.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleOrderClick(order)}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-bold text-gray-900">#{order.orderNumber}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-sm text-gray-600 truncate">{order.merchant?.name || 'Merchant'}</p>
                    <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                      <span className="flex items-center gap-1">
                        <Package className="h-3 w-3" />
                        {order.items?.length || 0} menu
                      </span>
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        {formatDate(order.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-blue-600 mt-1">{formatCurrency(order.total)}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400 self-center flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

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
import { getWhatsAppUrl } from '@/lib/utils';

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
    <div className="max-w-4xl mx-auto px-3 sm:px-4 py-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <Button variant="ghost" size="icon" className="min-h-11 min-w-11" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-lg sm:text-xl font-bold">Riwayat Pesanan</h1>
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1 scrollbar-none">
        {FILTER_TABS.map(tab => (
          <Button
            key={tab.value}
            variant={activeFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            className="flex-shrink-0 min-h-9 text-sm"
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
              className="text-orange-600 mt-2"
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
              className="hover:shadow-md transition-shadow cursor-pointer active:scale-[0.99] transition-transform"
              onClick={() => handleOrderClick(order)}
            >
              <CardContent className="p-3 sm:p-4">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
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
                    <p className="text-sm font-bold text-orange-600 mt-1">{formatCurrency(order.total)}</p>
                  </div>
                  <div className="flex items-center gap-1 self-center flex-shrink-0">
                    {!['DELIVERED', 'CANCELLED'].includes(order.status) && order.merchant?.user?.phone && (
                      <a
                        href={getWhatsAppUrl(order.merchant.user.phone, `Halo, saya customer dari pesanan #${order.orderNumber}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-full bg-green-50 hover:bg-green-100 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                        title="WhatsApp Merchant"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-green-600"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      </a>
                    )}
                    {!['DELIVERED', 'CANCELLED'].includes(order.status) && order.driver?.user?.phone && (
                      <a
                        href={getWhatsAppUrl(order.driver.user.phone, `Halo driver, saya customer dari pesanan #${order.orderNumber}`)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="p-2 rounded-full bg-emerald-50 hover:bg-emerald-100 transition-colors"
                        onClick={(e) => e.stopPropagation()}
                        title="WhatsApp Driver"
                      >
                        <svg viewBox="0 0 24 24" className="w-5 h-5 fill-emerald-600"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                      </a>
                    )}
                    <ChevronRight className="h-5 w-5 text-gray-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

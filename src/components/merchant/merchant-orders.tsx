'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import { ORDER_STATUSES } from '@/lib/constants';
import type { Order, OrderStatus } from '@/lib/types';
import { getWhatsAppUrl } from '@/lib/utils';
import { toast } from 'sonner';
import {
  ShoppingBag,
  CheckCircle,
  XCircle,
  ChefHat,
  PackageCheck,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  MapPin,
  Bike,
  Phone,
  User as UserIcon,
} from 'lucide-react';

const formatRp = (n: number) =>
  new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', minimumFractionDigits: 0 }).format(n);

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });

import type { Order, OrderStatus } from '@/lib/types';

const filterTabs = [
  { value: 'all', label: 'Semua' },
  { value: 'PENDING', label: 'Baru' },
  { value: 'ACCEPTED_MERCHANT,PREPARING', label: 'Diproses' },
  { value: 'READY', label: 'Siap' },
  { value: 'DELIVERED', label: 'Selesai' },
] as const;

const getStatusBadge = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.color : 'bg-gray-100 text-gray-800';
};

const getStatusLabel = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.label : status;
};

export function MerchantOrders() {
  const { navigate, setSelectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  const fetchOrders = useCallback(async () => {
    try {
      const data = await api.get<{ orders: Order[] }>('/orders?limit=50');
      setOrders(data.orders || []);
    } catch {
      // silently fail on auto-refresh
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchOrders();
    // Auto-refresh every 5 seconds
    intervalRef.current = setInterval(fetchOrders, 5000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [fetchOrders]);

  const updateStatus = async (orderId: string, status: string) => {
    setUpdatingId(orderId);
    try {
      await api.post(`/orders/${orderId}/status`, { status });
      toast.success(`Status pesanan diperbarui ke ${getStatusLabel(status)}`);
      await fetchOrders();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Gagal memperbarui status';
      toast.error(message);
    } finally {
      setUpdatingId(null);
    }
  };

  const openChat = (orderId: string) => {
    setSelectedOrderId(orderId);
    navigate('merchant-chat');
  };

  const filteredOrders = orders.filter((order) => {
    if (activeFilter === 'all') return true;
    if (activeFilter.includes(',')) {
      return activeFilter.split(',').includes(order.status);
    }
    return order.status === activeFilter;
  });

  // Counts per tab
  const getCount = (filter: string) => {
    if (filter === 'all') return orders.length;
    if (filter.includes(',')) {
      return orders.filter((o) => filter.split(',').includes(o.status)).length;
    }
    return orders.filter((o) => o.status === filter).length;
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Pesanan</h1>
        <div className="flex gap-2">
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} className="h-9 w-20" />
          ))}
        </div>
        {[...Array(3)].map((_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold">Pesanan</h1>

      {/* Filter Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {filterTabs.map((tab) => (
          <Button
            key={tab.value}
            variant={activeFilter === tab.value ? 'default' : 'outline'}
            size="sm"
            className="shrink-0"
            onClick={() => setActiveFilter(tab.value)}
          >
            {tab.label}
            <Badge
              variant={activeFilter === tab.value ? 'secondary' : 'outline'}
              className="ml-1.5 text-[10px] h-5 min-w-5 px-1.5"
            >
              {getCount(tab.value)}
            </Badge>
          </Button>
        ))}
      </div>

      {/* Orders List */}
      {filteredOrders.length === 0 ? (
        <Card>
          <CardContent className="py-16 text-center">
            <ShoppingBag className="h-12 w-12 mx-auto text-muted-foreground/40 mb-3" />
            <p className="text-muted-foreground">Tidak ada pesanan</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filteredOrders.map((order) => {
            const isExpanded = expandedId === order.id;
            const isUpdating = updatingId === order.id;
            const isPending = order.status === 'PENDING';
            const isAccepted = order.status === 'ACCEPTED_MERCHANT';
            const isPreparing = order.status === 'PREPARING';
            const isActive = !['DELIVERED', 'CANCELLED'].includes(order.status);

            return (
              <Card key={order.id} className={`overflow-hidden transition-all ${isPending ? 'border-yellow-300 bg-yellow-50/30' : ''}`}>
                {/* Order Header */}
                <div
                  className="p-4 cursor-pointer hover:bg-gray-50/50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : order.id)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`h-10 w-10 rounded-full flex items-center justify-center shrink-0 ${isPending ? 'bg-yellow-100' : 'bg-blue-50'}`}>
                        {isPending ? (
                          <Clock className="h-5 w-5 text-yellow-600" />
                        ) : (
                          <ShoppingBag className="h-5 w-5 text-blue-600" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-semibold text-sm">#{order.orderNumber.slice(-8)}</p>
                          <Badge variant="secondary" className={`text-[10px] ${getStatusBadge(order.status)}`}>
                            {getStatusLabel(order.status)}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {order.customer?.user?.name || 'Customer'} · {formatTime(order.createdAt)} · {formatDate(order.createdAt)}
                        </p>
                        {/* Compact driver status on header */}
                        {isActive && (
                          <div className="flex items-center gap-1 mt-1">
                            {order.driver && order.driver.user ? (
                              <>
                                <Bike className="h-3 w-3 text-blue-500" />
                                <span className="text-[11px] text-blue-600 font-medium">{order.driver.user.name}</span>
                              </>
                            ) : (
                              <>
                                <Clock className="h-3 w-3 text-orange-400" />
                                <span className="text-[11px] text-orange-500">Menunggu driver</span>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <p className="font-bold text-sm">{formatRp(order.total)}</p>
                      <Button variant="ghost" size="icon" className="h-7 w-7">
                        {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="border-t px-4 py-3 space-y-3 bg-gray-50/50">
                    {/* Items */}
                    <div>
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Item Pesanan</p>
                      <div className="space-y-1.5">
                        {order.items?.map((item) => (
                          <div key={item.id} className="flex justify-between text-sm">
                            <div className="min-w-0">
                              <span className="font-medium">{item.menuItem?.name || 'Menu Item'}</span>
                              <span className="text-muted-foreground"> x{item.quantity}</span>
                              {item.notes && (
                                <p className="text-xs text-muted-foreground italic truncate">Catatan: {item.notes}</p>
                              )}
                            </div>
                            <span className="shrink-0 ml-2">{formatRp(item.price * item.quantity)}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Price Breakdown */}
                    <div className="border-t pt-2 space-y-1 text-sm">
                      <div className="flex justify-between text-muted-foreground">
                        <span>Subtotal</span>
                        <span>{formatRp(order.subtotal)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Ongkos Kirim</span>
                        <span>{formatRp(order.deliveryFee)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Pajak</span>
                        <span>{formatRp(order.tax)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span>Biaya Layanan</span>
                        <span>{formatRp(order.serviceFee)}</span>
                      </div>
                      {order.danaTalangan > 0 && (
                        <div className="flex justify-between text-muted-foreground">
                          <span>Dana Talangan</span>
                          <span>{formatRp(order.danaTalangan)}</span>
                        </div>
                      )}
                      <div className="flex justify-between font-bold border-t pt-1">
                        <span>Total</span>
                        <span>{formatRp(order.total)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground text-xs">
                        <span>Pembayaran</span>
                        <span>{order.paymentMethod === 'WALLET' ? 'Wallet' : 'Cash'}</span>
                      </div>
                    </div>

                    {/* Customer Info */}
                    {order.customer && (
                      <div className="border-t pt-2 space-y-1">
                        <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Info Customer</p>
                        <div className="flex items-center gap-3 bg-blue-50 rounded-lg p-3">
                          <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <UserIcon className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-blue-900">
                              {order.customer.user?.name || 'Customer'}
                            </p>
                            {order.customer.user?.phone ? (
                              <a
                                href={`tel:${order.customer.user.phone}`}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 mt-0.5 font-medium"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="h-3 w-3" />
                                {order.customer.user.phone}
                              </a>
                            ) : (
                              <p className="text-xs text-blue-400 mt-0.5 italic">No. WhatsApp belum diatur</p>
                            )}
                          </div>
                          {isActive && order.customer.user?.phone && (
                            <a
                              href={getWhatsAppUrl(order.customer.user.phone, `Halo, terkait pesanan #${order.orderNumber.slice(-8)} di toko kami`)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button size="sm" className="bg-green-600 hover:bg-green-700 text-white gap-1.5 text-xs shrink-0">
                                <svg viewBox="0 0 24 24" className="w-3.5 h-3.5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                WhatsApp
                              </Button>
                            </a>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Driver Status */}
                    <div className="border-t pt-2 space-y-1">
                      <p className="text-xs font-semibold text-muted-foreground uppercase mb-2">Status Driver</p>
                      {order.driver && order.driver.user ? (
                        <div className="flex items-center gap-3 bg-blue-50 rounded-lg p-3">
                          <div className="h-9 w-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                            <Bike className="h-4 w-4 text-blue-600" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-semibold text-sm text-blue-900">
                              {order.driver.user.name}
                            </p>
                            <div className="flex items-center gap-3 mt-0.5 text-xs text-blue-700">
                              {order.driver.vehiclePlate && (
                                <span className="flex items-center gap-1">
                                  <span className="font-medium">{order.driver.vehiclePlate}</span>
                                </span>
                              )}
                              {order.driver.vehicleType && (
                                <span className="capitalize">{order.driver.vehicleType === 'motorcycle' ? 'Motor' : order.driver.vehicleType}</span>
                              )}
                            </div>
                            {order.driver.user.phone && (
                              <a
                                href={`tel:${order.driver.user.phone}`}
                                className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-800 mt-1 font-medium"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <Phone className="h-3 w-3" />
                                {order.driver.user.phone}
                              </a>
                            )}
                            {isActive && order.driver.user.phone && (
                              <a
                                href={getWhatsAppUrl(order.driver.user.phone, `Halo driver, terkait pesanan #${order.orderNumber.slice(-8)}`)}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className="inline-flex items-center gap-1 text-xs text-green-600 hover:text-green-800 mt-0.5 font-medium"
                              >
                                <svg viewBox="0 0 24 24" className="w-3 h-3 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                                WhatsApp Driver
                              </a>
                            )}
                          </div>
                          <Badge variant="secondary" className="bg-green-100 text-green-800 text-[10px] shrink-0">
                            Driver Aktif
                          </Badge>
                        </div>
                      ) : (
                        <div className="flex items-center gap-3 bg-orange-50 rounded-lg p-3">
                          <div className="h-9 w-9 rounded-full bg-orange-100 flex items-center justify-center shrink-0">
                            <Clock className="h-4 w-4 text-orange-500" />
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-orange-800">
                              Menunggu Driver
                            </p>
                            <p className="text-xs text-orange-600 mt-0.5">
                              Pesanan belum memiliki driver
                            </p>
                          </div>
                          <Badge variant="secondary" className="bg-orange-100 text-orange-800 text-[10px] shrink-0">
                            Belum Ada Driver
                          </Badge>
                        </div>
                      )}
                    </div>

                    {/* Delivery Info */}
                    <div className="border-t pt-2 text-xs text-muted-foreground space-y-1">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="h-3 w-3 mt-0.5 shrink-0" />
                        <span>{order.destinationAddress}</span>
                      </div>
                      {order.notes && (
                        <div>
                          <span className="font-medium">Catatan:</span> {order.notes}
                        </div>
                      )}
                    </div>

                    {/* Action Buttons */}
                    {isActive && (
                      <div className="border-t pt-3 flex flex-wrap gap-2">
                        {isPending && (
                          <>
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700"
                              onClick={() => updateStatus(order.id, 'ACCEPTED_MERCHANT')}
                              disabled={isUpdating}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              {isUpdating ? 'Memproses...' : 'Terima Pesanan'}
                            </Button>
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => updateStatus(order.id, 'CANCELLED')}
                              disabled={isUpdating}
                            >
                              <XCircle className="h-4 w-4 mr-1" />
                              Tolak
                            </Button>
                          </>
                        )}
                        {isAccepted && (
                          <Button
                            size="sm"
                            className="bg-blue-600 hover:bg-blue-700"
                            onClick={() => updateStatus(order.id, 'PREPARING')}
                            disabled={isUpdating}
                          >
                            <ChefHat className="h-4 w-4 mr-1" />
                            {isUpdating ? 'Memproses...' : 'Mulai Persiapan'}
                          </Button>
                        )}
                        {isPreparing && (
                          <Button
                            size="sm"
                            className="bg-emerald-600 hover:bg-emerald-700"
                            onClick={() => updateStatus(order.id, 'READY')}
                            disabled={isUpdating}
                          >
                            <PackageCheck className="h-4 w-4 mr-1" />
                            {isUpdating ? 'Memproses...' : 'Pesanan Siap'}
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openChat(order.id)}
                        >
                          <MessageCircle className="h-4 w-4 mr-1" />
                          Chat
                        </Button>
                        {isActive && order.driver && order.driver.user && order.driver.user.phone && (
                          <a
                            href={getWhatsAppUrl(order.driver.user.phone, `Halo driver, terkait pesanan #${order.orderNumber.slice(-8)}`)}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Button
                              size="sm"
                              className="bg-green-600 hover:bg-green-700 text-white gap-1.5"
                            >
                              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/></svg>
                              WA Driver
                            </Button>
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

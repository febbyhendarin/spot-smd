'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import type { Order, ChatMessage } from '@/lib/types';
import {
  MessageCircle,
  Send,
  ArrowLeft,
  Store,
  Package,
  Clock,
  ChevronRight,
} from 'lucide-react';

interface OrdersResponse {
  orders: Order[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}

interface ChatMessagesResponse {
  messages: ChatMessage[];
}

interface SenderInfo {
  id: string;
  name: string;
  role: string;
  avatar?: string;
}

// Extend ChatMessage to include sender info from API
interface ChatMessageWithSender extends ChatMessage {
  sender: SenderInfo;
}

const statusLabels: Record<string, string> = {
  PENDING: 'Menunggu',
  ACCEPTED_MERCHANT: 'Diterima',
  PREPARING: 'Disiapkan',
  READY: 'Siap',
  PICKED_UP: 'Diantar',
  DELIVERED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const roleColors: Record<string, string> = {
  CUSTOMER: 'bg-blue-100 text-blue-700',
  MERCHANT: 'bg-orange-100 text-orange-700',
  DRIVER: 'bg-green-100 text-green-700',
  ADMIN: 'bg-purple-100 text-purple-700',
};

const getInitials = (name: string) =>
  name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

const formatTime = (dateStr: string) =>
  new Date(dateStr).toLocaleTimeString('id-ID', {
    hour: '2-digit',
    minute: '2-digit',
  });

const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export function DriverChat() {
  const { selectedOrderId, setSelectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [chatOrders, setChatOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = useCallback(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  const fetchOrders = useCallback(async () => {
    try {
      // Fetch orders that have a driver assigned (active/recent orders)
      const [readyRes, pickedRes, deliveredRes] = await Promise.all([
        api.get<OrdersResponse>('/orders?status=READY&limit=20'),
        api.get<OrdersResponse>('/orders?status=PICKED_UP&limit=20'),
        api.get<OrdersResponse>('/orders?status=DELIVERED&limit=20'),
      ]);
      const allOrders = [...readyRes.orders, ...pickedRes.orders, ...deliveredRes.orders];
      setOrders(allOrders);
      setChatOrders(allOrders);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMessages = useCallback(async (orderId: string) => {
    setMessagesLoading(true);
    try {
      const data = await api.get<ChatMessagesResponse>(`/chat/${orderId}`);
      setMessages(data.messages as ChatMessageWithSender[]);
      setTimeout(scrollToBottom, 100);
    } catch {
      toast.error('Gagal memuat pesan');
    } finally {
      setMessagesLoading(false);
    }
  }, [scrollToBottom]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (selectedOrderId) {
      fetchMessages(selectedOrderId);
      // Poll for new messages every 2 seconds
      const interval = setInterval(() => fetchMessages(selectedOrderId), 2000);
      return () => clearInterval(interval);
    } else {
      setMessages([]);
    }
  }, [selectedOrderId, fetchMessages]);

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
  };

  const handleBack = () => {
    setSelectedOrderId(null);
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedOrderId) return;
    setSending(true);
    try {
      await api.post(`/chat/${selectedOrderId}`, { message: newMessage.trim() });
      setNewMessage('');
      // Immediately refetch
      await fetchMessages(selectedOrderId);
    } catch {
      toast.error('Gagal mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const activeOrder = selectedOrderId
    ? chatOrders.find((o) => o.id === selectedOrderId)
    : null;

  // Loading state
  if (loading) {
    return (
      <div className="max-w-3xl mx-auto space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }

  // Mobile: Show list or chat. Desktop: Show both
  return (
    <div className="max-w-5xl mx-auto">
      <div className="flex items-center gap-2 mb-4">
        <MessageCircle className="w-5 h-5 text-blue-600" />
        <h1 className="text-xl font-bold text-gray-900">Chat</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 h-[calc(100vh-12rem)]">
        {/* Order List */}
        <div className={`md:col-span-2 ${selectedOrderId ? 'hidden md:block' : 'block'}`}>
          <Card className="h-full">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-semibold">Pesanan Aktif</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              {chatOrders.length === 0 ? (
                <div className="text-center py-12 px-4">
                  <MessageCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                  <p className="text-sm text-gray-500">Belum ada pesanan untuk chat</p>
                  <p className="text-xs text-gray-400 mt-1">
                    Chat akan tersedia saat Anda menerima pesanan
                  </p>
                </div>
              ) : (
                <ScrollArea className="h-[calc(100vh-18rem)]">
                  <div className="divide-y">
                    {chatOrders.map((order) => {
                      const isSelected = selectedOrderId === order.id;
                      return (
                        <button
                          key={order.id}
                          className={`w-full text-left p-4 hover:bg-blue-50 transition-colors ${
                            isSelected ? 'bg-blue-50 border-r-2 border-blue-600' : ''
                          }`}
                          onClick={() => handleSelectOrder(order.id)}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center shrink-0">
                                <Store className="w-4 h-4 text-blue-600" />
                              </div>
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-gray-900 truncate">
                                  {order.merchant?.name || 'Merchant'}
                                </p>
                                <p className="text-xs text-gray-500 truncate">
                                  {order.customer?.user?.name || 'Pelanggan'}
                                </p>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-400 shrink-0 mt-1" />
                          </div>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant="outline"
                              className={`text-xs ${roleColors[order.status] || 'bg-gray-100 text-gray-700'}`}
                            >
                              {statusLabels[order.status] || order.status}
                            </Badge>
                            <span className="text-xs text-gray-400 flex items-center gap-1">
                              <Clock className="w-3 h-3" />
                              {formatDate(order.createdAt)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Chat Area */}
        <div className={`md:col-span-3 ${selectedOrderId ? 'block' : 'hidden md:block'}`}>
          <Card className="h-full flex flex-col">
            {selectedOrderId ? (
              <>
                {/* Chat Header */}
                <div className="px-4 py-3 border-b bg-gradient-to-r from-blue-50 to-white flex items-center gap-3">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="md:hidden h-8 w-8"
                    onClick={handleBack}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </Button>
                  <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center">
                    <Package className="w-4 h-4 text-blue-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-900">
                      {activeOrder?.orderNumber || 'Chat'}
                    </p>
                    <p className="text-xs text-gray-500 truncate">
                      {activeOrder?.merchant?.name} • {activeOrder?.customer?.user?.name}
                    </p>
                  </div>
                  <Badge variant="outline" className="text-xs shrink-0">
                    {statusLabels[activeOrder?.status || ''] || activeOrder?.status}
                  </Badge>
                </div>

                {/* Messages */}
                <ScrollArea className="flex-1 p-4">
                  {messagesLoading ? (
                    <div className="space-y-4">
                      {[...Array(3)].map((_, i) => (
                        <div key={i} className="flex gap-2">
                          <Skeleton className="w-8 h-8 rounded-full" />
                          <Skeleton className="h-16 w-48 rounded-xl" />
                        </div>
                      ))}
                    </div>
                  ) : messages.length === 0 ? (
                    <div className="text-center py-16">
                      <div className="w-16 h-16 mx-auto bg-blue-50 rounded-full flex items-center justify-center mb-4">
                        <MessageCircle className="w-8 h-8 text-blue-400" />
                      </div>
                      <p className="text-gray-500 font-medium">Belum ada pesan</p>
                      <p className="text-sm text-gray-400 mt-1">
                        Mulai percakapan dengan mengirim pesan
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {messages.map((msg, idx) => {
                        const isMe = msg.senderRole === 'DRIVER';
                        const showAvatar =
                          idx === 0 ||
                          messages[idx - 1].senderId !== msg.senderId;

                        return (
                          <div
                            key={msg.id}
                            className={`flex gap-2 ${isMe ? 'flex-row-reverse' : 'flex-row'}`}
                          >
                            {showAvatar ? (
                              <Avatar className="w-8 h-8 shrink-0">
                                <AvatarFallback
                                  className={`text-xs font-bold ${
                                    roleColors[msg.senderRole] || 'bg-gray-100 text-gray-700'
                                  }`}
                                >
                                  {getInitials(msg.sender?.name || 'U')}
                                </AvatarFallback>
                              </Avatar>
                            ) : (
                              <div className="w-8 shrink-0" />
                            )}
                            <div className={`max-w-[75%] ${isMe ? 'text-right' : 'text-left'}`}>
                              {showAvatar && (
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className="text-xs font-medium text-gray-700">
                                    {msg.sender?.name || 'Unknown'}
                                  </span>
                                  <Badge
                                    className={`text-[10px] px-1.5 py-0 ${
                                      roleColors[msg.senderRole] || 'bg-gray-100 text-gray-700'
                                    }`}
                                  >
                                    {msg.senderRole === 'DRIVER'
                                      ? 'Anda'
                                      : msg.senderRole === 'CUSTOMER'
                                      ? 'Pelanggan'
                                      : msg.senderRole === 'MERCHANT'
                                      ? 'Merchant'
                                      : msg.senderRole}
                                  </Badge>
                                </div>
                              )}
                              <div
                                className={`inline-block px-3 py-2 rounded-2xl text-sm ${
                                  isMe
                                    ? 'bg-blue-600 text-white rounded-br-md'
                                    : 'bg-gray-100 text-gray-900 rounded-bl-md'
                                }`}
                              >
                                {msg.message}
                              </div>
                              <p className="text-[10px] text-gray-400 mt-0.5">{formatTime(msg.createdAt)}</p>
                            </div>
                          </div>
                        );
                      })}
                      <div ref={messagesEndRef} />
                    </div>
                  )}
                </ScrollArea>

                {/* Input */}
                <div className="border-t p-3">
                  <div className="flex gap-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Ketik pesan..."
                      className="flex-1"
                      disabled={sending}
                    />
                    <Button
                      onClick={handleSend}
                      disabled={!newMessage.trim() || sending}
                      className="bg-blue-600 hover:bg-blue-700 shrink-0"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center">
                <div className="text-center">
                  <div className="w-20 h-20 mx-auto bg-blue-50 rounded-full flex items-center justify-center mb-4">
                    <MessageCircle className="w-10 h-10 text-blue-400" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Pilih Pesanan</h3>
                  <p className="text-gray-500 text-sm">
                    Pilih pesanan dari daftar untuk mulai chat
                  </p>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

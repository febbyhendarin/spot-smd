'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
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
  X,
} from 'lucide-react';

interface OrdersResponse {
  orders: Order[];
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

const statusBadgeColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  ACCEPTED_MERCHANT: 'bg-blue-100 text-blue-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  READY: 'bg-green-100 text-green-800',
  PICKED_UP: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

const getInitials = (name: string) =>
  name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

const formatTime = (dateStr: string) =>
  new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

export function DriverChat() {
  const { selectedOrderId, setSelectedOrderId } = useAppStore();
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
      const [readyRes, pickedRes, deliveredRes] = await Promise.all([
        api.get<OrdersResponse>('/orders?status=READY&limit=20'),
        api.get<OrdersResponse>('/orders?status=PICKED_UP&limit=20'),
        api.get<OrdersResponse>('/orders?status=DELIVERED&limit=20'),
      ]);
      const allOrders = [...readyRes.orders, ...pickedRes.orders, ...deliveredRes.orders];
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

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-8rem)] min-h-[400px]">
        <div className="w-full md:w-80 lg:w-96">
          <Skeleton className="h-full rounded-xl" />
        </div>
        <div className="hidden md:block flex-1 ml-4">
          <Skeleton className="h-full rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[400px]">
      {/* Order List */}
      <Card
        className={`${
          selectedOrderId ? 'hidden md:flex' : 'flex'
        } w-full md:w-80 lg:w-96 flex-shrink-0 flex-col overflow-hidden`}
      >
        <div className="p-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Pesanan Aktif</h2>
          <Badge variant="secondary" className="text-[10px] bg-blue-100 text-blue-700">
            {chatOrders.length}
          </Badge>
        </div>
        <ScrollArea className="flex-1">
          {chatOrders.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Belum ada pesanan untuk chat</p>
              <p className="text-xs text-muted-foreground mt-1">
                Chat tersedia saat Anda menerima pesanan
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {chatOrders.map((order) => {
                const isSelected = selectedOrderId === order.id;
                return (
                  <button
                    key={order.id}
                    className={`w-full text-left p-3 hover:bg-blue-50 transition-colors ${
                      isSelected ? 'bg-blue-50 border-l-[3px] border-l-blue-500' : ''
                    }`}
                    onClick={() => handleSelectOrder(order.id)}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                        <Store className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          {order.merchant?.name || 'Merchant'}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {order.customer?.user?.name || 'Pelanggan'}
                        </p>
                      </div>
                      <Badge
                        variant="secondary"
                        className={`text-[9px] flex-shrink-0 ${statusBadgeColors[order.status] || 'bg-gray-100 text-gray-700'}`}
                      >
                        {statusLabels[order.status] || order.status}
                      </Badge>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* Chat Area */}
      <Card
        className={`${
          selectedOrderId ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col overflow-hidden ml-0 md:ml-4`}
      >
        {selectedOrderId ? (
          <>
            {/* Chat Header */}
            <div className="p-3 border-b flex items-center gap-3 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-8 w-8 flex-shrink-0"
                onClick={handleBack}
              >
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center flex-shrink-0">
                <Package className="w-4 h-4 text-blue-600" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">
                  {activeOrder?.orderNumber || 'Chat'}
                </p>
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] text-muted-foreground truncate">
                    {activeOrder?.merchant?.name}
                  </p>
                  <Badge
                    variant="secondary"
                    className={`text-[9px] h-4 px-1.5 flex-shrink-0 ${statusBadgeColors[activeOrder?.status || ''] || 'bg-gray-100 text-gray-700'}`}
                  >
                    {statusLabels[activeOrder?.status || ''] || activeOrder?.status}
                  </Badge>
                </div>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="hidden md:flex h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-gray-700"
                onClick={handleBack}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4">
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
                <div className="flex flex-col items-center justify-center h-full py-12">
                  <div className="h-14 w-14 rounded-full bg-blue-50 flex items-center justify-center mb-3">
                    <MessageCircle className="h-7 w-7 text-blue-300" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Belum ada pesan</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Mulai percakapan dengan mengirim pesan
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-w-3xl mx-auto">
                  {messages.map((msg, idx) => {
                    const isMe = msg.senderRole === 'DRIVER';
                    const showAvatar = idx === 0 || messages[idx - 1].senderId !== msg.senderId;

                    return (
                      <div key={msg.id} className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                        {showAvatar ? (
                          <Avatar className="w-8 h-8 shrink-0">
                            <AvatarFallback
                              className={`text-xs font-bold ${roleColors[msg.senderRole] || 'bg-gray-100 text-gray-700'}`}
                            >
                              {getInitials(msg.sender?.name || 'U')}
                            </AvatarFallback>
                          </Avatar>
                        ) : (
                          <div className="w-8 shrink-0" />
                        )}
                        <div className={`max-w-[75%] ${isMe ? 'text-right' : ''}`}>
                          {showAvatar && (
                            <div className={`flex items-center gap-1.5 mb-1 ${isMe ? 'justify-end' : ''}`}>
                              <span className="text-[11px] font-medium text-muted-foreground">
                                {msg.senderRole === 'DRIVER' ? 'Anda' : msg.sender?.name || 'Unknown'}
                              </span>
                            </div>
                          )}
                          <div
                            className={`inline-block px-3.5 py-2.5 rounded-2xl text-sm ${
                              isMe
                                ? 'bg-blue-600 text-white rounded-br-md'
                                : 'bg-gray-100 text-gray-900 rounded-bl-md'
                            }`}
                          >
                            <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5">{formatTime(msg.createdAt)}</p>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Input */}
            <div className="p-3 border-t flex-shrink-0">
              <div className="flex gap-2 max-w-3xl mx-auto">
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
                  className="shrink-0 bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="h-16 w-16 rounded-full bg-blue-50 flex items-center justify-center mb-4">
              <MessageCircle className="h-8 w-8 text-blue-300" />
            </div>
            <h3 className="font-semibold text-muted-foreground">Pilih Pesanan</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Pilih pesanan dari daftar untuk mulai chat
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

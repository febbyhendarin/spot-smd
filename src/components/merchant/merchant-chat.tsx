'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import { ORDER_STATUSES } from '@/lib/constants';
import type { ChatMessage, Order } from '@/lib/types';
import { toast } from 'sonner';
import {
  Send,
  MessageCircle,
  ShoppingBag,
  ChevronLeft,
  X,
  Bike,
  User as UserIcon,
} from 'lucide-react';

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

interface ExtendedOrder extends Order {
  customer?: { id: string; userId: string; user?: { id: string; name: string; avatar?: string } };
  driver?: { id: string; userId: string; vehicleType?: string; vehiclePlate?: string; user?: { id: string; name: string; phone?: string; avatar?: string } };
}

interface ChatMessageWithSender extends ChatMessage {
  sender?: { id: string; name: string; role: string; avatar?: string };
}

const getStatusBadge = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.color : 'bg-gray-100 text-gray-800';
};

const getStatusLabel = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.label : status;
};

export function MerchantChat() {
  const { selectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<ExtendedOrder[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch active orders that can be chatted with
  const fetchOrders = useCallback(async () => {
    try {
      const data = await api.get<{ orders: ExtendedOrder[] }>('/orders?limit=100');
      const activeOrders = (data.orders || []).filter(
        (o) => !['DELIVERED', 'CANCELLED'].includes(o.status)
      );
      setOrders(activeOrders);
    } catch {
      // silent
    }
  }, []);

  // Fetch messages for the active order
  const fetchMessages = useCallback(async (orderId: string) => {
    try {
      const data = await api.get<{ messages: ChatMessageWithSender[] }>(`/chat/${orderId}`);
      setMessages(data.messages || []);
    } catch {
      // silent on poll
    }
  }, []);

  // Initial load
  useEffect(() => {
    const init = async () => {
      setLoading(true);
      await fetchOrders();
      if (selectedOrderId) {
        setActiveOrderId(selectedOrderId);
        await fetchMessages(selectedOrderId);
      }
      setLoading(false);
    };
    init();
  }, [selectedOrderId, fetchOrders, fetchMessages]);

  // Poll for new messages when an order is selected
  useEffect(() => {
    if (activeOrderId) {
      pollRef.current = setInterval(() => {
        fetchMessages(activeOrderId);
      }, 3000);
      return () => {
        if (pollRef.current) clearInterval(pollRef.current);
      };
    }
  }, [activeOrderId, fetchMessages]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectOrder = (orderId: string) => {
    setActiveOrderId(orderId);
    setMessageInput('');
  };

  const closeChat = () => {
    setActiveOrderId(null);
    setMessages([]);
    setMessageInput('');
  };

  const sendMessage = async () => {
    if (!messageInput.trim() || !activeOrderId || sending) return;
    setSending(true);
    try {
      const data = await api.post<{ message: ChatMessageWithSender }>(`/chat/${activeOrderId}`, {
        message: messageInput.trim(),
      });
      setMessages((prev) => [...prev, data.message]);
      setMessageInput('');
    } catch {
      toast.error('Gagal mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const activeOrder = orders.find((o) => o.id === activeOrderId);

  // ─── Loading State ──────────────────────────────────
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-8rem)] min-h-[400px]">
        <Skeleton className="rounded-xl" />
        <Skeleton className="rounded-xl md:col-span-2" />
      </div>
    );
  }

  // ─── Mobile: Show chat list or chat view ────────────
  // ─── Desktop: Show sidebar + chat side by side ──────

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[400px]">
      {/* Order List Sidebar */}
      <Card className={`${activeOrderId ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 flex-shrink-0 flex-col overflow-hidden`}>
        <div className="p-3 border-b flex items-center justify-between">
          <h2 className="text-sm font-semibold text-muted-foreground">Pesanan Aktif</h2>
          <Badge variant="secondary" className="text-[10px] bg-blue-100 text-blue-700">
            {orders.length}
          </Badge>
        </div>
        <ScrollArea className="flex-1">
          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <ShoppingBag className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Tidak ada pesanan aktif</p>
              <p className="text-xs text-muted-foreground mt-1">Chat akan muncul saat ada pesanan baru</p>
            </div>
          ) : (
            <div className="divide-y">
              {orders.map((order) => (
                <div
                  key={order.id}
                  className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                    activeOrderId === order.id
                      ? 'bg-blue-50 border-l-[3px] border-l-blue-500'
                      : ''
                  }`}
                  onClick={() => selectOrder(order.id)}
                >
                  <div className="flex items-center gap-2.5">
                    <Avatar className="h-9 w-9 flex-shrink-0">
                      <AvatarImage src={order.customer?.user?.avatar} />
                      <AvatarFallback className="text-xs bg-blue-100 text-blue-600">
                        {order.customer?.user?.name?.charAt(0) || 'C'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        {order.customer?.user?.name || 'Customer'}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        #{order.orderNumber.slice(-8)}
                      </p>
                      {order.driver && order.driver.user && (
                        <div className="flex items-center gap-1 mt-0.5">
                          <Bike className="h-3 w-3 text-blue-500" />
                          <span className="text-[10px] text-blue-600 font-medium">{order.driver.user.name}</span>
                        </div>
                      )}
                    </div>
                    <Badge
                      variant="secondary"
                      className={`text-[9px] flex-shrink-0 ${getStatusBadge(order.status)}`}
                    >
                      {getStatusLabel(order.status)}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* Chat Area */}
      <Card
        className={`${
          activeOrderId ? 'flex' : 'hidden md:flex'
        } flex-1 flex-col overflow-hidden`}
      >
        {activeOrderId && activeOrder ? (
          <>
            {/* Chat Header */}
            <div className="p-3 border-b flex items-center gap-3 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden h-8 w-8 flex-shrink-0"
                onClick={closeChat}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <Avatar className="h-9 w-9 flex-shrink-0">
                <AvatarImage src={activeOrder.customer?.user?.avatar} />
                <AvatarFallback className="text-xs bg-blue-100 text-blue-600">
                  {activeOrder.customer?.user?.name?.charAt(0) || 'C'}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">
                  {activeOrder.customer?.user?.name || 'Customer'}
                </p>
                <div className="flex items-center gap-1.5">
                  <p className="text-[11px] text-muted-foreground truncate">
                    #{activeOrder.orderNumber.slice(-8)}
                  </p>
                  <Badge
                    variant="secondary"
                    className={`text-[9px] h-4 px-1.5 ${getStatusBadge(activeOrder.status)}`}
                  >
                    {getStatusLabel(activeOrder.status)}
                  </Badge>
                </div>
                {activeOrder.driver && activeOrder.driver.user && (
                  <div className="flex items-center gap-1 mt-0.5">
                    <Bike className="h-3 w-3 text-blue-500" />
                    <span className="text-[10px] text-blue-600 font-medium">{activeOrder.driver.user.name}</span>
                    <span className="text-[10px] text-muted-foreground">· Driver</span>
                  </div>
                )}
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="hidden md:flex h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-gray-700"
                onClick={closeChat}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4">
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="h-14 w-14 rounded-full bg-blue-50 flex items-center justify-center mb-3">
                    <MessageCircle className="h-7 w-7 text-blue-300" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Belum ada pesan</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Mulai percakapan dengan pelanggan
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-w-3xl mx-auto">
                  {messages.map((msg, idx) => {
                    const isMe = msg.senderRole === 'MERCHANT';
                    const showDate =
                      idx === 0 ||
                      formatDate(msg.createdAt) !== formatDate(messages[idx - 1].createdAt);

                    return (
                      <div key={msg.id}>
                        {showDate && (
                          <div className="flex items-center justify-center my-4">
                            <span className="text-[10px] text-muted-foreground bg-gray-100 px-3 py-1 rounded-full">
                              {formatDate(msg.createdAt)}
                            </span>
                          </div>
                        )}
                        <div className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[75%] ${isMe ? 'order-2' : ''}`}>
                            {!isMe && (
                              <div className="flex items-center gap-1.5 mb-0.5 ml-1">
                                <p className="text-[10px] font-medium">
                                  {msg.sender?.name || 'Unknown'}
                                </p>
                                <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${
                                  msg.senderRole === 'DRIVER'
                                    ? 'bg-blue-100 text-blue-600'
                                    : 'bg-gray-100 text-gray-500'
                                }`}>
                                  {msg.senderRole === 'DRIVER' ? 'Driver' : 'Customer'}
                                </span>
                              </div>
                            )}
                            <div
                              className={`rounded-2xl px-3.5 py-2.5 ${
                                isMe
                                  ? 'bg-blue-600 text-white rounded-br-md'
                                  : 'bg-gray-100 text-gray-900 rounded-bl-md'
                              }`}
                            >
                              <p className="text-sm whitespace-pre-wrap break-words">
                                {msg.message}
                              </p>
                            </div>
                            <p
                              className={`text-[10px] text-muted-foreground mt-0.5 ${
                                isMe ? 'text-right mr-1' : 'ml-1'
                              }`}
                            >
                              {formatTime(msg.createdAt)}
                            </p>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  <div ref={messagesEndRef} />
                </div>
              )}
            </div>

            {/* Message Input */}
            <div className="p-3 border-t flex-shrink-0">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  placeholder="Ketik pesan..."
                  value={messageInput}
                  onChange={(e) => setMessageInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  disabled={sending}
                  className="flex-1"
                />
                <Button
                  size="icon"
                  onClick={sendMessage}
                  disabled={!messageInput.trim() || sending}
                  className="shrink-0 bg-blue-600 hover:bg-blue-700"
                >
                  <Send className="h-4 w-4" />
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

'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Order, ChatMessage } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import {
  ArrowLeft, Send, MessageSquare, ChevronRight, Store, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

function getStatusBadge(status: string) {
  const found = ORDER_STATUSES.find(s => s.value === status);
  if (!found) return <Badge variant="secondary">{status}</Badge>;
  return <Badge className={found.color}>{found.label}</Badge>;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}

export function CustomerChat() {
  const { selectedOrderId, navigate, setSelectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load active orders for chat list
  useEffect(() => {
    if (selectedOrderId) {
      // Direct chat access via selectedOrderId
      return;
    }

    async function fetchOrders() {
      setLoading(true);
      try {
        const data = await api.get<{ orders: Order[] }>('/orders?role=customer');
        const activeOrders = (data.orders || []).filter(
          o => o.status !== 'DELIVERED' && o.status !== 'CANCELLED'
        );
        setOrders(activeOrders);
      } catch {
        toast.error('Gagal memuat pesanan');
      } finally {
        setLoading(false);
      }
    }
    fetchOrders();
  }, [selectedOrderId]);

  // Load active order details and messages
  useEffect(() => {
    if (!selectedOrderId) return;

    async function loadData() {
      setLoading(true);
      try {
        const [orderData, chatData] = await Promise.all([
          api.get<{ order: Order }>(`/orders/${selectedOrderId}`),
          api.get<{ messages: ChatMessage[] }>(`/chat/${selectedOrderId}`).catch(() => ({ messages: [] })),
        ]);
        setActiveOrder(orderData.order);
        setMessages(chatData.messages || []);
      } catch {
        toast.error('Gagal memuat chat');
      } finally {
        setLoading(false);
      }
    }
    loadData();

    // Poll for new messages every 3 seconds
    const interval = setInterval(async () => {
      try {
        const chatData = await api.get<{ messages: ChatMessage[] }>(`/chat/${selectedOrderId}`);
        setMessages(chatData.messages || []);
        // Also update order status
        const orderData = await api.get<{ order: Order }>(`/orders/${selectedOrderId}`);
        setActiveOrder(orderData.order);
      } catch { /* silent */ }
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedOrderId]);

  // Auto scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleOpenChat = (order: Order) => {
    setSelectedOrderId(order.id);
  };

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !selectedOrderId) return;
    setSending(true);
    try {
      await api.post(`/chat/${selectedOrderId}`, { message: newMessage.trim() });
      setNewMessage('');
      // Refresh messages
      const chatData = await api.get<{ messages: ChatMessage[] }>(`/chat/${selectedOrderId}`);
      setMessages(chatData.messages || []);
    } catch {
      toast.error('Gagal mengirim pesan');
    } finally {
      setSending(false);
    }
  };

  const handleBackToList = () => {
    setSelectedOrderId(null);
    setActiveOrder(null);
    setMessages([]);
    navigate('customer-chat');
  };

  // Chat Interface
  if (selectedOrderId && activeOrder) {
    return (
      <div className="flex flex-col h-[calc(100vh-64px)] max-w-4xl mx-auto">
        {/* Chat Header */}
        <div className="flex items-center gap-3 p-4 border-b bg-white flex-shrink-0">
          <Button variant="ghost" size="icon" onClick={handleBackToList}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-sm truncate">#{activeOrder.orderNumber}</h2>
              {getStatusBadge(activeOrder.status)}
            </div>
            <p className="text-xs text-gray-500 truncate flex items-center gap-1">
              <Store className="h-3 w-3" />
              {activeOrder.merchant?.name || 'Merchant'}
            </p>
          </div>
        </div>

        {/* Messages */}
        {loading ? (
          <div className="flex-1 p-4 space-y-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} className="h-16 rounded-xl max-w-[80%]" />
            ))}
          </div>
        ) : (
          <ScrollArea className="flex-1 p-4">
            <div className="space-y-3">
              {messages.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-50" />
                  <p className="text-sm">Belum ada pesan. Mulai percakapan!</p>
                </div>
              )}
              {messages.map((msg) => {
                const isMe = msg.senderRole === 'CUSTOMER';
                return (
                  <div key={msg.id} className={`flex ${isMe ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-2.5 ${
                      isMe
                        ? 'bg-blue-600 text-white rounded-br-md'
                        : 'bg-gray-100 text-gray-800 rounded-bl-md'
                    }`}>
                      <p className="text-xs font-medium opacity-70 mb-0.5">
                        {isMe ? 'Anda' : msg.senderRole === 'MERCHANT' ? 'Merchant' : msg.senderRole === 'DRIVER' ? 'Driver' : msg.senderRole}
                      </p>
                      <p className="text-sm whitespace-pre-wrap break-words">{msg.message}</p>
                      <p className={`text-[10px] mt-1 ${isMe ? 'text-blue-200' : 'text-gray-400'}`}>
                        {formatTime(msg.createdAt)}
                      </p>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        )}

        {/* Message Input */}
        <div className="flex-shrink-0 p-4 border-t bg-white">
          <div className="flex gap-2">
            <Input
              placeholder="Ketik pesan..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
              className="flex-1"
              disabled={sending}
            />
            <Button
              className="bg-blue-600 hover:bg-blue-700 rounded-full px-4"
              size="icon"
              onClick={handleSendMessage}
              disabled={!newMessage.trim() || sending}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  // Chat List (no selectedOrderId)
  return (
    <div className="max-w-4xl mx-auto px-4 py-4">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Chat</h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-[80px] rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-5xl mb-4">💬</div>
          <h3 className="text-lg font-semibold text-gray-700">Tidak Ada Chat Aktif</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Chat akan tersedia untuk pesanan yang sedang aktif
          </p>
          <Button
            variant="link"
            className="text-blue-600 mt-2"
            onClick={() => navigate('customer-home')}
          >
            Pesan sekarang
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          {orders.map((order) => (
            <Card
              key={order.id}
              className="hover:shadow-md transition-shadow cursor-pointer"
              onClick={() => handleOpenChat(order)}
            >
              <CardContent className="p-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-xl flex-shrink-0">
                    🍽️
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">#{order.orderNumber}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-sm text-gray-600 truncate">{order.merchant?.name || 'Merchant'}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {order.items?.length || 0} menu • {formatCurrency(order.total)}
                    </p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-gray-400 flex-shrink-0" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

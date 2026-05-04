'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { useAppStore } from '@/store/app-store';
import { api } from '@/lib/api';
import { formatCurrency } from '@/lib/utils';
import type { Order, ChatMessage } from '@/lib/types';
import { ORDER_STATUSES } from '@/lib/constants';
import {
  ArrowLeft,
  Send,
  MessageSquare,
  ChevronRight,
  Store,
  Bike,
  Users,
  Loader2,
} from 'lucide-react';
import { toast } from 'sonner';

// ─── Types ──────────────────────────────────────────────
interface Participant {
  role: string;
  name: string;
  userId: string;
  avatar?: string;
  phone?: string;
}

interface ChatMessageWithSender extends ChatMessage {
  sender?: { id: string; name: string; role: string; avatar?: string };
}

interface ChatRoomInfo {
  participants: Participant[];
  order: { id: string; orderNumber: string; status: string };
}

// ─── Role Config ────────────────────────────────────────
const ROLE_CONFIG: Record<string, { label: string; bg: string; text: string; avatarBg: string; avatarText: string; bubble: string; bubbleText: string; bubbleSelf: string; bubbleSelfText: string }> = {
  CUSTOMER: {
    label: 'Anda',
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    avatarBg: 'bg-orange-500',
    avatarText: 'text-white',
    bubble: 'bg-orange-500',
    bubbleText: 'text-white',
    bubbleSelf: 'bg-orange-600',
    bubbleSelfText: 'text-white',
  },
  MERCHANT: {
    label: 'Merchant',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    avatarBg: 'bg-amber-500',
    avatarText: 'text-white',
    bubble: 'bg-amber-50 border border-amber-200',
    bubbleText: 'text-gray-900',
    bubbleSelf: 'bg-amber-500',
    bubbleSelfText: 'text-white',
  },
  DRIVER: {
    label: 'Driver',
    bg: 'bg-emerald-100',
    text: 'text-emerald-700',
    avatarBg: 'bg-emerald-500',
    avatarText: 'text-white',
    bubble: 'bg-emerald-50 border border-emerald-200',
    bubbleText: 'text-gray-900',
    bubbleSelf: 'bg-emerald-600',
    bubbleSelfText: 'text-white',
  },
  ADMIN: {
    label: 'Admin',
    bg: 'bg-purple-100',
    text: 'text-purple-700',
    avatarBg: 'bg-purple-500',
    avatarText: 'text-white',
    bubble: 'bg-purple-50 border border-purple-200',
    bubbleText: 'text-gray-900',
    bubbleSelf: 'bg-purple-600',
    bubbleSelfText: 'text-white',
  },
};

const getRoleConfig = (role: string) => ROLE_CONFIG[role] || ROLE_CONFIG.CUSTOMER;
const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

function getStatusBadge(status: string) {
  const found = ORDER_STATUSES.find(s => s.value === status);
  if (!found) return <Badge variant="secondary">{status}</Badge>;
  return <Badge className={found.color}>{found.label}</Badge>;
}

function formatTime(dateStr: string): string {
  return new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
}
function formatDate(dateStr: string): string {
  return new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });
}

// ─── Component ──────────────────────────────────────────
export function CustomerChat() {
  const { selectedOrderId, navigate, setSelectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<Order[]>([]);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load active orders for chat list
  useEffect(() => {
    if (selectedOrderId) return;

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

  // Load active order details, messages, and participants
  useEffect(() => {
    if (!selectedOrderId) return;

    async function loadData() {
      setLoading(true);
      try {
        const [orderData, chatData] = await Promise.all([
          api.get<{ order: Order }>(`/orders/${selectedOrderId}`),
          api.get<ChatRoomInfo>(`/chat/${selectedOrderId}`).catch(() => ({ participants: [], order: {} })),
        ]);
        setActiveOrder(orderData.order);
        setMessages((chatData as { messages?: ChatMessageWithSender[] }).messages || []);
        setParticipants(chatData.participants || []);
      } catch {
        toast.error('Gagal memuat chat');
      } finally {
        setLoading(false);
      }
    }
    loadData();

    const interval = setInterval(async () => {
      try {
        const chatData = await api.get<ChatRoomInfo>(`/chat/${selectedOrderId}`);
        setMessages((chatData as { messages?: ChatMessageWithSender[] }).messages || []);
        setParticipants(chatData.participants || []);
        const orderData = await api.get<{ order: Order }>(`/orders/${selectedOrderId}`);
        setActiveOrder(orderData.order);
      } catch { /* silent */ }
    }, 3000);

    return () => clearInterval(interval);
  }, [selectedOrderId]);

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
      const chatData = await api.get<{ messages: ChatMessageWithSender[] }>(`/chat/${selectedOrderId}`);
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
    setParticipants([]);
    navigate('customer-chat');
  };

  // ─── Chat Interface ──────────────────────────────
  if (selectedOrderId && activeOrder) {
    const myRole = 'CUSTOMER';

    return (
      <div className="flex flex-col h-[calc(100vh-64px)] max-w-2xl mx-auto">
        {/* Chat Header */}
        <div className="flex items-center gap-3 p-3 border-b bg-white flex-shrink-0">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={handleBackToList}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-orange-500" />
              <h2 className="font-semibold text-sm truncate">#{activeOrder.orderNumber}</h2>
              {getStatusBadge(activeOrder.status)}
            </div>
            {/* Participants pills */}
            <div className="flex items-center gap-1 mt-1 flex-wrap">
              {participants.map((p) => {
                const cfg = getRoleConfig(p.role);
                return (
                  <span
                    key={p.userId}
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${cfg.bg} ${cfg.text}`}
                  >
                    {p.role === myRole ? 'Anda' : p.name}
                  </span>
                );
              })}
            </div>
          </div>
          <Button
            variant="ghost"
            size="sm"
            className="text-xs text-muted-foreground gap-1"
            onClick={() => setShowParticipants(!showParticipants)}
          >
            <Users className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{participants.length} orang</span>
          </Button>
        </div>

        {/* Participants Panel (expandable) */}
        {showParticipants && (
          <div className="px-4 py-3 border-b bg-gray-50 space-y-2">
            <p className="text-[10px] font-semibold text-muted-foreground uppercase">Anggota Grup</p>
            {participants.map((p) => {
              const cfg = getRoleConfig(p.role);
              return (
                <div key={p.userId} className="flex items-center gap-2.5">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={p.avatar} />
                    <AvatarFallback className={`text-xs ${cfg.avatarBg} ${cfg.avatarText}`}>
                      {getInitials(p.name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {p.role === myRole ? `${p.name} (Anda)` : p.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">{cfg.label}</p>
                  </div>
                  {p.phone && p.role !== myRole && (
                    <a
                      href={`tel:${p.phone}`}
                      className="text-[11px] text-orange-600 font-medium"
                      onClick={(e) => e.stopPropagation()}
                    >
                      {p.phone}
                    </a>
                  )}
                </div>
              );
            })}
          </div>
        )}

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
                  <div className="h-14 w-14 rounded-full bg-orange-50 flex items-center justify-center mb-3 mx-auto">
                    <MessageSquare className="h-7 w-7 text-orange-300" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Belum ada pesan</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Mulai percakapan dengan merchant & driver
                  </p>
                </div>
              )}
              {messages.map((msg, idx) => {
                const isMe = msg.senderRole === myRole;
                const cfg = getRoleConfig(msg.senderRole || 'CUSTOMER');
                const showAvatar = idx === 0 || messages[idx - 1].senderId !== msg.senderId;
                const showDate = idx === 0 || formatDate(msg.createdAt) !== formatDate(messages[idx - 1].createdAt);

                return (
                  <div key={msg.id}>
                    {showDate && (
                      <div className="flex items-center justify-center my-4">
                        <span className="text-[10px] text-muted-foreground bg-gray-100 px-3 py-1 rounded-full">
                          {formatDate(msg.createdAt)}
                        </span>
                      </div>
                    )}
                    <div className={`flex gap-2 ${isMe ? 'flex-row-reverse' : ''}`}>
                      {showAvatar && (
                        <Avatar className="w-8 h-8 shrink-0">
                          <AvatarImage src={msg.sender?.avatar} />
                          <AvatarFallback className={`text-[10px] font-bold ${cfg.avatarBg} ${cfg.avatarText}`}>
                            {isMe ? 'Me' : getInitials(msg.sender?.name || 'U')}
                          </AvatarFallback>
                        </Avatar>
                      )}
                      {!showAvatar && <div className="w-8 shrink-0" />}
                      <div className={`max-w-[75%] ${isMe ? 'text-right' : ''}`}>
                        {showAvatar && !isMe && (
                          <div className="flex items-center gap-1.5 mb-0.5">
                            <span className="text-[11px] font-medium text-muted-foreground">
                              {msg.sender?.name || 'Unknown'}
                            </span>
                            <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-medium ${cfg.bg} ${cfg.text}`}>
                              {cfg.label}
                            </span>
                          </div>
                        )}
                        <div className={`inline-block px-3.5 py-2.5 rounded-2xl text-sm ${
                          isMe
                            ? `${cfg.bubbleSelf} ${cfg.bubbleSelfText} rounded-br-md`
                            : `${cfg.bubble} ${cfg.bubbleText} rounded-bl-md`
                        }`}>
                          <p className="whitespace-pre-wrap break-words">{msg.message}</p>
                        </div>
                        <p className={`text-[10px] mt-0.5 text-muted-foreground ${isMe ? 'text-right mr-1' : 'ml-1'}`}>
                          {formatTime(msg.createdAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>
          </ScrollArea>
        )}

        {/* Message Input */}
        <div className="flex-shrink-0 p-3 border-t bg-white">
          <div className="flex gap-2">
            <Input
              placeholder="Ketik pesan ke grup..."
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
              className="flex-1"
              disabled={sending}
            />
            <Button
              className="bg-orange-600 hover:bg-orange-700 rounded-full px-4"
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

  // ─── Chat List ───────────────────────────────────
  return (
    <div className="max-w-2xl mx-auto px-4 py-4">
      <div className="flex items-center gap-3 mb-6">
        <Button variant="ghost" size="icon" onClick={() => navigate('customer-home')}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-xl font-bold">Chat Grup Pesanan</h1>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map(i => (
            <Skeleton key={i} className="h-[80px] rounded-xl" />
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="text-center py-16">
          <div className="h-14 w-14 rounded-full bg-orange-50 flex items-center justify-center mb-3 mx-auto">
            <MessageSquare className="h-7 w-7 text-orange-300" />
          </div>
          <h3 className="text-lg font-semibold text-gray-700">Tidak Ada Chat Aktif</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Chat grup tersedia untuk pesanan yang sedang aktif
          </p>
          <Button variant="link" className="text-orange-600 mt-2" onClick={() => navigate('customer-home')}>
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
                  <div className="w-12 h-12 rounded-full bg-orange-100 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-gray-900">#{order.orderNumber}</span>
                      {getStatusBadge(order.status)}
                    </div>
                    <p className="text-sm text-gray-600 truncate flex items-center gap-1">
                      <Store className="h-3 w-3" />
                      {order.merchant?.name || 'Merchant'}
                      {order.driver && (
                        <>
                          <span className="text-gray-300">·</span>
                          <Bike className="h-3 w-3 text-emerald-500" />
                          <span className="text-emerald-600">{order.driver.user?.name || 'Driver'}</span>
                        </>
                      )}
                    </p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {order.items?.length || 0} menu · {formatCurrency(order.total)}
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

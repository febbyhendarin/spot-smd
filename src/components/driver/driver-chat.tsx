'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { toast } from 'sonner';
import { api } from '@/lib/api';
import { useAppStore } from '@/store/app-store';
import type { Order, ChatMessage } from '@/lib/types';
import {
  MessageCircle,
  Send,
  ArrowLeft,
  Package,
  Users,
  X,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────
interface Participant {
  role: string;
  name: string;
  userId: string;
  avatar?: string;
  phone?: string;
}

interface OrdersResponse {
  orders: Order[];
}

interface ChatMessageWithSender extends ChatMessage {
  sender?: { id: string; name: string; role: string; avatar?: string };
}

interface ChatRoomInfo {
  messages: ChatMessageWithSender[];
  participants: Participant[];
  order: { id: string; orderNumber: string; status: string };
}

// ─── Role Config ────────────────────────────────────────
const ROLE_CONFIG: Record<string, { label: string; bg: string; text: string; avatarBg: string; avatarText: string; bubble: string; bubbleText: string; bubbleSelf: string; bubbleSelfText: string }> = {
  CUSTOMER: {
    label: 'Customer',
    bg: 'bg-orange-100',
    text: 'text-orange-700',
    avatarBg: 'bg-orange-500',
    avatarText: 'text-white',
    bubble: 'bg-orange-50 border border-orange-200',
    bubbleText: 'text-gray-900',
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
    bubbleSelf: 'bg-amber-600',
    bubbleSelfText: 'text-white',
  },
  DRIVER: {
    label: 'Anda',
    bg: 'bg-emerald-100',
    text: 'text-emerald-700',
    avatarBg: 'bg-emerald-500',
    avatarText: 'text-white',
    bubble: 'bg-emerald-500',
    bubbleText: 'text-white',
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

const getRoleConfig = (role: string) => ROLE_CONFIG[role] || ROLE_CONFIG.DRIVER;
const getInitials = (name: string) => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

const statusLabels: Record<string, string> = {
  PENDING: 'Menunggu',
  ACCEPTED_MERCHANT: 'Diterima',
  PREPARING: 'Disiapkan',
  READY: 'Siap',
  PICKED_UP: 'Diantar',
  DELIVERED: 'Selesai',
  CANCELLED: 'Dibatalkan',
};

const statusBadgeColors: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  ACCEPTED_MERCHANT: 'bg-orange-100 text-orange-800',
  PREPARING: 'bg-orange-100 text-orange-800',
  READY: 'bg-green-100 text-green-800',
  PICKED_UP: 'bg-indigo-100 text-indigo-800',
  DELIVERED: 'bg-emerald-100 text-emerald-800',
  CANCELLED: 'bg-red-100 text-red-800',
};

const formatTime = (dateStr: string) =>
  new Date(dateStr).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const formatDate = (dateStr: string) =>
  new Date(dateStr).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

// ─── Component ──────────────────────────────────────────
export function DriverChat() {
  const { selectedOrderId, setSelectedOrderId } = useAppStore();
  const [chatOrders, setChatOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const myRole = 'DRIVER';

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

  const fetchChatRoom = useCallback(async (orderId: string) => {
    setMessagesLoading(true);
    try {
      const data = await api.get<ChatRoomInfo>(`/chat/${orderId}`);
      setMessages(data.messages || []);
      setParticipants(data.participants || []);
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
      fetchChatRoom(selectedOrderId);
      const interval = setInterval(() => fetchChatRoom(selectedOrderId), 3000);
      return () => clearInterval(interval);
    } else {
      setMessages([]);
      setParticipants([]);
    }
  }, [selectedOrderId, fetchChatRoom]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleSelectOrder = (orderId: string) => {
    setSelectedOrderId(orderId);
    setShowParticipants(false);
  };

  const handleBack = () => {
    setSelectedOrderId(null);
    setMessages([]);
    setParticipants([]);
    setShowParticipants(false);
  };

  const handleSend = async () => {
    if (!newMessage.trim() || !selectedOrderId) return;
    setSending(true);
    try {
      await api.post(`/chat/${selectedOrderId}`, { message: newMessage.trim() });
      setNewMessage('');
      await fetchChatRoom(selectedOrderId);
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

  const activeOrder = selectedOrderId ? chatOrders.find(o => o.id === selectedOrderId) : null;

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
      {/* ─── Order List Sidebar ─────────────────────── */}
      <Card className={`${selectedOrderId ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 flex-shrink-0 flex-col overflow-hidden`}>
        <div className="p-3 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-emerald-500" />
            <h2 className="text-sm font-semibold text-muted-foreground">Chat Grup</h2>
          </div>
          <Badge variant="secondary" className="text-[10px] bg-emerald-100 text-emerald-700">
            {chatOrders.length}
          </Badge>
        </div>
        <ScrollArea className="flex-1">
          {chatOrders.length === 0 ? (
            <div className="p-8 text-center">
              <Package className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Belum ada pesanan untuk chat</p>
              <p className="text-xs text-muted-foreground mt-1">
                Chat grup tersedia saat Anda menerima pesanan
              </p>
            </div>
          ) : (
            <div className="divide-y">
              {chatOrders.map((order) => (
                <button
                  key={order.id}
                  className={`w-full text-left p-3 hover:bg-emerald-50 transition-colors ${
                    selectedOrderId === order.id ? 'bg-emerald-50 border-l-[3px] border-l-emerald-500' : ''
                  }`}
                  onClick={() => handleSelectOrder(order.id)}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                      <Users className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">
                        #{order.orderNumber.slice(-8)}
                      </p>
                      <p className="text-[11px] text-muted-foreground truncate">
                        {order.merchant?.name || 'Merchant'}
                      </p>
                      <p className="text-[10px] text-muted-foreground truncate">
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
              ))}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* ─── Chat Area ──────────────────────────────── */}
      <Card className={`${selectedOrderId ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden ml-0 md:ml-4`}>
        {selectedOrderId ? (
          <>
            {/* Chat Header */}
            <div className="p-3 border-b flex items-center gap-3 flex-shrink-0">
              <Button variant="ghost" size="icon" className="md:hidden h-8 w-8 flex-shrink-0" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div className="h-9 w-9 rounded-full bg-emerald-100 flex items-center justify-center shrink-0">
                <Users className="w-4 w-4 text-emerald-600" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm truncate">
                    #{activeOrder?.orderNumber.slice(-8) || 'Chat'}
                  </p>
                  <Badge variant="secondary" className={`text-[9px] h-4 px-1.5 flex-shrink-0 ${statusBadgeColors[activeOrder?.status || ''] || 'bg-gray-100 text-gray-700'}`}>
                    {statusLabels[activeOrder?.status || ''] || activeOrder?.status}
                  </Badge>
                </div>
                {/* Participant pills */}
                <div className="flex items-center gap-1 mt-0.5 flex-wrap">
                  {participants.map((p) => {
                    const cfg = getRoleConfig(p.role);
                    return (
                      <span key={p.userId} className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${cfg.bg} ${cfg.text}`}>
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
                <span className="hidden md:inline">{participants.length} orang</span>
              </Button>
              <Button variant="ghost" size="icon" className="hidden md:flex h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-gray-700" onClick={handleBack}>
                <X className="h-4 w-4" />
              </Button>
            </div>

            {/* Participants Panel */}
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
                        <a href={`tel:${p.phone}`} className="text-[11px] text-orange-600 font-medium">
                          {p.phone}
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>
            )}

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
                  <div className="h-14 w-14 rounded-full bg-emerald-50 flex items-center justify-center mb-3">
                    <MessageCircle className="h-7 w-7 text-emerald-300" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Belum ada pesan</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Mulai percakapan dengan customer & merchant
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-w-3xl mx-auto">
                  {messages.map((msg, idx) => {
                    const isMe = msg.senderRole === myRole;
                    const cfg = getRoleConfig(msg.senderRole || 'DRIVER');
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
                          {showAvatar ? (
                            <Avatar className="w-8 h-8 shrink-0">
                              <AvatarImage src={msg.sender?.avatar} />
                              <AvatarFallback className={`text-[10px] font-bold ${cfg.avatarBg} ${cfg.avatarText}`}>
                                {isMe ? 'Me' : getInitials(msg.sender?.name || 'U')}
                              </AvatarFallback>
                            </Avatar>
                          ) : (
                            <div className="w-8 shrink-0" />
                          )}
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
              )}
            </div>

            {/* Input */}
            <div className="p-3 border-t flex-shrink-0">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  value={newMessage}
                  onChange={(e) => setNewMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ketik pesan ke grup..."
                  className="flex-1"
                  disabled={sending}
                />
                <Button
                  onClick={handleSend}
                  disabled={!newMessage.trim() || sending}
                  className="shrink-0 bg-emerald-600 hover:bg-emerald-700"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="h-16 w-16 rounded-full bg-emerald-50 flex items-center justify-center mb-4">
              <MessageCircle className="h-8 w-8 text-emerald-300" />
            </div>
            <h3 className="font-semibold text-muted-foreground">Pilih Pesanan</h3>
            <p className="text-sm text-muted-foreground mt-1">
              Pilih pesanan untuk masuk ke grup chat
            </p>
          </div>
        )}
      </Card>
    </div>
  );
}

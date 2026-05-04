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
  Users,
  Store,
} from 'lucide-react';

// ─── Types ──────────────────────────────────────────────
interface Participant {
  role: string;
  name: string;
  userId: string;
  avatar?: string;
  phone?: string;
}

interface ExtendedOrder extends Order {
  customer?: { id: string; userId: string; user?: { id: string; name: string; avatar?: string } };
  driver?: { id: string; userId: string; vehicleType?: string; vehiclePlate?: string; user?: { id: string; name: string; phone?: string; avatar?: string } };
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
    label: 'Anda',
    bg: 'bg-amber-100',
    text: 'text-amber-700',
    avatarBg: 'bg-amber-500',
    avatarText: 'text-white',
    bubble: 'bg-amber-500',
    bubbleText: 'text-white',
    bubbleSelf: 'bg-amber-600',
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

const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('id-ID', { day: 'numeric', month: 'short' });

const getStatusBadge = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.color : 'bg-gray-100 text-gray-800';
};

const getStatusLabel = (status: string) => {
  const s = ORDER_STATUSES.find((o) => o.value === status);
  return s ? s.label : status;
};

// ─── Component ──────────────────────────────────────────
export function MerchantChat() {
  const { selectedOrderId } = useAppStore();
  const [orders, setOrders] = useState<ExtendedOrder[]>([]);
  const [activeOrderId, setActiveOrderId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessageWithSender[]>([]);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [messageInput, setMessageInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const pollRef = useRef<NodeJS.Timeout | null>(null);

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

  const fetchChatRoom = useCallback(async (orderId: string) => {
    try {
      const data = await api.get<ChatRoomInfo>(`/chat/${orderId}`);
      setMessages(data.messages || []);
      setParticipants(data.participants || []);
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
        await fetchChatRoom(selectedOrderId);
      }
      setLoading(false);
    };
    init();
  }, [selectedOrderId, fetchOrders, fetchChatRoom]);

  // Poll for new messages
  useEffect(() => {
    if (activeOrderId) {
      pollRef.current = setInterval(() => {
        fetchChatRoom(activeOrderId);
      }, 3000);
      return () => {
        if (pollRef.current) clearInterval(pollRef.current);
      };
    }
  }, [activeOrderId, fetchChatRoom]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const selectOrder = (orderId: string) => {
    setActiveOrderId(orderId);
    setMessageInput('');
    setShowParticipants(false);
  };

  const closeChat = () => {
    setActiveOrderId(null);
    setMessages([]);
    setParticipants([]);
    setMessageInput('');
    setShowParticipants(false);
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
  const myRole = 'MERCHANT';

  // ─── Loading State ──────────────────────────────────
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 h-[calc(100vh-8rem)] min-h-[400px]">
        <Skeleton className="rounded-xl" />
        <Skeleton className="rounded-xl md:col-span-2" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[400px]">
      {/* ─── Order List Sidebar ─────────────────────── */}
      <Card className={`${activeOrderId ? 'hidden md:flex' : 'flex'} w-full md:w-80 lg:w-96 flex-shrink-0 flex-col overflow-hidden`}>
        <div className="p-3 border-b flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-semibold text-muted-foreground">Chat Grup</h2>
          </div>
          <Badge variant="secondary" className="text-[10px] bg-amber-100 text-amber-700">
            {orders.length}
          </Badge>
        </div>
        <ScrollArea className="flex-1">
          {orders.length === 0 ? (
            <div className="p-8 text-center">
              <ShoppingBag className="h-10 w-10 mx-auto text-muted-foreground/30 mb-3" />
              <p className="text-sm text-muted-foreground">Tidak ada pesanan aktif</p>
              <p className="text-xs text-muted-foreground mt-1">Chat grup akan muncul saat ada pesanan baru</p>
            </div>
          ) : (
            <div className="divide-y">
              {orders.map((order) => {
                const participantCount = 1 + (order.driver ? 1 : 0); // customer + driver
                return (
                  <div
                    key={order.id}
                    className={`p-3 cursor-pointer hover:bg-gray-50 transition-colors ${
                      activeOrderId === order.id
                        ? 'bg-amber-50 border-l-[3px] border-l-amber-500'
                        : ''
                    }`}
                    onClick={() => selectOrder(order.id)}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                        <Users className="h-4 w-4 text-amber-600" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium truncate">
                          #{order.orderNumber.slice(-8)}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {order.customer?.user?.name || 'Customer'}
                        </p>
                        <div className="flex items-center gap-1 mt-0.5">
                          <span className="text-[10px] text-muted-foreground">{participantCount + 1} orang</span>
                          {order.driver && order.driver.user && (
                            <>
                              <span className="text-[10px] text-muted-foreground">·</span>
                              <Bike className="h-2.5 w-2.5 text-emerald-500" />
                              <span className="text-[10px] text-emerald-600 font-medium">{order.driver.user.name}</span>
                            </>
                          )}
                        </div>
                      </div>
                      <Badge variant="secondary" className={`text-[9px] flex-shrink-0 ${getStatusBadge(order.status)}`}>
                        {getStatusLabel(order.status)}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </ScrollArea>
      </Card>

      {/* ─── Chat Area ──────────────────────────────── */}
      <Card className={`${activeOrderId ? 'flex' : 'hidden md:flex'} flex-1 flex-col overflow-hidden`}>
        {activeOrderId && activeOrder ? (
          <>
            {/* Chat Header */}
            <div className="p-3 border-b flex items-center gap-3 flex-shrink-0">
              <Button variant="ghost" size="icon" className="md:hidden h-8 w-8 flex-shrink-0" onClick={closeChat}>
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="h-9 w-9 rounded-full bg-amber-100 flex items-center justify-center shrink-0">
                <Users className="h-4 w-4 text-amber-600" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm truncate">
                    #{activeOrder.orderNumber.slice(-8)}
                  </p>
                  <Badge variant="secondary" className={`text-[9px] h-4 px-1.5 ${getStatusBadge(activeOrder.status)}`}>
                    {getStatusLabel(activeOrder.status)}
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
              <Button variant="ghost" size="icon" className="hidden md:flex h-8 w-8 flex-shrink-0 text-muted-foreground hover:text-gray-700" onClick={closeChat}>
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
              {messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-center py-12">
                  <div className="h-14 w-14 rounded-full bg-amber-50 flex items-center justify-center mb-3">
                    <MessageCircle className="h-7 w-7 text-amber-300" />
                  </div>
                  <p className="text-sm font-medium text-muted-foreground">Belum ada pesan</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Mulai percakapan dengan customer & driver
                  </p>
                </div>
              ) : (
                <div className="space-y-3 max-w-3xl mx-auto">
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

            {/* Message Input */}
            <div className="p-3 border-t flex-shrink-0">
              <div className="flex gap-2 max-w-3xl mx-auto">
                <Input
                  placeholder="Ketik pesan ke grup..."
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
                  className="shrink-0 bg-amber-500 hover:bg-amber-600"
                >
                  <Send className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
            <div className="h-16 w-16 rounded-full bg-amber-50 flex items-center justify-center mb-4">
              <MessageCircle className="h-8 w-8 text-amber-300" />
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

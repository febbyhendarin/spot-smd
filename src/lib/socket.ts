'use client';

import { io, Socket } from 'socket.io-client';

let socket: Socket | null = null;

export interface ChatMessage {
  id: string;
  orderId: string;
  senderId: string;
  senderRole: string;
  message: string;
  createdAt: string;
}

export interface OrderStatusUpdate {
  orderId: string;
  status: string;
}

export function getSocket(): Socket {
  if (!socket) {
    socket = io('/?XTransformPort=3004', {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
      timeout: 10000,
    });
  }
  return socket;
}

export function connectSocket(): void {
  const s = getSocket();
  if (!s.connected) {
    s.connect();
  }
}

export function disconnectSocket(): void {
  if (socket?.connected) {
    socket.disconnect();
  }
}

export function joinOrderRoom(orderId: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('join-order', orderId);
  }
}

export function leaveOrderRoom(orderId: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('leave-order', orderId);
  }
}

export function sendChatMessage(orderId: string, message: string, senderId: string, senderRole: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('send-message', { orderId, message, senderId, senderRole });
  }
}

export function sendStatusUpdate(orderId: string, status: string): void {
  const s = getSocket();
  if (s.connected) {
    s.emit('status-update', { orderId, status });
  }
}

export function onNewMessage(callback: (data: ChatMessage) => void): () => void {
  const s = getSocket();
  s.on('new-message', callback);
  return () => s.off('new-message', callback);
}

export function onOrderStatusChanged(callback: (data: OrderStatusUpdate) => void): () => void {
  const s = getSocket();
  s.on('order-status-changed', callback);
  return () => s.off('order-status-changed', callback);
}

export function onConnect(callback: () => void): () => void {
  const s = getSocket();
  s.on('connect', callback);
  return () => s.off('connect', callback);
}

export function onDisconnect(callback: () => void): () => void {
  const s = getSocket();
  s.on('disconnect', callback);
  return () => s.off('disconnect', callback);
}

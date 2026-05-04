import { createServer } from 'http';
import { Server } from 'socket.io';

const httpServer = createServer();
const io = new Server(httpServer, {
  // DO NOT change the path, it is used by Caddy to forward the request to the correct port
  path: '/',
  cors: {
    origin: '*',
    methods: ['GET', 'POST'],
  },
  pingTimeout: 60000,
  pingInterval: 25000,
});

io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Join order room
  socket.on('join-order', (orderId: string) => {
    socket.join(`order-${orderId}`);
    console.log(`Socket ${socket.id} joined order-${orderId}`);
  });

  // Leave order room
  socket.on('leave-order', (orderId: string) => {
    socket.leave(`order-${orderId}`);
    console.log(`Socket ${socket.id} left order-${orderId}`);
  });

  // Send message to order room
  socket.on('send-message', (data: { orderId: string; message: string; senderId: string; senderRole: string }) => {
    const msg = {
      id: Date.now().toString(),
      orderId: data.orderId,
      senderId: data.senderId,
      senderRole: data.senderRole,
      message: data.message,
      createdAt: new Date().toISOString(),
    };
    io.to(`order-${data.orderId}`).emit('new-message', msg);
    console.log(`Message in order-${data.orderId} from ${data.senderRole} ${data.senderId}: ${data.message}`);
  });

  // Order status update
  socket.on('status-update', (data: { orderId: string; status: string }) => {
    io.to(`order-${data.orderId}`).emit('order-status-changed', {
      orderId: data.orderId,
      status: data.status,
    });
    console.log(`Order ${data.orderId} status updated to: ${data.status}`);
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });

  socket.on('error', (error) => {
    console.error(`Socket error (${socket.id}):`, error);
  });
});

const PORT = 3004;
httpServer.listen(PORT, () => {
  console.log(`Chat service running on port ${PORT}`);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('Received SIGTERM signal, shutting down chat service...');
  httpServer.close(() => {
    console.log('Chat service closed');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  console.log('Received SIGINT signal, shutting down chat service...');
  httpServer.close(() => {
    console.log('Chat service closed');
    process.exit(0);
  });
});

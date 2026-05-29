import express from 'express';
import http from 'http';
import { Server, Socket } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
app.use(cors());

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // For development, allow all origins
    methods: ['GET', 'POST']
  }
});

let waitingUser: Socket | null = null;

io.on('connection', (socket) => {
  console.log('User connected:', socket.id);

  socket.on('find_match', () => {
    if (waitingUser && waitingUser.id !== socket.id) {
      // Match found
      const roomId = `room_${waitingUser.id}_${socket.id}`;
      
      socket.join(roomId);
      waitingUser.join(roomId);

      // Notify both users
      io.to(roomId).emit('matched', roomId);
      
      // Let the initiator know they should send the offer
      // We can designate the 'waitingUser' as the initiator
      waitingUser.emit('initiate_offer');

      console.log(`Matched ${waitingUser.id} and ${socket.id} in ${roomId}`);
      waitingUser = null;
    } else {
      // Add to waiting queue
      waitingUser = socket;
      socket.emit('waiting');
      console.log('User waiting:', socket.id);
    }
  });

  // WebRTC Signaling
  socket.on('offer', (data: { roomId: string; offer: any }) => {
    socket.to(data.roomId).emit('offer', data.offer);
  });

  socket.on('answer', (data: { roomId: string; answer: any }) => {
    socket.to(data.roomId).emit('answer', data.answer);
  });

  socket.on('ice_candidate', (data: { roomId: string; candidate: any }) => {
    socket.to(data.roomId).emit('ice_candidate', data.candidate);
  });

  // Chat messages
  socket.on('send_message', (data: { roomId: string; message: string }) => {
    socket.to(data.roomId).emit('receive_message', data.message);
  });

  socket.on('leave_room', (roomId: string) => {
    socket.leave(roomId);
    socket.to(roomId).emit('peer_disconnected');
  });

  socket.on('disconnecting', () => {
    for (const room of socket.rooms) {
      if (room !== socket.id) {
        socket.to(room).emit('peer_disconnected');
      }
    }
  });

  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
    if (waitingUser && waitingUser.id === socket.id) {
      waitingUser = null;
    }
  });
});

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Backend server running on port ${PORT}`);
});

import { useEffect, useRef, useState, useCallback } from 'react';
import io, { Socket } from 'socket.io-client';
import toast from 'react-hot-toast';

const ICE_SERVERS = {
  iceServers: [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' }
  ]
};

export interface ChatMessage {
  id: string;
  sender: 'me' | 'stranger';
  text: string;
  timestamp: number;
}

export function useWebRTC() {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [status, setStatus] = useState<'idle' | 'waiting' | 'matched'>('idle');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [roomId, setRoomId] = useState<string | null>(null);
  const [remoteStreamReady, setRemoteStreamReady] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);

  // Initialize socket
  useEffect(() => {
    const socketUrl = process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3001';
    const newSocket = io(socketUrl);
    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, []);

  const cleanupWebRTC = useCallback(() => {
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
      peerConnectionRef.current = null;
    }
    if (remoteVideoRef.current) {
      remoteVideoRef.current.srcObject = null;
    }
    setRemoteStreamReady(false);
    setStatus('idle');
    setRoomId(null);
    setMessages([]);
  }, []);

  const startLocalMedia = useCallback(async () => {
    try {
      if (!localStreamRef.current) {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        localStreamRef.current = stream;
      }
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = localStreamRef.current;
      }
    } catch (err) {
      console.error('Error accessing media devices.', err);
      throw err;
    }
  }, []);

  const createPeerConnection = useCallback((currentRoom: string, currentSocket: Socket) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);
    peerConnectionRef.current = pc;

    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((track) => {
        pc.addTrack(track, localStreamRef.current!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        currentSocket.emit('ice_candidate', { roomId: currentRoom, candidate: event.candidate });
      }
    };

    pc.ontrack = (event) => {
      if (remoteVideoRef.current && event.streams[0]) {
        remoteVideoRef.current.srcObject = event.streams[0];
        setRemoteStreamReady(true);
      }
    };

    return pc;
  }, []);

  // Use a ref for the latest roomId so the socket listeners don't have stale closures,
  // or re-bind the listeners when roomId changes. We'll re-bind on roomId change.
  useEffect(() => {
    if (!socket) return;

    // Use a variable scoped to this effect for the listeners to access the current roomId correctly if needed,
    // but socket listeners actually need the LATEST roomId. 
    // Wait, the 'matched' event gives us the room. We should set it in state.
    // For initiate_offer/offer/answer, we need the roomId.
    const handleWaiting = () => setStatus('waiting');
    
    const handleMatched = (room: string) => {
      setRoomId(room);
      setStatus('matched');
      setMessages([]); 
    };

    const handleInitiateOffer = async () => {
      if (!roomId) return; // Note: this might be stale if handleMatched just fired.
      // Actually, to avoid stale closures, we can get roomId from the state, 
      // but React state updates are asynchronous.
      // Best approach: emit room in matched, but wait... 'initiate_offer' doesn't pass room.
      // Let's rely on the server to pass roomId everywhere, or we just trust the state if we delay.
      // Wait, in my server.ts I emit 'initiate_offer' without roomId.
      // Let's use a ref for roomId to avoid stale closures.
    };

    socket.on('waiting', handleWaiting);
    socket.on('matched', handleMatched);

    return () => {
      socket.off('waiting', handleWaiting);
      socket.off('matched', handleMatched);
    };
  }, [socket]);
  
  // Re-bind WebRTC signaling listeners when roomId changes
  useEffect(() => {
    if (!socket || !roomId) return;

    const handleInitiateOffer = async () => {
      const pc = createPeerConnection(roomId, socket);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('offer', { roomId, offer });
    };

    const handleOffer = async (offer: RTCSessionDescriptionInit) => {
      const pc = createPeerConnection(roomId, socket);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer', { roomId, answer });
    };

    const handleAnswer = async (answer: RTCSessionDescriptionInit) => {
      if (peerConnectionRef.current) {
        await peerConnectionRef.current.setRemoteDescription(new RTCSessionDescription(answer));
      }
    };

    const handleIceCandidate = async (candidate: RTCIceCandidateInit) => {
      if (peerConnectionRef.current) {
        try {
          await peerConnectionRef.current.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {
          console.error("Error adding received ice candidate", e);
        }
      }
    };

    const handleReceiveMessage = (message: string) => {
      setMessages((prev) => [
        ...prev,
        { id: Math.random().toString(), sender: 'stranger', text: message, timestamp: Date.now() }
      ]);
    };

    const handlePeerDisconnected = () => {
      cleanupWebRTC();
      setStatus('idle');
      toast('Stranger disconnected', { icon: '👋' });
    };

    socket.on('initiate_offer', handleInitiateOffer);
    socket.on('offer', handleOffer);
    socket.on('answer', handleAnswer);
    socket.on('ice_candidate', handleIceCandidate);
    socket.on('receive_message', handleReceiveMessage);
    socket.on('peer_disconnected', handlePeerDisconnected);

    return () => {
      socket.off('initiate_offer', handleInitiateOffer);
      socket.off('offer', handleOffer);
      socket.off('answer', handleAnswer);
      socket.off('ice_candidate', handleIceCandidate);
      socket.off('receive_message', handleReceiveMessage);
      socket.off('peer_disconnected', handlePeerDisconnected);
    };
  }, [socket, roomId, createPeerConnection, cleanupWebRTC]);

  const findMatch = useCallback(async () => {
    if (!socket) return;
    cleanupWebRTC();
    try {
      await startLocalMedia();
      socket.emit('find_match');
      setStatus('waiting');
    } catch (err) {
      toast.error('Could not access camera/microphone. Please allow permissions.');
    }
  }, [socket, startLocalMedia, cleanupWebRTC]);

  const nextMatch = useCallback(() => {
    if (socket && roomId) {
      socket.emit('leave_room', roomId);
    }
    findMatch();
  }, [socket, roomId, findMatch]);

  const leaveChat = useCallback(() => {
    if (socket && roomId) {
      socket.emit('leave_room', roomId);
    }
    cleanupWebRTC();
    
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
      localStreamRef.current = null;
    }
    if (localVideoRef.current) {
      localVideoRef.current.srcObject = null;
    }
  }, [socket, roomId, cleanupWebRTC]);

  const sendMessage = useCallback((text: string) => {
    if (socket && roomId && text.trim() !== '') {
      socket.emit('send_message', { roomId, message: text });
      setMessages((prev) => [
        ...prev,
        { id: Math.random().toString(), sender: 'me', text, timestamp: Date.now() }
      ]);
    }
  }, [socket, roomId]);

  return {
    status,
    messages,
    localVideoRef,
    remoteVideoRef,
    findMatch,
    nextMatch,
    leaveChat,
    sendMessage,
    remoteStreamReady
  };
}

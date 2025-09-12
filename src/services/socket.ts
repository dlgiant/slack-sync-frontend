import { io, Socket } from 'socket.io-client';

// Use environment variable for backend URL, fallback to localhost
const SOCKET_URL = process.env.REACT_APP_BACKEND_URL || 'http://localhost:3001';

let socket: Socket | null = null;

export const setupSocket = (): Socket => {
  if (!socket) {
    console.log('Connecting to WebSocket at:', SOCKET_URL);
    socket = io(SOCKET_URL, {
      transports: ['polling', 'websocket'], // Start with polling for ngrok, then upgrade to websocket
      withCredentials: true,
      extraHeaders: {
        'ngrok-skip-browser-warning': 'true'
      },
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });

    socket.on('connect', () => {
      console.log('✅ Connected to WebSocket server');
      if (socket) {
        console.log('Socket ID:', socket.id);
        console.log('Transport:', socket.io?.engine?.transport?.name);
      } else {
        console.log('❌ Socket is undefined');  
      }
    });

    socket.on('disconnect', (reason) => {
      console.log('❌ Disconnected from WebSocket server:', reason);
    });

    socket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error.message);
    });

    socket.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
    });
    
    // Test event listener
    socket.on('test', (data) => {
      console.log('📨 Test event received:', data);
    });
  }

  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
  }
};

export default setupSocket;
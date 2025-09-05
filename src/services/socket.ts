import { io, Socket } from 'socket.io-client';

// Determine the correct backend URL based on environment
const getSocketUrl = () => {
  // Use environment variable if set
  if (process.env.REACT_APP_BACKEND_URL) {
    return process.env.REACT_APP_BACKEND_URL;
  }
  
  // If we're on Vercel deployment, use the Railway URL
  if (window.location.hostname === 'mandrel-slack.vercel.app' || 
      window.location.hostname.includes('vercel.app')) {
    return 'https://mandrel-slack-backend-production.up.railway.app';
  }
  
  // If we're on localhost:3000, use ngrok for local development
  if (window.location.hostname === 'localhost' && window.location.port === '3000') {
    return 'https://mature-badly-beagle.ngrok-free.app';
  }
  
  // Default to localhost backend
  return 'http://localhost:3001';
};

const SOCKET_URL = getSocketUrl();

let socket: Socket | null = null;

export const setupSocket = (): Socket => {
  if (!socket) {
    console.log('Connecting to WebSocket at:', SOCKET_URL);
    socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'], // Try WebSocket first, fallback to polling
      withCredentials: true,
    });

    socket.on('connect', () => {
      console.log('Connected to WebSocket server');
    });

    socket.on('disconnect', () => {
      console.log('Disconnected from WebSocket server');
    });

    socket.on('error', (error) => {
      console.error('WebSocket error:', error);
    });
  }

  return socket;
};

export const disconnectSocket = (): void => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export default setupSocket;
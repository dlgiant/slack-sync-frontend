import React, { createContext, useState, useContext, useEffect } from 'react';
import { setupSocket } from '../services/socket';
import { Socket } from 'socket.io-client';

interface WebSocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const WebSocketContext = createContext<WebSocketContextType>({
  socket: null,
  isConnected: false,
});

export const useWebSocket = () => useContext(WebSocketContext);

export const WebSocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    console.log('🔌 Initializing WebSocket connection in context');
    const socketInstance = setupSocket();
    setSocket(socketInstance);

    socketInstance.on('connect', () => {
      console.log('✅ WebSocket connected in context');
      setIsConnected(true);
    });

    socketInstance.on('disconnect', () => {
      console.log('❌ WebSocket disconnected in context');
      setIsConnected(false);
    });

    socketInstance.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error in context:', error.message);
      setIsConnected(false);
    });

    return () => {
      console.log('🔌 Cleaning up WebSocket context');
      // Don't disconnect in development to prevent React StrictMode issues
    };
  }, []);

  return (
    <WebSocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </WebSocketContext.Provider>
  );
};

export default WebSocketContext;
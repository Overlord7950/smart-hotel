import { createContext, useContext, ReactNode } from 'react';
import { useSocket, UseSocketOptions } from '../hooks/useSocket';

interface SocketContextValue {
  socket: any;
  subscribeToRooms: (roomIds: number[]) => void;
  unsubscribeFromRooms: (roomIds: number[]) => void;
}

const SocketContext = createContext<SocketContextValue | null>(null);

interface SocketProviderProps extends UseSocketOptions {
  children: ReactNode;
}

export function SocketProvider({ children, ...socketOptions }: SocketProviderProps) {
  const { socket, subscribeToRooms, unsubscribeFromRooms } = useSocket(socketOptions);

  return (
    <SocketContext.Provider value={{ socket, subscribeToRooms, unsubscribeFromRooms }}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSocketContext() {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocketContext must be used within SocketProvider');
  }
  return context;
}

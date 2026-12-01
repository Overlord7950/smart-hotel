import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';

const SOCKET_URL = `${window.location.protocol}//${window.location.hostname}:5000`;

export interface UseSocketOptions {
  roomJoined?: string;
  onRoomStatusUpdate?: (data: any) => void;
  onAdminNotification?: (data: any) => void;
  onCleaningUpdate?: (data: any) => void;
  token?: string | null;
}

export function useSocket(options: UseSocketOptions = {}) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const optionsRef = useRef(options);
  optionsRef.current = options;

  useEffect(() => {
    const s = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      auth: optionsRef.current.token ? { token: optionsRef.current.token } : {}
    });

    s.on('connect', () => {
      if (optionsRef.current.roomJoined) {
        s.emit('join_reception', optionsRef.current.roomJoined);
      }
    });

    s.on('room_status_updated', (data: any) => {
      optionsRef.current.onRoomStatusUpdate?.(data);
    });

    s.on('admin:notification', (data: any) => {
      optionsRef.current.onAdminNotification?.(data);
    });

    s.on('cleaning:updated', (data: any) => {
      optionsRef.current.onCleaningUpdate?.(data);
    });

    setSocket(s);

    return () => {
      s.off('room_status_updated');
      s.off('admin:notification');
      s.off('cleaning:updated');
      s.disconnect();
      setSocket(null);
    };
  }, []);

  const subscribeToRooms = (roomIds: number[]) => {
    socket?.emit('subscribe_rooms', roomIds);
  };

  const unsubscribeFromRooms = (roomIds: number[]) => {
    socket?.emit('unsubscribe_rooms', roomIds);
  };

  return {
    socket,
    subscribeToRooms,
    unsubscribeFromRooms
  };
}

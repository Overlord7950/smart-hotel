import { useEffect, useRef } from 'react';

export type RoomStatus = 'green' | 'red' | 'orange' | 'yellow' | 'gray';

export interface RoomStatusUpdate {
  room_id?: number;
  room_number: string;
  status: RoomStatus;
  available_until?: string | null;
}

const CHANNEL_NAME = 'hotel_sync';
const STORAGE_KEY = 'hotel_room_update';

export function broadcastRoomUpdate(update: RoomStatusUpdate): void {
  try {
    const channel = new BroadcastChannel(CHANNEL_NAME);
    channel.postMessage(update);
    channel.close();
  } catch {
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...update, ts: Date.now() }));
  } catch {
  }
}

export function useRoomSync(onUpdate: (update: RoomStatusUpdate) => void): void {
  const handlerRef = useRef(onUpdate);
  handlerRef.current = onUpdate;

  useEffect(() => {
    const apply = (data: any) => {
      if (data && typeof data.room_number === 'string' && typeof data.status === 'string') {
        handlerRef.current(data as RoomStatusUpdate);
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(CHANNEL_NAME);
      channel.onmessage = (e) => apply(e.data);
    } catch {
      channel = null;
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        try {
          apply(JSON.parse(e.newValue));
        } catch {
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  }, []);
}

export function localDateString(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export const PHONE_DIGITS_REGEX = /^\d{9}$/;

const CLEANING_CHANNEL = 'hotel_cleaning';
const CLEANING_STORAGE_KEY = 'hotel_cleaning_update';

export interface CleaningSyncMessage {
  id: number;
  room_number: string;
  scheduled_date: string;
  scheduled_time: string;
  status: string;
  source?: string;
  kind?: string;
}

export function broadcastCleaningUpdate(message: CleaningSyncMessage): void {
  try {
    const channel = new BroadcastChannel(CLEANING_CHANNEL);
    channel.postMessage(message);
    channel.close();
  } catch {
  }
  try {
    localStorage.setItem(CLEANING_STORAGE_KEY, JSON.stringify({ ...message, ts: Date.now() }));
  } catch {
  }
}

export function useCleaningSync(onMessage: (message: CleaningSyncMessage) => void): void {
  const handlerRef = useRef(onMessage);
  handlerRef.current = onMessage;

  useEffect(() => {
    const apply = (data: any) => {
      if (data && typeof data.id === 'number' && typeof data.room_number === 'string') {
        handlerRef.current(data as CleaningSyncMessage);
      }
    };

    let channel: BroadcastChannel | null = null;
    try {
      channel = new BroadcastChannel(CLEANING_CHANNEL);
      channel.onmessage = (e) => apply(e.data);
    } catch {
      channel = null;
    }

    const handleStorage = (e: StorageEvent) => {
      if (e.key === CLEANING_STORAGE_KEY && e.newValue) {
        try {
          apply(JSON.parse(e.newValue));
        } catch {
        }
      }
    };

    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      channel?.close();
    };
  }, []);
}

import { create } from 'zustand';

export interface Room {
  id: number;
  room_number: string;
  floor: number;
  status: 'green' | 'red' | 'orange' | 'yellow' | 'gray';
  available_until?: Date;
  room_type_id: number;
  room_type_name: string;
  base_price: number;
  capacity: number;
}

interface RoomsState {
  rooms: Room[];
  loading: boolean;
  error: string | null;
  setRooms: (rooms: Room[]) => void;
  updateRoomStatus: (roomId: number, status: string, availableUntil?: Date) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
}

export const useRoomsStore = create<RoomsState>((set) => ({
  rooms: [],
  loading: false,
  error: null,

  setRooms: (rooms) => set({ rooms, loading: false, error: null }),

  updateRoomStatus: (roomId, status, availableUntil) =>
    set((state) => ({
      rooms: state.rooms.map((room) =>
        room.id === roomId
          ? {
              ...room,
              status: status as Room['status'],
              available_until: availableUntil
            }
          : room
      )
    })),

  setLoading: (loading) => set({ loading }),

  setError: (error) => set({ error, loading: false })
}));

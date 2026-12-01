import { useEffect, useCallback } from 'react';
import { useRoomsStore, Room } from '../store/roomsStore';
import { useSocket } from '../hooks/useSocket';

const STATUS_COLORS: Record<string, string> = {
  green: '#4CAF50',
  red: '#F44336',
  orange: '#FF9800',
  yellow: '#FFEB3B',
  gray: '#9E9E9E'
};

const STATUS_LABELS: Record<string, Record<string, string>> = {
  green: { ru: 'Свободен', en: 'Available', uz: 'Bo\'sh' },
  red: { ru: 'Занят', en: 'Occupied', uz: 'Band' },
  orange: { ru: 'На уборке', en: 'Cleaning', uz: 'Tozalash' },
  yellow: { ru: 'Забронирован', en: 'Reserved', uz: 'Band qilingan' },
  gray: { ru: 'Ремонт', en: 'Repair', uz: 'Ta\'mirlash' }
};

interface RoomGridProps {
  token: string | null;
  lang?: 'ru' | 'en' | 'uz';
}

export function RoomGrid({ token, lang = 'ru' }: RoomGridProps) {
  const { rooms, setRooms, updateRoomStatus, loading, error, setLoading, setError } = useRoomsStore();

  const handleRoomStatusUpdate = useCallback((data: {
    room_id: number;
    status: string;
    available_until?: Date;
  }) => {
    updateRoomStatus(data.room_id, data.status, data.available_until);
  }, [updateRoomStatus]);

  const handleAdminNotification = useCallback((notification: any) => {
    console.log('Notification:', notification.message[lang]);
  }, [lang]);

  useSocket({
    token,
    onRoomStatusUpdate: handleRoomStatusUpdate,
    onAdminNotification: handleAdminNotification
  });

  useEffect(() => {
    async function fetchRooms() {
      setLoading(true);
      try {
        const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:5000';
        const response = await fetch(`${apiUrl}/api/v1/rooms?lang=${lang}`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        });
        const result = await response.json();
        if (result.success) {
          setRooms(result.data);
        } else {
          setError('Failed to load rooms');
        }
      } catch (err) {
        setError('Network error');
      }
    }

    fetchRooms();
  }, [lang, token, setRooms, setLoading, setError]);

  if (loading) {
    return <div style={{ padding: '20px', textAlign: 'center' }}>Загрузка...</div>;
  }

  if (error) {
    return <div style={{ padding: '20px', color: 'red' }}>Ошибка: {error}</div>;
  }

  const roomsByFloor: Record<number, Room[]> = {};
  rooms.forEach((room) => {
    if (!roomsByFloor[room.floor]) {
      roomsByFloor[room.floor] = [];
    }
    roomsByFloor[room.floor].push(room);
  });

  return (
    <div style={{ padding: '20px' }}>
      <h1 style={{ marginBottom: '20px' }}>Шахматка номеров</h1>

      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
        {Object.entries(STATUS_COLORS).map(([status, color]) => (
          <div key={status} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{ width: '20px', height: '20px', backgroundColor: color, borderRadius: '4px' }} />
            <span>{STATUS_LABELS[status][lang]}</span>
          </div>
        ))}
      </div>

      {Object.entries(roomsByFloor).map(([floor, floorRooms]) => (
        <div key={floor} style={{ marginBottom: '30px' }}>
          <h2 style={{ marginBottom: '10px' }}>Этаж {floor}</h2>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {floorRooms.map((room) => (
              <div
                key={room.id}
                style={{
                  width: '120px',
                  padding: '15px',
                  backgroundColor: STATUS_COLORS[room.status],
                  borderRadius: '8px',
                  color: room.status === 'yellow' ? '#000' : '#fff',
                  cursor: 'pointer',
                  transition: 'transform 0.2s, box-shadow 0.2s'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'scale(1.05)';
                  e.currentTarget.style.boxShadow = '0 4px 12px rgba(0,0,0,0.2)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'scale(1)';
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                <div style={{ fontWeight: 'bold', fontSize: '18px', marginBottom: '5px' }}>
                  {room.room_number}
                </div>
                <div style={{ fontSize: '12px' }}>
                  {room.room_type_name}
                </div>
                <div style={{ fontSize: '11px', marginTop: '5px', opacity: 0.9 }}>
                  {STATUS_LABELS[room.status][lang]}
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

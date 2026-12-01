import { Server as HttpServer } from 'http';
import { Server, Socket } from 'socket.io';
import jwt from 'jsonwebtoken';

export interface RoomUpdateData {
  room_id: number;
  room_number: string;
  old_status: string;
  new_status: string;
  updated_by: {
    id: number;
    name: string;
    role: string;
  };
  timestamp: Date;
  booking_id?: number;
  available_until?: string | Date | null;
}

export interface AdminNotification {
  type: 'booking_created' | 'booking_cancelled' | 'booking_checked_in' | 'room_status_changed' | 'payment_received' | 'cleaning_requested' | 'cleaning_updated';
  title: {
    ru: string;
    en: string;
    uz: string;
  };
  message: {
    ru: string;
    en: string;
    uz: string;
  };
  data: any;
  timestamp: Date;
}

let io: Server | null = null;

export function initializeWebSocket(httpServer: HttpServer): Server {
  io = new Server(httpServer, {
    cors: {
      origin: '*',
      methods: ['GET', 'POST']
    },
    transports: ['websocket', 'polling']
  });

  io.on('connection', (socket: Socket) => {
    socket.on('join_reception', (room: string) => {
      if (room !== 'reception_room') return;
      const token = (socket.handshake.auth as { token?: string } | undefined)?.token;
      if (!token) return;
      try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'default-secret') as { role?: string };
        if (decoded.role === 'admin' || decoded.role === 'receptionist') socket.join(room);
      } catch {
      }
    });
  });

  return io;
}

export function getIO(): Server | null {
  return io;
}

export function notifyRoomStatusChange(data: RoomUpdateData): void {
  if (!io) return;
  io.emit('room_status_updated', {
    room_id: data.room_id,
    room_number: data.room_number,
    status: data.new_status,
    old_status: data.old_status,
    available_until: data.available_until || null,
    booking_id: data.booking_id || null,
    updated_by: data.updated_by.role,
    timestamp: data.timestamp
  });
}

function emitAdmin(notification: AdminNotification): void {
  if (!io) return;
  io.to('reception_room').emit('admin:notification', notification);
}

export function notifyBookingCreated(bookingData: any): void {
  emitAdmin({
    type: 'booking_created',
    title: { ru: 'Новое бронирование', en: 'New booking', uz: 'Yangi bron' },
    message: {
      ru: `Номер ${bookingData.room_number}: ${bookingData.guest_name}`,
      en: `Room ${bookingData.room_number}: ${bookingData.guest_name}`,
      uz: `Xona ${bookingData.room_number}: ${bookingData.guest_name}`
    },
    data: bookingData,
    timestamp: new Date()
  });
}

export function notifyBookingCancelled(bookingData: any): void {
  emitAdmin({
    type: 'booking_cancelled',
    title: { ru: 'Бронирование отменено', en: 'Booking cancelled', uz: 'Bron bekor qilindi' },
    message: {
      ru: `Номер ${bookingData.room_number}`,
      en: `Room ${bookingData.room_number}`,
      uz: `Xona ${bookingData.room_number}`
    },
    data: bookingData,
    timestamp: new Date()
  });
}

export function notifyBookingCheckedIn(bookingData: any): void {
  emitAdmin({
    type: 'booking_checked_in',
    title: { ru: 'Гость заселён', en: 'Guest checked in', uz: 'Mehmon joylashtirildi' },
    message: {
      ru: `Номер ${bookingData.room_number}: остаток 80% оплачен`,
      en: `Room ${bookingData.room_number}: remaining 80% paid`,
      uz: `Xona ${bookingData.room_number}: qoldiq 80% to'langan`
    },
    data: bookingData,
    timestamp: new Date()
  });
}

export function notifyPaymentReceived(paymentData: any): void {
  emitAdmin({
    type: 'payment_received',
    title: { ru: 'Оплата получена', en: 'Payment received', uz: 'To\'lov qabul qilindi' },
    message: {
      ru: `Бронирование #${paymentData.booking_id}`,
      en: `Booking #${paymentData.booking_id}`,
      uz: `Bron #${paymentData.booking_id}`
    },
    data: paymentData,
    timestamp: new Date()
  });
}

export type CleaningEventKind = 'requested' | 'rescheduled' | 'scheduled' | 'cancelled' | 'status';

export function notifyCleaningUpdate(request: any, kind: CleaningEventKind): void {
  if (!io) return;
  const payload = {
    id: request.id,
    room_id: request.room_id,
    room_number: request.room_number,
    booking_id: request.booking_id,
    scheduled_date: request.scheduled_date,
    scheduled_time: request.scheduled_time,
    status: request.status,
    source: request.source,
    kind,
    timestamp: new Date()
  };
  io.emit('cleaning:updated', payload);

  const isGuestRequest = kind === 'requested' || kind === 'rescheduled';
  emitAdmin({
    type: isGuestRequest ? 'cleaning_requested' : 'cleaning_updated',
    title: isGuestRequest
      ? { ru: 'Запрос уборки', en: 'Cleaning request', uz: "Tozalash so'rovi" }
      : { ru: 'Уборка обновлена', en: 'Cleaning updated', uz: 'Tozalash yangilandi' },
    message: {
      ru: `Номер ${request.room_number}: ${request.scheduled_date} ${request.scheduled_time}`,
      en: `Room ${request.room_number}: ${request.scheduled_date} ${request.scheduled_time}`,
      uz: `Xona ${request.room_number}: ${request.scheduled_date} ${request.scheduled_time}`
    },
    data: { ...payload, guest_name: request.guest_name, note: request.note },
    timestamp: new Date()
  });
}

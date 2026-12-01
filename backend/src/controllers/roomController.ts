import { Request, Response } from 'express';
import { RoomModel } from '../models/Room.js';
import { BookingModel } from '../models/Booking.js';
import { notifyRoomStatusChange } from '../websocket/index.js';
import { verifyAdminPassword } from './adminAuthController.js';

const VALID_STATUSES = ['green', 'red', 'orange', 'yellow', 'gray'];

const INTERNAL_ERROR = {
  success: false,
  error: {
    code: 'INTERNAL_ERROR',
    message_ru: 'Внутренняя ошибка сервера',
    message_en: 'Internal server error',
    message_uz: 'Ichki server xatosi'
  }
};

const ROOM_NOT_FOUND = {
  success: false,
  error: {
    code: 'ROOM_NOT_FOUND',
    message_ru: 'Номер не найден',
    message_en: 'Room not found',
    message_uz: 'Xona topilmadi'
  }
};

export class RoomController {
  static async getAll(req: Request, res: Response) {
    try {
      const rooms = await RoomModel.getAll((req.query.lang as string) || 'ru');
      return res.json({ success: true, data: rooms, count: rooms.length });
    } catch (error) {
      console.error('Rooms error:', error);
      return res.status(500).json(INTERNAL_ERROR);
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const room = await RoomModel.getById(parseInt(req.params.id), (req.query.lang as string) || 'ru');
      if (!room) {
        return res.status(404).json(ROOM_NOT_FOUND);
      }
      return res.json({ success: true, data: room });
    } catch (error) {
      return res.status(500).json(INTERNAL_ERROR);
    }
  }

  static async getByType(req: Request, res: Response) {
    try {
      const rooms = await RoomModel.getByType(parseInt(req.params.typeId), (req.query.lang as string) || 'ru');
      return res.json({ success: true, data: rooms, count: rooms.length });
    } catch (error) {
      return res.status(500).json(INTERNAL_ERROR);
    }
  }

  static async getCurrentBooking(req: Request, res: Response) {
    try {
      const roomId = parseInt(req.params.id);
      const room = await RoomModel.getById(roomId, (req.query.lang as string) || 'ru');
      if (!room) {
        return res.status(404).json(ROOM_NOT_FOUND);
      }
      const booking = await BookingModel.getCurrentBookingForRoom(roomId);
      return res.json({ success: true, data: { room, booking } });
    } catch (error) {
      console.error('Current booking error:', error);
      return res.status(500).json(INTERNAL_ERROR);
    }
  }

  static async updateStatus(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const { status, available_until, admin_password } = req.body;

      if (!status || !VALID_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message_ru: 'Укажите корректный статус (green, red, orange, yellow, gray)',
            message_en: 'Specify a valid status (green, red, orange, yellow, gray)',
            message_uz: 'To\'g\'ri statusni ko\'rsating (green, red, orange, yellow, gray)'
          }
        });
      }

      const current = await RoomModel.getById(id);
      if (!current) {
        return res.status(404).json(ROOM_NOT_FOUND);
      }

      let confirmed = false;
      if (current.status === 'red' && status !== 'red') {
        const check = verifyAdminPassword(req, admin_password);
        if (!check.ok) {
          return res.status(check.status).json(check.body);
        }
        confirmed = true;
      }

      const room = await RoomModel.updateStatus(id, status, available_until, confirmed);
      if (!room) {
        return res.status(404).json(ROOM_NOT_FOUND);
      }
      if ('needs_confirmation' in room) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'CONFIRMATION_REQUIRED',
            message_ru: 'Номер занят. Подтвердите освобождение паролем администратора',
            message_en: 'The room is occupied. Confirm release with the administrator password',
            message_uz: "Xona band. Bo'shatishni administrator paroli bilan tasdiqlang"
          }
        });
      }

      notifyRoomStatusChange({
        room_id: room.id,
        room_number: room.room_number,
        old_status: room.old_status,
        new_status: room.status,
        updated_by: {
          id: req.user?.id || 0,
          name: req.user?.phone || 'System',
          role: req.user?.role || 'system'
        },
        timestamp: new Date(),
        available_until: room.available_until
      });

      return res.json({ success: true, data: room });
    } catch (error) {
      console.error('Room status error:', error);
      return res.status(500).json(INTERNAL_ERROR);
    }
  }
}

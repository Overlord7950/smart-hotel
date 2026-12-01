import { Request, Response } from 'express';
import { CleaningModel, CLEANING_STATUSES, CleaningStatus } from '../models/Cleaning.js';
import { RoomModel } from '../models/Room.js';
import { notifyCleaningUpdate, notifyRoomStatusChange } from '../websocket/index.js';

type Messages = { ru: string; en: string; uz: string };

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MIN_TIME = '08:00';
const MAX_TIME = '21:00';

function sendError(res: Response, status: number, code: string, messages: Messages) {
  return res.status(status).json({
    success: false,
    error: { code, message_ru: messages.ru, message_en: messages.en, message_uz: messages.uz }
  });
}

const INTERNAL: Messages = {
  ru: 'Внутренняя ошибка сервера',
  en: 'Internal server error',
  uz: 'Ichki server xatosi'
};

function todayLocal(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}

function nowTimeLocal(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}

function validateSchedule(res: Response, date: unknown, time: unknown): date is string {
  if (typeof date !== 'string' || !DATE_REGEX.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    sendError(res, 400, 'INVALID_CLEANING_DATE', {
      ru: 'Укажите корректную дату уборки',
      en: 'Provide a valid cleaning date',
      uz: 'Tozalash sanasini to\'g\'ri kiriting'
    });
    return false;
  }
  if (typeof time !== 'string' || !TIME_REGEX.test(time) || time < MIN_TIME || time > MAX_TIME) {
    sendError(res, 400, 'INVALID_CLEANING_TIME', {
      ru: `Время уборки: с ${MIN_TIME} до ${MAX_TIME}`,
      en: `Cleaning time: from ${MIN_TIME} to ${MAX_TIME}`,
      uz: `Tozalash vaqti: ${MIN_TIME} dan ${MAX_TIME} gacha`
    });
    return false;
  }
  const today = todayLocal();
  if (date < today || (date === today && time < nowTimeLocal())) {
    sendError(res, 400, 'CLEANING_IN_PAST', {
      ru: 'Время уборки не может быть в прошлом',
      en: 'Cleaning time cannot be in the past',
      uz: 'Tozalash vaqti o\'tmishda bo\'lishi mumkin emas'
    });
    return false;
  }
  return true;
}

function normalizeNote(note: unknown): string | null {
  if (typeof note !== 'string') return null;
  const trimmed = note.trim().slice(0, 300);
  return trimmed.length > 0 ? trimmed : null;
}

export class CleaningController {
  static async requestByGuest(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', {
          ru: 'Требуется авторизация',
          en: 'Authorization required',
          uz: 'Avtorizatsiya talab qilinadi'
        });
      }

      const bookingId = parseInt(req.body?.booking_id);
      const { date, time } = req.body || {};
      if (!Number.isInteger(bookingId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Не выбран номер для уборки',
          en: 'No room selected for cleaning',
          uz: 'Tozalash uchun xona tanlanmagan'
        });
      }
      if (!validateSchedule(res, date, time)) return;

      const booking = await CleaningModel.getGuestBooking(bookingId, userId);
      if (!booking) {
        return sendError(res, 404, 'BOOKING_NOT_FOUND', {
          ru: 'Бронирование не найдено',
          en: 'Booking not found',
          uz: 'Bron topilmadi'
        });
      }
      if (booking.status !== 'checked_in') {
        return sendError(res, 400, 'CLEANING_REQUIRES_CHECK_IN', {
          ru: 'Запрос уборки доступен только после заселения',
          en: 'Cleaning can be requested only after check-in',
          uz: 'Tozalashni faqat joylashgandan keyin so\'rash mumkin'
        });
      }
      if (date > booking.check_out_date) {
        return sendError(res, 400, 'CLEANING_OUTSIDE_STAY', {
          ru: 'Дата уборки должна быть в пределах проживания',
          en: 'Cleaning date must be within your stay',
          uz: 'Tozalash sanasi yashash muddati ichida bo\'lishi kerak'
        });
      }

      const { request, created } = await CleaningModel.upsertGuestRequest({
        roomId: booking.room_id,
        bookingId,
        userId,
        date,
        time,
        note: normalizeNote(req.body?.note)
      });

      notifyCleaningUpdate(request, created ? 'requested' : 'rescheduled');
      return res.status(created ? 201 : 200).json({ success: true, data: request, created });
    } catch (error) {
      console.error('Cleaning request error:', error);
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async listMine(req: Request, res: Response) {
    try {
      const rows = await CleaningModel.listForGuest(req.user!.id);
      return res.json({ success: true, data: rows });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async cancelByGuest(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const request = await CleaningModel.getById(id);
      if (!request || !request.booking_id) {
        return sendError(res, 404, 'CLEANING_NOT_FOUND', {
          ru: 'Запрос уборки не найден',
          en: 'Cleaning request not found',
          uz: 'Tozalash so\'rovi topilmadi'
        });
      }
      const booking = await CleaningModel.getGuestBooking(request.booking_id, req.user!.id);
      if (!booking) {
        return sendError(res, 404, 'CLEANING_NOT_FOUND', {
          ru: 'Запрос уборки не найден',
          en: 'Cleaning request not found',
          uz: 'Tozalash so\'rovi topilmadi'
        });
      }
      if (!['pending', 'accepted'].includes(request.status)) {
        return sendError(res, 400, 'CLEANING_CANNOT_BE_CANCELLED', {
          ru: 'Этот запрос уже нельзя отменить',
          en: 'This request can no longer be cancelled',
          uz: 'Bu so\'rovni endi bekor qilib bo\'lmaydi'
        });
      }
      const result = await CleaningModel.updateStatus(id, 'cancelled');
      if (result) notifyCleaningUpdate(result.request, 'cancelled');
      return res.json({ success: true, data: result?.request });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async listForReception(_req: Request, res: Response) {
    try {
      const rows = await CleaningModel.listForReception();
      return res.json({ success: true, data: rows });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async getForRoom(req: Request, res: Response) {
    try {
      const request = await CleaningModel.getActiveForRoom(parseInt(req.params.roomId));
      return res.json({ success: true, data: request });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async scheduleForRoom(req: Request, res: Response) {
    try {
      const roomId = parseInt(req.params.roomId);
      const { date, time, set_orange } = req.body || {};
      if (!validateSchedule(res, date, time)) return;

      const room = await RoomModel.getById(roomId);
      if (!room) {
        return sendError(res, 404, 'ROOM_NOT_FOUND', { ru: 'Номер не найден', en: 'Room not found', uz: 'Xona topilmadi' });
      }
      if (set_orange && room.status === 'red') {
        return sendError(res, 409, 'ROOM_OCCUPIED_CLEANING', {
          ru: 'Номер занят гостем: уборка назначается без смены статуса',
          en: 'The room is occupied: cleaning is scheduled without changing the status',
          uz: 'Xona band: tozalash statusni o\'zgartirmasdan belgilanadi'
        });
      }

      const { request, created } = await CleaningModel.upsertReceptionSchedule({
        roomId,
        userId: req.user?.id || null,
        date,
        time,
        note: normalizeNote(req.body?.note)
      });

      let roomStatus = room.status;
      if (set_orange && room.status !== 'orange') {
        const updated = await RoomModel.updateStatus(roomId, 'orange', null);
        if (updated && !('needs_confirmation' in updated)) {
          roomStatus = updated.status;
          notifyRoomStatusChange({
            room_id: roomId,
            room_number: room.room_number,
            old_status: updated.old_status,
            new_status: 'orange',
            updated_by: { id: req.user?.id || 0, name: req.user?.phone || 'Reception', role: req.user?.role || 'receptionist' },
            timestamp: new Date()
          });
        }
      }

      const fresh = { ...request, room_status: roomStatus };
      notifyCleaningUpdate(fresh, 'scheduled');
      return res.json({ success: true, data: fresh, created });
    } catch (error) {
      console.error('Cleaning schedule error:', error);
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async updateStatus(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const status = req.body?.status as CleaningStatus;
      if (!CLEANING_STATUSES.includes(status)) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Некорректный статус уборки',
          en: 'Invalid cleaning status',
          uz: 'Tozalash holati noto\'g\'ri'
        });
      }
      const result = await CleaningModel.updateStatus(id, status);
      if (!result) {
        return sendError(res, 404, 'CLEANING_NOT_FOUND', {
          ru: 'Запрос уборки не найден',
          en: 'Cleaning request not found',
          uz: 'Tozalash so\'rovi topilmadi'
        });
      }
      if (result.roomChange) {
        notifyRoomStatusChange({
          room_id: result.roomChange.room_id,
          room_number: result.request.room_number,
          old_status: result.roomChange.old_status,
          new_status: result.roomChange.new_status,
          updated_by: { id: req.user?.id || 0, name: req.user?.phone || 'Reception', role: req.user?.role || 'receptionist' },
          timestamp: new Date()
        });
      }
      notifyCleaningUpdate(result.request, 'status');
      return res.json({ success: true, data: result.request, room_change: result.roomChange });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }
}

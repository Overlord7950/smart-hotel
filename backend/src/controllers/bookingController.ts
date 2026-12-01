import { Request, Response } from 'express';
import { BookingModel, BookingData, ONLINE_PAYMENT_METHODS, WALK_IN_PAYMENT_METHODS } from '../models/Booking.js';
import { UserModel } from '../models/User.js';

const PHONE_REGEX = /^\+998\d{9}$/;
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

type Messages = { ru: string; en: string; uz: string };

function sendError(res: Response, status: number, code: string, messages: Messages) {
  return res.status(status).json({
    success: false,
    error: {
      code,
      message_ru: messages.ru,
      message_en: messages.en,
      message_uz: messages.uz
    }
  });
}

const UNAUTHORIZED: Messages = {
  ru: 'Требуется авторизация',
  en: 'Authorization required',
  uz: 'Avtorizatsiya talab qilinadi'
};

const INTERNAL: Messages = {
  ru: 'Внутренняя ошибка сервера',
  en: 'Internal server error',
  uz: 'Ichki server xatosi'
};

function todayLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function isValidDate(value: unknown): value is string {
  return typeof value === 'string' && DATE_REGEX.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

function validateStay(res: Response, checkIn: unknown, checkOut: unknown): boolean {
  if (!isValidDate(checkIn) || !isValidDate(checkOut)) {
    sendError(res, 400, 'INVALID_DATE', {
      ru: 'Укажите корректные даты заезда и выезда (ГГГГ-ММ-ДД)',
      en: 'Provide valid check-in and check-out dates (YYYY-MM-DD)',
      uz: 'To\'g\'ri kirish va chiqish sanalarini kiriting (YYYY-MM-DD)'
    });
    return false;
  }

  if (checkIn < todayLocal()) {
    sendError(res, 400, 'INVALID_DATE', {
      ru: 'Дата заезда не может быть в прошлом',
      en: 'Check-in date cannot be in the past',
      uz: 'Kirish sanasi o\'tmishda bo\'lishi mumkin emas'
    });
    return false;
  }

  if (checkOut <= checkIn) {
    sendError(res, 400, 'INVALID_DATE', {
      ru: 'Дата выезда должна быть позже даты заезда',
      en: 'Check-out date must be after check-in date',
      uz: 'Chiqish sanasi kirish sanasidan keyin bo\'lishi kerak'
    });
    return false;
  }

  return true;
}

function validatePaymentMethod(res: Response, method: unknown, allowed: string[]): boolean {
  if (typeof method !== 'string' || !allowed.includes(method)) {
    sendError(res, 400, 'PAYMENT_METHOD_REQUIRED', {
      ru: 'Выберите способ оплаты предоплаты 20%',
      en: 'Choose a payment method for the 20% prepayment',
      uz: "20% oldindan to'lov uchun to'lov usulini tanlang"
    });
    return false;
  }
  return true;
}

function validateGuest(res: Response, guestName: unknown, guestPhone: unknown): boolean {
  if (typeof guestName !== 'string' || guestName.trim().length < 3) {
    sendError(res, 400, 'GUEST_NAME_REQUIRED', {
      ru: 'Укажите ФИО гостя',
      en: 'Guest full name is required',
      uz: 'Mehmonning F.I.Sh. kiritilishi shart'
    });
    return false;
  }

  if (typeof guestPhone !== 'string' || !PHONE_REGEX.test(guestPhone)) {
    sendError(res, 400, 'INVALID_PHONE_FORMAT', {
      ru: 'Неверный формат телефона. Используйте +998XXXXXXXXX (9 цифр после +998)',
      en: 'Invalid phone format. Use +998XXXXXXXXX (9 digits after +998)',
      uz: 'Telefon formati noto\'g\'ri. +998XXXXXXXXX formatidan foydalaning (+998 dan keyin 9 ta raqam)'
    });
    return false;
  }

  return true;
}

export class BookingController {
  static async create(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
      }

      const { room_id, check_in_date, check_out_date, guests_count, services, special_requests, payment_method } = req.body;
      let { guest_name, guest_phone } = req.body;

      if (!room_id) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Заполните все обязательные поля',
          en: 'Fill in all required fields',
          uz: 'Barcha majburiy maydonlarni to\'ldiring'
        });
      }

      if (!guest_name || !guest_phone) {
        const profile = await UserModel.findById(userId);
        guest_name = guest_name || (profile ? `${profile.first_name} ${profile.last_name}` : '');
        guest_phone = guest_phone || profile?.phone || '';
      }

      if (!validateGuest(res, guest_name, guest_phone)) return;
      if (!validateStay(res, check_in_date, check_out_date)) return;
      if (!validatePaymentMethod(res, payment_method, ONLINE_PAYMENT_METHODS)) return;

      const bookingData: BookingData = {
        user_id: userId,
        room_id: parseInt(room_id),
        check_in_date,
        check_out_date,
        guests_count: Math.max(1, parseInt(guests_count) || 1),
        guest_name: String(guest_name).trim(),
        guest_phone,
        services: Array.isArray(services) ? services : [],
        special_requests,
        source: 'online',
        payment_method
      };

      const result = await BookingModel.createBooking(bookingData);

      return res.status(201).json({
        success: true,
        data: {
          ...result,
          message_ru: `Бронирование успешно создано. Предоплата 20%: ${result.prepaid_amount} сум`,
          message_en: `Booking successfully created. Prepayment 20%: ${result.prepaid_amount} UZS`,
          message_uz: `Bron muvaffaqiyatli yaratildi. Oldindan to'lov 20%: ${result.prepaid_amount} so'm`
        }
      });
    } catch (error: any) {
      return BookingController.handleBookingError(res, error);
    }
  }

  static async walkIn(req: Request, res: Response) {
    try {
      const { room_id, guest_name, guest_phone, check_in_date, check_out_date, guests_count, services } = req.body;
      const paymentMethod = req.body.payment_method || 'cash';

      if (!room_id) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Не выбран номер',
          en: 'Room is not selected',
          uz: 'Xona tanlanmagan'
        });
      }

      if (!validateGuest(res, guest_name, guest_phone)) return;
      if (!validateStay(res, check_in_date, check_out_date)) return;
      if (!validatePaymentMethod(res, paymentMethod, WALK_IN_PAYMENT_METHODS)) return;

      const existingUser = await UserModel.findByPhone(guest_phone);

      const result = await BookingModel.createBooking({
        user_id: existingUser ? existingUser.id : null,
        room_id: parseInt(room_id),
        check_in_date,
        check_out_date,
        guests_count: Math.max(1, parseInt(guests_count) || 1),
        guest_name: String(guest_name).trim(),
        guest_phone,
        services: Array.isArray(services) ? services : [],
        source: 'walk_in',
        payment_method: paymentMethod,
        actor: {
          id: req.user?.id || 0,
          name: req.user?.phone || 'Reception',
          role: req.user?.role || 'receptionist'
        }
      });

      return res.status(201).json({ success: true, data: result });
    } catch (error: any) {
      return BookingController.handleBookingError(res, error);
    }
  }

  static async getById(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
      }

      const booking = await BookingModel.getBookingById(parseInt(req.params.id), userId);
      if (!booking) {
        return sendError(res, 404, 'BOOKING_NOT_FOUND', {
          ru: 'Бронирование не найдено',
          en: 'Booking not found',
          uz: 'Bron topilmadi'
        });
      }

      return res.json({ success: true, data: booking });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async getUserBookings(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
      }

      const bookings = await BookingModel.getUserBookings(userId);
      return res.json({ success: true, data: bookings });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  static async cancel(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
      }

      const result = await BookingModel.cancelBooking(parseInt(req.params.id), userId);

      return res.json({
        success: true,
        data: result,
        message_ru: 'Бронирование успешно отменено',
        message_en: 'Booking successfully cancelled',
        message_uz: 'Bron muvaffaqiyatli bekor qilindi'
      });
    } catch (error: any) {
      return BookingController.handleBookingError(res, error);
    }
  }

  static async checkIn(req: Request, res: Response) {
    try {
      const bookingId = parseInt(req.params.id);
      const paymentMethod = req.body?.payment_method || 'cash';

      if (!Number.isInteger(bookingId)) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Некорректный номер бронирования',
          en: 'Invalid booking id',
          uz: 'Bron raqami noto\'g\'ri'
        });
      }
      if (!validatePaymentMethod(res, paymentMethod, WALK_IN_PAYMENT_METHODS)) return;

      const result = await BookingModel.checkInBooking(bookingId, paymentMethod, {
        id: req.user?.id || 0,
        name: req.user?.phone || 'Reception',
        role: req.user?.role || 'receptionist'
      });

      return res.json({
        success: true,
        data: {
          ...result,
          message_ru: `Гость заселён в номер ${result.room_number}. Остаток 80% оплачен: ${result.remaining_paid} сум`,
          message_en: `Guest checked in to room ${result.room_number}. Remaining 80% paid: ${result.remaining_paid} UZS`,
          message_uz: `Mehmon ${result.room_number}-xonaga joylashtirildi. Qoldiq 80% to'landi: ${result.remaining_paid} so'm`
        }
      });
    } catch (error: any) {
      return BookingController.handleBookingError(res, error);
    }
  }

  static async checkout(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return sendError(res, 401, 'UNAUTHORIZED', UNAUTHORIZED);
      }

      const result = await BookingModel.checkoutBooking(parseInt(req.params.id), userId);
      return res.json({ success: true, data: result });
    } catch (error: any) {
      return BookingController.handleBookingError(res, error);
    }
  }

  static async getAvailableRooms(req: Request, res: Response) {
    try {
      const { check_in_date, check_out_date, room_type_id } = req.query;

      if (!isValidDate(check_in_date) || !isValidDate(check_out_date)) {
        return sendError(res, 400, 'VALIDATION_ERROR', {
          ru: 'Укажите даты заезда и выезда',
          en: 'Specify check-in and check-out dates',
          uz: 'Kirish va chiqish sanalarini ko\'rsating'
        });
      }

      const roomTypeId = room_type_id ? parseInt(room_type_id as string) : undefined;
      const rooms = await BookingModel.getAvailableRooms(check_in_date, check_out_date, roomTypeId);

      return res.json({ success: true, data: rooms, count: rooms.length });
    } catch (error) {
      return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
    }
  }

  private static handleBookingError(res: Response, error: any) {
    const errorMap: Record<string, { status: number; messages: Messages }> = {
      ROOM_NOT_FOUND: {
        status: 404,
        messages: { ru: 'Номер не найден', en: 'Room not found', uz: 'Xona topilmadi' }
      },
      ROOM_UNDER_REPAIR: {
        status: 400,
        messages: { ru: 'Номер на ремонте', en: 'Room is under repair', uz: 'Xona ta\'mirda' }
      },
      ROOM_ALREADY_BOOKED: {
        status: 409,
        messages: { ru: 'Номер уже занят', en: 'Room is already occupied', uz: 'Xona allaqachon band' }
      },
      ROOM_NOT_AVAILABLE_UNTIL: {
        status: 409,
        messages: {
          ru: 'Номер недоступен до указанной даты',
          en: 'Room is not available until the specified date',
          uz: 'Xona belgilangan sanagacha mavjud emas'
        }
      },
      DOUBLE_BOOKING_DETECTED: {
        status: 409,
        messages: {
          ru: 'Номер уже забронирован на эти даты. Выберите другой номер или измените даты',
          en: 'Room is already booked for these dates. Choose another room or change dates',
          uz: 'Xona bu sanalar uchun allaqachon band qilingan. Boshqa xonani tanlang yoki sanalarni o\'zgartiring'
        }
      },
      BOOKING_NOT_FOUND: {
        status: 404,
        messages: { ru: 'Бронирование не найдено', en: 'Booking not found', uz: 'Bron topilmadi' }
      },
      BOOKING_CANNOT_BE_CANCELLED: {
        status: 400,
        messages: { ru: 'Бронирование нельзя отменить', en: 'Booking cannot be cancelled', uz: 'Bronni bekor qilib bo\'lmaydi' }
      },
      BOOKING_NOT_CHECKED_IN: {
        status: 400,
        messages: {
          ru: 'Выезд возможен только после заселения. Оплатите остаток 80% на ресепшн',
          en: 'Check-out is only possible after check-in. Pay the remaining 80% at reception',
          uz: 'Chiqish faqat joylashgandan keyin mumkin. Qoldiq 80% ni qabulxonada to\'lang'
        }
      },
      BOOKING_ALREADY_CHECKED_IN: {
        status: 409,
        messages: { ru: 'Гость уже заселён', en: 'Guest is already checked in', uz: 'Mehmon allaqachon joylashgan' }
      },
      BOOKING_CANNOT_BE_CHECKED_IN: {
        status: 400,
        messages: {
          ru: 'Заселение по этому бронированию невозможно',
          en: 'This booking cannot be checked in',
          uz: 'Bu bron bo\'yicha joylashtirish mumkin emas'
        }
      },
      CHECK_IN_TOO_EARLY: {
        status: 400,
        messages: {
          ru: 'Дата заезда ещё не наступила',
          en: 'The check-in date has not arrived yet',
          uz: 'Kirish sanasi hali kelmagan'
        }
      },
      BOOKING_EXPIRED: {
        status: 400,
        messages: {
          ru: 'Срок бронирования истёк',
          en: 'The booking period has expired',
          uz: 'Bron muddati tugagan'
        }
      },
      ROOM_OCCUPIED_BY_OTHER: {
        status: 409,
        messages: {
          ru: 'В номере проживает другой гость. Сначала оформите его выезд',
          en: 'Another guest occupies the room. Check them out first',
          uz: 'Xonada boshqa mehmon yashamoqda. Avval uning chiqishini rasmiylashtiring'
        }
      },
      BOOKING_CANNOT_BE_CHECKED_OUT: {
        status: 400,
        messages: {
          ru: 'Выезд по этому бронированию невозможен',
          en: 'This booking cannot be checked out',
          uz: 'Bu bron bo\'yicha chiqish mumkin emas'
        }
      }
    };

    const message: string = error?.message || '';

    if (message.startsWith('SERVICE_NOT_AVAILABLE')) {
      const serviceId = message.split(':')[1];
      return sendError(res, 400, 'SERVICE_NOT_AVAILABLE', {
        ru: `Услуга #${serviceId} недоступна`,
        en: `Service #${serviceId} is not available`,
        uz: `Xizmat #${serviceId} mavjud emas`
      });
    }

    const knownError = errorMap[message];
    if (knownError) {
      return sendError(res, knownError.status, message, knownError.messages);
    }

    console.error('Booking error:', error);
    return sendError(res, 500, 'INTERNAL_ERROR', INTERNAL);
  }
}

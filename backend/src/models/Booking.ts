import pool from '../config/database.js';
import { PoolClient } from 'pg';
import crypto from 'crypto';
import { notifyRoomStatusChange, notifyBookingCreated, notifyBookingCancelled, notifyBookingCheckedIn } from '../websocket/index.js';

export interface BookingData {
  user_id: number | null;
  room_id: number;
  check_in_date: string;
  check_out_date: string;
  guests_count: number;
  guest_name: string;
  guest_phone: string;
  services?: ServiceItem[];
  special_requests?: string;
  source?: 'online' | 'walk_in';
  payment_method?: string;
  actor?: { id: number; name: string; role: string };
}

export interface ServiceItem {
  service_id: number;
  quantity: number;
  service_date?: string;
}

export interface BookingResult {
  booking_id: number;
  room_id: number;
  room_number: string;
  check_in_date: string;
  check_out_date: string;
  nights: number;
  guest_name: string;
  guest_phone: string;
  total_amount: number;
  prepaid_amount: number;
  remaining_amount: number;
  status: string;
  payment: PaymentInfo;
  room_status: string;
}

export interface PaymentInfo {
  prepayment_status: 'paid';
  method: string;
  transaction_id: string;
  paid_at: string;
  prepaid_amount: number;
  remaining_amount: number;
  remaining_status: 'pending' | 'paid';
  remaining_transaction_id: string | null;
}

export const ONLINE_PAYMENT_METHODS = ['uzcard', 'humo', 'visa', 'mastercard', 'payme', 'click'];
export const WALK_IN_PAYMENT_METHODS = ['cash', ...ONLINE_PAYMENT_METHODS];

const PAYMENTS_JSON = `
  COALESCE(
    (SELECT json_agg(json_build_object(
        'type', p.payment_type,
        'amount', p.amount,
        'status', p.status,
        'method', p.payment_method,
        'transaction_id', p.transaction_id,
        'paid_at', p.paid_at
      ) ORDER BY p.id)
       FROM payments p WHERE p.booking_id = b.id),
    '[]'::json
  ) AS payments`;

async function resolveRoomStatus(client: PoolClient, roomId: number): Promise<string> {
  const result = await client.query(
    `SELECT
       BOOL_OR(status = 'checked_in') AS has_checked_in,
       BOOL_OR(status IN ('pending', 'confirmed')) AS has_reserved
     FROM bookings
     WHERE room_id = $1 AND status IN ('pending', 'confirmed', 'checked_in')`,
    [roomId]
  );
  const row = result.rows[0] || {};
  if (row.has_checked_in) return 'red';
  if (row.has_reserved) return 'yellow';
  return 'green';
}

function generateTransactionId(): string {
  return `SH-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

const ACTIVE_STATUSES = `('pending', 'confirmed', 'checked_in')`;

function nightsBetween(checkIn: string, checkOut: string): number {
  const start = Date.parse(`${checkIn}T00:00:00Z`);
  const end = Date.parse(`${checkOut}T00:00:00Z`);
  return Math.round((end - start) / 86400000);
}

export class BookingModel {
  static async createBooking(data: BookingData): Promise<BookingResult> {
    const client: PoolClient = await pool.connect();
    const source = data.source || 'online';

    try {
      await client.query('BEGIN');

      const roomLockResult = await client.query(
        `SELECT r.id, r.room_number, r.status, r.available_until, rt.base_price
         FROM rooms r
         JOIN room_types rt ON rt.id = r.room_type_id
         WHERE r.id = $1
         FOR UPDATE OF r`,
        [data.room_id]
      );

      if (roomLockResult.rows.length === 0) {
        throw new Error('ROOM_NOT_FOUND');
      }

      const room = roomLockResult.rows[0];

      if (room.status === 'gray') {
        throw new Error('ROOM_UNDER_REPAIR');
      }

      if (room.status === 'red') {
        throw new Error('ROOM_ALREADY_BOOKED');
      }

      if (source === 'online' && room.status === 'orange') {
        throw new Error('ROOM_ALREADY_BOOKED');
      }

      if (room.status === 'yellow' && room.available_until && data.check_in_date < room.available_until) {
        throw new Error('ROOM_NOT_AVAILABLE_UNTIL');
      }

      const conflictResult = await client.query(
        `SELECT id FROM bookings
         WHERE room_id = $1
         AND status IN ${ACTIVE_STATUSES}
         AND check_in_date < $3::date
         AND check_out_date > $2::date`,
        [data.room_id, data.check_in_date, data.check_out_date]
      );

      if (conflictResult.rows.length > 0) {
        throw new Error('DOUBLE_BOOKING_DETECTED');
      }

      const basePrice = parseFloat(room.base_price);
      const nightsCount = nightsBetween(data.check_in_date, data.check_out_date);
      const roomTotal = basePrice * nightsCount;

      let servicesTotal = 0;
      const servicesData: Array<{
        service_id: number;
        quantity: number;
        price: number;
        service_date: string | null;
      }> = [];

      for (const service of data.services || []) {
        const serviceId = Number(service.service_id);
        const quantity = Math.max(1, Number(service.quantity) || 1);
        const serviceResult = await client.query(
          `SELECT price, is_active FROM services WHERE id = $1`,
          [serviceId]
        );

        if (serviceResult.rows.length === 0 || !serviceResult.rows[0].is_active) {
          throw new Error(`SERVICE_NOT_AVAILABLE:${serviceId}`);
        }

        const servicePrice = parseFloat(serviceResult.rows[0].price);
        servicesTotal += servicePrice * quantity;
        servicesData.push({
          service_id: serviceId,
          quantity,
          price: servicePrice,
          service_date: service.service_date || null
        });
      }

      const totalAmount = roomTotal + servicesTotal;
      const prepaymentPercent = parseInt(process.env.PREPAYMENT_PERCENT || '20');
      const prepaidAmount = Math.round(totalAmount * (prepaymentPercent / 100));
      const remainingAmount = totalAmount - prepaidAmount;
      const bookingStatus = source === 'walk_in' ? 'checked_in' : 'confirmed';

      const bookingResult = await client.query(
        `INSERT INTO bookings (
          user_id, room_id, check_in_date, check_out_date,
          guests_count, total_amount, prepaid_amount, status, special_requests,
          guest_name, guest_phone, source
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
        RETURNING id, status`,
        [
          data.user_id,
          data.room_id,
          data.check_in_date,
          data.check_out_date,
          data.guests_count,
          totalAmount,
          prepaidAmount,
          bookingStatus,
          data.special_requests || null,
          data.guest_name,
          data.guest_phone,
          source
        ]
      );

      const bookingId = bookingResult.rows[0].id;

      for (const serviceData of servicesData) {
        await client.query(
          `INSERT INTO booking_services (booking_id, service_id, quantity, price_at_booking, service_date)
           VALUES ($1, $2, $3, $4, $5)`,
          [bookingId, serviceData.service_id, serviceData.quantity, serviceData.price, serviceData.service_date]
        );
      }

      const paymentMethod = data.payment_method || (source === 'walk_in' ? 'cash' : 'uzcard');
      const transactionId = generateTransactionId();
      const paidAtResult = await client.query(
        `INSERT INTO payments (booking_id, amount, payment_type, status, payment_method, transaction_id, paid_at)
         VALUES ($1, $2, 'prepayment', 'paid', $3, $4, CURRENT_TIMESTAMP)
         RETURNING paid_at`,
        [bookingId, prepaidAmount, paymentMethod, transactionId]
      );
      const paidAt: Date = paidAtResult.rows[0].paid_at;

      const remainingPaidNow = source === 'walk_in';
      let remainingTransactionId: string | null = null;

      if (remainingAmount > 0) {
        if (remainingPaidNow) {
          remainingTransactionId = generateTransactionId();
          await client.query(
            `INSERT INTO payments (booking_id, amount, payment_type, status, payment_method, transaction_id, paid_at)
             VALUES ($1, $2, 'remaining', 'paid', $3, $4, CURRENT_TIMESTAMP)`,
            [bookingId, remainingAmount, paymentMethod, remainingTransactionId]
          );
        } else {
          await client.query(
            `INSERT INTO payments (booking_id, amount, payment_type, status)
             VALUES ($1, $2, 'remaining', 'pending')`,
            [bookingId, remainingAmount]
          );
        }
      }

      const newRoomStatus = source === 'walk_in' ? 'red' : 'yellow';

      await client.query(
        `UPDATE rooms SET status = $2, available_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [data.room_id, newRoomStatus]
      );

      await client.query('COMMIT');

      const actor = data.actor || { id: data.user_id || 0, name: data.guest_name, role: 'guest' };

      notifyRoomStatusChange({
        room_id: data.room_id,
        room_number: room.room_number,
        old_status: room.status,
        new_status: newRoomStatus,
        updated_by: actor,
        timestamp: new Date(),
        booking_id: bookingId
      });

      notifyBookingCreated({
        booking_id: bookingId,
        room_id: data.room_id,
        room_number: room.room_number,
        guest_name: data.guest_name,
        source,
        total_amount: totalAmount,
        prepaid_amount: prepaidAmount,
        check_in_date: data.check_in_date,
        check_out_date: data.check_out_date
      });

      return {
        booking_id: bookingId,
        room_id: data.room_id,
        room_number: room.room_number,
        check_in_date: data.check_in_date,
        check_out_date: data.check_out_date,
        nights: nightsCount,
        guest_name: data.guest_name,
        guest_phone: data.guest_phone,
        total_amount: totalAmount,
        prepaid_amount: prepaidAmount,
        remaining_amount: remainingAmount,
        status: bookingResult.rows[0].status,
        payment: {
          prepayment_status: 'paid',
          method: paymentMethod,
          transaction_id: transactionId,
          paid_at: new Date(paidAt).toISOString(),
          prepaid_amount: prepaidAmount,
          remaining_amount: remainingAmount,
          remaining_status: remainingAmount > 0 && !remainingPaidNow ? 'pending' : 'paid',
          remaining_transaction_id: remainingTransactionId
        },
        room_status: newRoomStatus
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async getBookingById(bookingId: number, userId: number) {
    const result = await pool.query(
      `SELECT
        b.id, b.room_id, b.check_in_date, b.check_out_date, b.guests_count,
        b.total_amount, b.prepaid_amount, (b.total_amount - b.prepaid_amount) AS remaining_amount,
        b.status, b.special_requests, b.guest_name, b.guest_phone, b.source,
        r.room_number, r.floor, rt.code, rt.name AS room_type_name, rt.base_price,
        ${PAYMENTS_JSON}
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN room_types rt ON rt.id = r.room_type_id
       WHERE b.id = $1 AND b.user_id = $2`,
      [bookingId, userId]
    );

    return result.rows[0] || null;
  }

  static async getUserBookings(userId: number) {
    const result = await pool.query(
      `SELECT
        b.id, b.room_id, b.check_in_date, b.check_out_date, b.guests_count,
        b.total_amount, b.prepaid_amount, (b.total_amount - b.prepaid_amount) AS remaining_amount,
        b.status, b.guest_name, b.guest_phone, b.source, b.created_at,
        r.room_number, r.floor, rt.code, rt.base_price, rt.name AS room_type_name,
        COALESCE(
          (SELECT json_agg(s.code ORDER BY s.id)
             FROM booking_services bs JOIN services s ON s.id = bs.service_id
            WHERE bs.booking_id = b.id),
          '[]'::json
        ) AS services,
        ${PAYMENTS_JSON}
       FROM bookings b
       JOIN rooms r ON r.id = b.room_id
       JOIN room_types rt ON rt.id = r.room_type_id
       WHERE b.user_id = $1
       ORDER BY b.created_at DESC`,
      [userId]
    );

    return result.rows;
  }

  static async getCurrentBookingForRoom(roomId: number) {
    const result = await pool.query(
      `SELECT
        b.id, b.room_id, b.check_in_date, b.check_out_date, b.guests_count,
        b.total_amount, b.prepaid_amount, (b.total_amount - b.prepaid_amount) AS remaining_amount,
        b.status, b.guest_name, b.guest_phone, b.source, b.special_requests, b.created_at,
        COALESCE(
          (SELECT json_agg(json_build_object('code', s.code, 'name', s.name, 'quantity', bs.quantity, 'price', bs.price_at_booking) ORDER BY s.id)
             FROM booking_services bs JOIN services s ON s.id = bs.service_id
            WHERE bs.booking_id = b.id),
          '[]'::json
        ) AS services,
        COALESCE(
          (SELECT SUM(p.amount) FROM payments p WHERE p.booking_id = b.id AND p.status = 'paid'),
          0
        ) AS paid_amount,
        ${PAYMENTS_JSON}
       FROM bookings b
       WHERE b.room_id = $1 AND b.status IN ${ACTIVE_STATUSES}
       ORDER BY (b.status = 'checked_in') DESC, b.check_in_date ASC
       LIMIT 1`,
      [roomId]
    );

    return result.rows[0] || null;
  }

  static async cancelBooking(bookingId: number, userId: number) {
    const client: PoolClient = await pool.connect();

    try {
      await client.query('BEGIN');

      const bookingResult = await client.query(
        `SELECT b.id, b.room_id, b.status, r.room_number, r.status AS room_status
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = $1 AND b.user_id = $2 FOR UPDATE OF b`,
        [bookingId, userId]
      );

      if (bookingResult.rows.length === 0) {
        throw new Error('BOOKING_NOT_FOUND');
      }

      const booking = bookingResult.rows[0];

      if (!['pending', 'confirmed'].includes(booking.status)) {
        throw new Error('BOOKING_CANNOT_BE_CANCELLED');
      }

      await client.query(
        `UPDATE bookings SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [bookingId]
      );

      await client.query(
        `UPDATE payments SET status = 'refunded' WHERE booking_id = $1 AND status = 'paid'`,
        [bookingId]
      );

      await client.query(
        `DELETE FROM payments WHERE booking_id = $1 AND status = 'pending'`,
        [bookingId]
      );

      const resolved = await resolveRoomStatus(client, booking.room_id);
      const newRoomStatus = ['gray', 'orange'].includes(booking.room_status) ? booking.room_status : resolved;

      await client.query(
        `UPDATE rooms SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [booking.room_id, newRoomStatus]
      );

      await client.query('COMMIT');

      notifyRoomStatusChange({
        room_id: booking.room_id,
        room_number: booking.room_number,
        old_status: booking.room_status,
        new_status: newRoomStatus,
        updated_by: { id: userId, name: 'Guest', role: 'guest' },
        timestamp: new Date(),
        booking_id: bookingId
      });

      notifyBookingCancelled({
        booking_id: bookingId,
        room_id: booking.room_id,
        room_number: booking.room_number
      });

      return { booking_id: bookingId, status: 'cancelled', room_id: booking.room_id };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async checkoutBooking(bookingId: number, userId: number) {
    const client: PoolClient = await pool.connect();

    try {
      await client.query('BEGIN');

      const bookingResult = await client.query(
        `SELECT b.id, b.room_id, b.status, r.room_number, r.status AS room_status
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = $1 AND b.user_id = $2 FOR UPDATE OF b`,
        [bookingId, userId]
      );

      if (bookingResult.rows.length === 0) {
        throw new Error('BOOKING_NOT_FOUND');
      }

      const booking = bookingResult.rows[0];

      if (booking.status !== 'checked_in') {
        throw new Error(['pending', 'confirmed'].includes(booking.status) ? 'BOOKING_NOT_CHECKED_IN' : 'BOOKING_CANNOT_BE_CHECKED_OUT');
      }

      await client.query(
        `UPDATE bookings SET status = 'checked_out', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [bookingId]
      );

      await client.query(
        `UPDATE payments SET status = 'paid', payment_method = COALESCE(payment_method, 'online'), paid_at = CURRENT_TIMESTAMP
         WHERE booking_id = $1 AND payment_type = 'remaining' AND status = 'pending'`,
        [bookingId]
      );

      await client.query(
        `UPDATE rooms SET status = 'orange', available_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [booking.room_id]
      );

      await client.query('COMMIT');

      notifyRoomStatusChange({
        room_id: booking.room_id,
        room_number: booking.room_number,
        old_status: booking.room_status,
        new_status: 'orange',
        updated_by: { id: userId, name: 'Guest', role: 'guest' },
        timestamp: new Date(),
        booking_id: bookingId
      });

      return { booking_id: bookingId, status: 'checked_out', room_id: booking.room_id, room_number: booking.room_number };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async checkInBooking(
    bookingId: number,
    paymentMethod: string,
    actor: { id: number; name: string; role: string }
  ) {
    const client: PoolClient = await pool.connect();

    try {
      await client.query('BEGIN');

      const bookingResult = await client.query(
        `SELECT b.id, b.room_id, b.status, b.check_in_date, b.check_out_date, b.guest_name,
                b.total_amount, b.prepaid_amount, r.room_number, r.status AS room_status
         FROM bookings b
         JOIN rooms r ON r.id = b.room_id
         WHERE b.id = $1
         FOR UPDATE OF b, r`,
        [bookingId]
      );

      if (bookingResult.rows.length === 0) {
        throw new Error('BOOKING_NOT_FOUND');
      }

      const booking = bookingResult.rows[0];

      if (booking.status === 'checked_in') {
        throw new Error('BOOKING_ALREADY_CHECKED_IN');
      }
      if (!['pending', 'confirmed'].includes(booking.status)) {
        throw new Error('BOOKING_CANNOT_BE_CHECKED_IN');
      }

      const todayResult = await client.query(`SELECT CURRENT_DATE::text AS today`);
      const today: string = todayResult.rows[0].today;
      if (booking.check_in_date > today) {
        throw new Error('CHECK_IN_TOO_EARLY');
      }
      if (booking.check_out_date <= today) {
        throw new Error('BOOKING_EXPIRED');
      }
      if (booking.room_status === 'gray') {
        throw new Error('ROOM_UNDER_REPAIR');
      }

      const occupied = await client.query(
        `SELECT 1 FROM bookings WHERE room_id = $1 AND status = 'checked_in' AND id <> $2 LIMIT 1`,
        [booking.room_id, bookingId]
      );
      if (occupied.rows.length > 0) {
        throw new Error('ROOM_OCCUPIED_BY_OTHER');
      }

      const remainingAmount = Number(booking.total_amount) - Number(booking.prepaid_amount);
      const transactionId = generateTransactionId();
      let paidAt = new Date();

      const pending = await client.query(
        `SELECT id FROM payments WHERE booking_id = $1 AND payment_type = 'remaining' AND status = 'pending' FOR UPDATE`,
        [bookingId]
      );

      if (pending.rows.length > 0) {
        const updated = await client.query(
          `UPDATE payments
           SET status = 'paid', payment_method = $2, transaction_id = $3, paid_at = CURRENT_TIMESTAMP
           WHERE id = $1
           RETURNING paid_at`,
          [pending.rows[0].id, paymentMethod, transactionId]
        );
        paidAt = updated.rows[0].paid_at;
      } else if (remainingAmount > 0) {
        const paidRemaining = await client.query(
          `SELECT 1 FROM payments WHERE booking_id = $1 AND payment_type = 'remaining' AND status = 'paid' LIMIT 1`,
          [bookingId]
        );
        if (paidRemaining.rows.length === 0) {
          const inserted = await client.query(
            `INSERT INTO payments (booking_id, amount, payment_type, status, payment_method, transaction_id, paid_at)
             VALUES ($1, $2, 'remaining', 'paid', $3, $4, CURRENT_TIMESTAMP)
             RETURNING paid_at`,
            [bookingId, remainingAmount, paymentMethod, transactionId]
          );
          paidAt = inserted.rows[0].paid_at;
        }
      }

      await client.query(
        `UPDATE bookings SET status = 'checked_in', updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [bookingId]
      );

      await client.query(
        `UPDATE rooms SET status = 'red', available_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [booking.room_id]
      );

      await client.query('COMMIT');

      notifyRoomStatusChange({
        room_id: booking.room_id,
        room_number: booking.room_number,
        old_status: booking.room_status,
        new_status: 'red',
        updated_by: actor,
        timestamp: new Date(),
        booking_id: bookingId
      });

      notifyBookingCheckedIn({
        booking_id: bookingId,
        room_id: booking.room_id,
        room_number: booking.room_number,
        guest_name: booking.guest_name,
        remaining_paid: remainingAmount
      });

      return {
        booking_id: bookingId,
        room_id: booking.room_id,
        room_number: booking.room_number,
        status: 'checked_in',
        room_status: 'red',
        remaining_paid: remainingAmount,
        payment_method: paymentMethod,
        transaction_id: transactionId,
        paid_at: new Date(paidAt).toISOString()
      };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async getAvailableRooms(checkInDate: string, checkOutDate: string, roomTypeId?: number) {
    const params: any[] = [checkInDate, checkOutDate];
    let typeFilter = '';

    if (roomTypeId) {
      params.push(roomTypeId);
      typeFilter = ` AND r.room_type_id = $3`;
    }

    const result = await pool.query(
      `SELECT r.id, r.room_number, r.floor, r.status, rt.id AS room_type_id, rt.code,
              rt.name, rt.description, rt.base_price, rt.capacity, rt.amenities
       FROM rooms r
       JOIN room_types rt ON rt.id = r.room_type_id
       WHERE (r.status = 'green' OR (r.status = 'yellow' AND (r.available_until IS NULL OR r.available_until <= $1::date)))
       ${typeFilter}
       AND NOT EXISTS (
         SELECT 1 FROM bookings b
         WHERE b.room_id = r.id
         AND b.status IN ${ACTIVE_STATUSES}
         AND b.check_in_date < $2::date
         AND b.check_out_date > $1::date
       )
       ORDER BY r.room_number`,
      params
    );

    return result.rows;
  }
}

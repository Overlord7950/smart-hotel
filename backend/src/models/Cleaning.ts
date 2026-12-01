import pool from '../config/database.js';
import { PoolClient } from 'pg';

export const CLEANING_STATUSES = ['pending', 'accepted', 'in_progress', 'done', 'cancelled'] as const;
export type CleaningStatus = (typeof CLEANING_STATUSES)[number];
export const ACTIVE_CLEANING = `('pending', 'accepted', 'in_progress')`;

const CLEANING_SELECT = `
  SELECT
    c.id, c.room_id, c.booking_id, c.source, c.status, c.note,
    c.scheduled_date, to_char(c.scheduled_time, 'HH24:MI') AS scheduled_time,
    c.created_at, c.updated_at,
    r.room_number, r.floor, r.status AS room_status,
    b.guest_name, b.guest_phone
  FROM cleaning_requests c
  JOIN rooms r ON r.id = c.room_id
  LEFT JOIN bookings b ON b.id = c.booking_id
`;

export interface CleaningRow {
  id: number;
  room_id: number;
  booking_id: number | null;
  source: 'guest' | 'reception';
  status: CleaningStatus;
  note: string | null;
  scheduled_date: string;
  scheduled_time: string;
  created_at: string;
  updated_at: string;
  room_number: string;
  floor: number;
  room_status: string;
  guest_name: string | null;
  guest_phone: string | null;
}

async function fetchOne(client: PoolClient | typeof pool, id: number): Promise<CleaningRow> {
  const result = await client.query(`${CLEANING_SELECT} WHERE c.id = $1`, [id]);
  return result.rows[0];
}

export class CleaningModel {
  static async getGuestBooking(bookingId: number, userId: number) {
    const result = await pool.query(
      `SELECT b.id, b.room_id, b.status, b.check_in_date, b.check_out_date, r.room_number
       FROM bookings b JOIN rooms r ON r.id = b.room_id
       WHERE b.id = $1 AND b.user_id = $2`,
      [bookingId, userId]
    );
    return result.rows[0] || null;
  }

  static async upsertGuestRequest(params: {
    roomId: number;
    bookingId: number;
    userId: number;
    date: string;
    time: string;
    note: string | null;
  }): Promise<{ request: CleaningRow; created: boolean }> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const existing = await client.query(
        `SELECT id FROM cleaning_requests
         WHERE booking_id = $1 AND status IN ('pending', 'accepted')
         ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [params.bookingId]
      );

      let id: number;
      let created = false;
      if (existing.rows.length > 0) {
        id = existing.rows[0].id;
        await client.query(
          `UPDATE cleaning_requests
           SET scheduled_date = $2, scheduled_time = $3, note = $4, status = 'pending', updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [id, params.date, params.time, params.note]
        );
      } else {
        const inserted = await client.query(
          `INSERT INTO cleaning_requests (room_id, booking_id, requested_by, source, scheduled_date, scheduled_time, note)
           VALUES ($1, $2, $3, 'guest', $4, $5, $6)
           RETURNING id`,
          [params.roomId, params.bookingId, params.userId, params.date, params.time, params.note]
        );
        id = inserted.rows[0].id;
        created = true;
      }

      const request = await fetchOne(client, id);
      await client.query('COMMIT');
      return { request, created };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async upsertReceptionSchedule(params: {
    roomId: number;
    userId: number | null;
    date: string;
    time: string;
    note: string | null;
  }): Promise<{ request: CleaningRow; created: boolean }> {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      const existing = await client.query(
        `SELECT id FROM cleaning_requests
         WHERE room_id = $1 AND status IN ${ACTIVE_CLEANING}
         ORDER BY id DESC LIMIT 1 FOR UPDATE`,
        [params.roomId]
      );

      let id: number;
      let created = false;
      if (existing.rows.length > 0) {
        id = existing.rows[0].id;
        await client.query(
          `UPDATE cleaning_requests
           SET scheduled_date = $2, scheduled_time = $3,
               note = COALESCE($4, note),
               status = CASE WHEN status = 'pending' THEN 'accepted' ELSE status END,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $1`,
          [id, params.date, params.time, params.note]
        );
      } else {
        const booking = await client.query(
          `SELECT id FROM bookings
           WHERE room_id = $1 AND status IN ('pending', 'confirmed', 'checked_in')
           ORDER BY (status = 'checked_in') DESC, check_in_date ASC LIMIT 1`,
          [params.roomId]
        );
        const inserted = await client.query(
          `INSERT INTO cleaning_requests (room_id, booking_id, requested_by, source, scheduled_date, scheduled_time, note, status)
           VALUES ($1, $2, $3, 'reception', $4, $5, $6, 'accepted')
           RETURNING id`,
          [params.roomId, booking.rows[0]?.id || null, params.userId, params.date, params.time, params.note]
        );
        id = inserted.rows[0].id;
        created = true;
      }

      const request = await fetchOne(client, id);
      await client.query('COMMIT');
      return { request, created };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async listForGuest(userId: number) {
    const result = await pool.query(
      `${CLEANING_SELECT}
       WHERE b.user_id = $1
       ORDER BY c.created_at DESC
       LIMIT 30`,
      [userId]
    );
    return result.rows as CleaningRow[];
  }

  static async listForReception(limit = 50) {
    const result = await pool.query(
      `${CLEANING_SELECT}
       ORDER BY (c.status IN ${ACTIVE_CLEANING}) DESC, c.scheduled_date ASC, c.scheduled_time ASC, c.id DESC
       LIMIT $1`,
      [limit]
    );
    return result.rows as CleaningRow[];
  }

  static async getActiveForRoom(roomId: number) {
    const result = await pool.query(
      `${CLEANING_SELECT}
       WHERE c.room_id = $1 AND c.status IN ${ACTIVE_CLEANING}
       ORDER BY c.id DESC LIMIT 1`,
      [roomId]
    );
    return (result.rows[0] as CleaningRow) || null;
  }

  static async getById(id: number) {
    return (await fetchOne(pool, id)) || null;
  }

  static async updateStatus(id: number, status: CleaningStatus) {
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const current = await client.query(
        `SELECT c.id, c.room_id, c.status, r.status AS room_status
         FROM cleaning_requests c JOIN rooms r ON r.id = c.room_id
         WHERE c.id = $1 FOR UPDATE OF c, r`,
        [id]
      );
      if (current.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      await client.query(
        `UPDATE cleaning_requests SET status = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
        [id, status]
      );

      let roomChange: { room_id: number; old_status: string; new_status: string } | null = null;
      const { room_id, room_status } = current.rows[0];

      if (status === 'done' && room_status === 'orange') {
        const active = await client.query(
          `SELECT BOOL_OR(status = 'checked_in') AS occupied, BOOL_OR(status IN ('pending', 'confirmed')) AS reserved
           FROM bookings WHERE room_id = $1 AND status IN ('pending', 'confirmed', 'checked_in')`,
          [room_id]
        );
        const row = active.rows[0] || {};
        const next = row.occupied ? 'red' : row.reserved ? 'yellow' : 'green';
        await client.query(
          `UPDATE rooms SET status = $2, available_until = NULL, updated_at = CURRENT_TIMESTAMP WHERE id = $1`,
          [room_id, next]
        );
        roomChange = { room_id, old_status: room_status, new_status: next };
      }

      const request = await fetchOne(client, id);
      await client.query('COMMIT');
      return { request, roomChange };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

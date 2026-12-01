import pool from '../config/database.js';

const LANGS = ['ru', 'en', 'uz'];

function normalizeLang(lang: string): string {
  return LANGS.includes(lang) ? lang : 'ru';
}

const ROOM_SELECT = `
  SELECT
    r.id, r.room_number, r.floor, r.status, r.available_until,
    rt.id AS room_type_id, rt.code, rt.base_price, rt.capacity,
    rt.name->>$1 AS room_type_name,
    rt.description->>$1 AS room_type_description,
    rt.amenities->$1 AS amenities
  FROM rooms r
  JOIN room_types rt ON rt.id = r.room_type_id
`;

export class RoomModel {
  static async getAll(lang: string = 'ru') {
    const result = await pool.query(`${ROOM_SELECT} ORDER BY r.floor, r.room_number`, [normalizeLang(lang)]);
    return result.rows;
  }

  static async getById(id: number, lang: string = 'ru') {
    const result = await pool.query(`${ROOM_SELECT} WHERE r.id = $2`, [normalizeLang(lang), id]);
    return result.rows[0] || null;
  }

  static async getByType(roomTypeId: number, lang: string = 'ru') {
    const result = await pool.query(
      `${ROOM_SELECT} WHERE r.room_type_id = $2 ORDER BY r.floor, r.room_number`,
      [normalizeLang(lang), roomTypeId]
    );
    return result.rows;
  }

  static async updateStatus(id: number, status: string, availableUntil?: string | null, confirmed = false) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      const current = await client.query(
        `SELECT id, room_number, status FROM rooms WHERE id = $1 FOR UPDATE`,
        [id]
      );

      if (current.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }

      const oldStatus: string = current.rows[0].status;

      if (oldStatus === 'red' && status !== 'red' && !confirmed) {
        await client.query('ROLLBACK');
        return { needs_confirmation: true as const };
      }

      if (oldStatus === 'red' && ['green', 'orange'].includes(status)) {
        await client.query(
          `UPDATE bookings SET status = 'checked_out', updated_at = CURRENT_TIMESTAMP
           WHERE room_id = $1 AND status IN ('pending', 'confirmed', 'checked_in') AND check_in_date <= CURRENT_DATE`,
          [id]
        );
        await client.query(
          `UPDATE payments p SET status = 'paid', payment_method = COALESCE(p.payment_method, 'cash'), paid_at = CURRENT_TIMESTAMP
           FROM bookings b
           WHERE p.booking_id = b.id AND b.room_id = $1 AND b.status = 'checked_out'
           AND p.payment_type = 'remaining' AND p.status = 'pending'`,
          [id]
        );
      }

      const result = await client.query(
        `UPDATE rooms
         SET status = $1, available_until = $2, updated_at = CURRENT_TIMESTAMP
         WHERE id = $3
         RETURNING id, room_number, status, available_until`,
        [status, status === 'yellow' ? availableUntil || null : null, id]
      );

      await client.query('COMMIT');

      return { ...result.rows[0], old_status: oldStatus };
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }
}

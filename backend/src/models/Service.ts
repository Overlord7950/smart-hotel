import pool from '../config/database.js';

export class ServiceModel {
  static async getAll(lang: string = 'ru') {
    const result = await pool.query(
      `SELECT
        id, code,
        name->>$1 as name,
        description->>$1 as description,
        price, is_active
       FROM services
       WHERE is_active = true
       ORDER BY id`,
      [lang]
    );

    return result.rows;
  }

  static async getById(id: number, lang: string = 'ru') {
    const result = await pool.query(
      `SELECT
        id, code,
        name->>$1 as name,
        description->>$1 as description,
        price, is_active
       FROM services
       WHERE id = $2`,
      [lang, id]
    );

    return result.rows[0] || null;
  }
}

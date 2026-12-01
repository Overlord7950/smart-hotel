import pool from '../config/database.js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';

export interface UserData {
  email?: string;
  password: string;
  first_name: string;
  last_name: string;
  phone: string;
}

export class UserModel {
  static async create(data: UserData) {
    const saltRounds = parseInt(process.env.BCRYPT_SALT_ROUNDS || '10');
    const passwordHash = await bcrypt.hash(data.password, saltRounds);

    const result = await pool.query(
      `INSERT INTO users (email, password_hash, first_name, last_name, phone, role)
       VALUES ($1, $2, $3, $4, $5, 'guest')
       RETURNING id, email, first_name, last_name, phone, role, created_at`,
      [data.email || null, passwordHash, data.first_name, data.last_name, data.phone]
    );

    return result.rows[0];
  }

  static async findByPhone(phone: string) {
    const result = await pool.query(
      'SELECT * FROM users WHERE phone = $1',
      [phone]
    );

    return result.rows[0] || null;
  }

  static async findByEmail(email: string) {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1',
      [email]
    );

    return result.rows[0] || null;
  }

  static async findById(id: number) {
    const result = await pool.query(
      'SELECT id, email, first_name, last_name, phone, role, created_at FROM users WHERE id = $1',
      [id]
    );

    return result.rows[0] || null;
  }

  static async validatePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateToken(user: { id: number; phone: string; role: string }): string {
    const secret = process.env.JWT_SECRET || 'default-secret';
    return jwt.sign(
      { id: user.id, phone: user.phone, role: user.role },
      secret,
      { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as jwt.SignOptions['expiresIn'] }
    );
  }

  static async updateProfile(id: number, data: { first_name?: string; last_name?: string; phone?: string }) {
    const fields: string[] = [];
    const values: any[] = [];
    let paramIndex = 1;

    if (data.first_name) {
      fields.push(`first_name = $${paramIndex}`);
      values.push(data.first_name);
      paramIndex++;
    }

    if (data.last_name) {
      fields.push(`last_name = $${paramIndex}`);
      values.push(data.last_name);
      paramIndex++;
    }

    if (data.phone !== undefined) {
      fields.push(`phone = $${paramIndex}`);
      values.push(data.phone);
      paramIndex++;
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    fields.push('updated_at = CURRENT_TIMESTAMP');
    values.push(id);

    const result = await pool.query(
      `UPDATE users SET ${fields.join(', ')} WHERE id = $${paramIndex}
       RETURNING id, email, first_name, last_name, phone, role, created_at`,
      values
    );

    return result.rows[0];
  }

  static async updatePassword(id: number, newPasswordHash: string) {
    await pool.query(
      'UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2',
      [newPasswordHash, id]
    );
  }
}

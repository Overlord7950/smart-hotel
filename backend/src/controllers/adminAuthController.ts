import { Request, Response } from 'express';
import crypto from 'crypto';
import pool from '../config/database.js';
import { UserModel } from '../models/User.js';

const MAX_ATTEMPTS = 5;
const LOCK_MS = 60 * 1000;

const attempts = new Map<string, { count: number; lockedUntil: number }>();

function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

function clientKey(req: Request): string {
  return req.ip || req.socket.remoteAddress || 'unknown';
}

export type AdminPasswordCheck =
  | { ok: true }
  | { ok: false; status: number; body: Record<string, unknown> };

export function verifyAdminPassword(req: Request, password: unknown): AdminPasswordCheck {
  const key = `confirm:${clientKey(req)}`;
  const now = Date.now();
  const record = attempts.get(key);

  if (record && record.lockedUntil > now) {
    const seconds = Math.ceil((record.lockedUntil - now) / 1000);
    return {
      ok: false,
      status: 429,
      body: {
        success: false,
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          retry_after: seconds,
          message_ru: `Слишком много попыток. Повторите через ${seconds} сек.`,
          message_en: `Too many attempts. Try again in ${seconds} s.`,
          message_uz: `Urinishlar juda ko'p. ${seconds} soniyadan keyin qayta urinib ko'ring.`
        }
      }
    };
  }

  if (typeof password !== 'string' || password.length === 0) {
    return {
      ok: false,
      status: 400,
      body: {
        success: false,
        error: {
          code: 'ADMIN_PASSWORD_REQUIRED',
          message_ru: 'Введите пароль администратора',
          message_en: 'Enter the administrator password',
          message_uz: 'Administrator parolini kiriting'
        }
      }
    };
  }

  const expectedPassword = process.env.ADMIN_PASSWORD || 'Admin123';
  if (!safeEqual(password, expectedPassword)) {
    const count = (record && record.lockedUntil <= now && record.count >= MAX_ATTEMPTS ? 0 : record?.count || 0) + 1;
    attempts.set(key, { count, lockedUntil: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0 });
    return {
      ok: false,
      status: 400,
      body: {
        success: false,
        error: {
          code: 'ADMIN_PASSWORD_INVALID',
          attempts_left: Math.max(0, MAX_ATTEMPTS - count),
          message_ru: 'Неверный пароль администратора',
          message_en: 'Invalid administrator password',
          message_uz: 'Administrator paroli noto\'g\'ri'
        }
      }
    };
  }

  attempts.delete(key);
  return { ok: true };
}

export class AdminAuthController {
  static async login(req: Request, res: Response) {
    const key = clientKey(req);
    const now = Date.now();
    const record = attempts.get(key);

    if (record && record.lockedUntil > now) {
      const seconds = Math.ceil((record.lockedUntil - now) / 1000);
      return res.status(429).json({
        success: false,
        error: {
          code: 'TOO_MANY_ATTEMPTS',
          retry_after: seconds,
          message_ru: `Слишком много попыток. Повторите через ${seconds} сек.`,
          message_en: `Too many attempts. Try again in ${seconds} s.`,
          message_uz: `Urinishlar juda ko'p. ${seconds} soniyadan keyin qayta urinib ko'ring.`
        }
      });
    }

    const { login, password } = req.body || {};
    const expectedLogin = process.env.ADMIN_LOGIN || 'Admin';
    const expectedPassword = process.env.ADMIN_PASSWORD || 'Admin123';

    const valid =
      typeof login === 'string' &&
      typeof password === 'string' &&
      safeEqual(login.trim(), expectedLogin) &&
      safeEqual(password, expectedPassword);

    if (!valid) {
      const count = (record && record.lockedUntil <= now && record.count >= MAX_ATTEMPTS ? 0 : record?.count || 0) + 1;
      attempts.set(key, { count, lockedUntil: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0 });
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          attempts_left: Math.max(0, MAX_ATTEMPTS - count),
          message_ru: 'Неверный логин или пароль',
          message_en: 'Invalid login or password',
          message_uz: 'Login yoki parol noto\'g\'ri'
        }
      });
    }

    attempts.delete(key);

    try {
      const adminResult = await pool.query(
        `SELECT id, first_name, last_name, phone FROM users WHERE role = 'admin' ORDER BY id LIMIT 1`
      );
      const admin = adminResult.rows[0];
      const token = UserModel.generateToken({
        id: admin ? admin.id : 0,
        phone: admin ? admin.phone : expectedLogin,
        role: 'admin'
      });

      return res.json({
        success: true,
        data: {
          token,
          user: {
            login: expectedLogin,
            name: admin ? `${admin.first_name} ${admin.last_name}`.trim() : expectedLogin,
            role: 'admin'
          }
        }
      });
    } catch (error) {
      console.error('Admin login error:', error);
      return res.status(500).json({
        success: false,
        error: {
          code: 'INTERNAL_ERROR',
          message_ru: 'Внутренняя ошибка сервера',
          message_en: 'Internal server error',
          message_uz: 'Ichki server xatosi'
        }
      });
    }
  }

  static session(req: Request, res: Response) {
    return res.json({ success: true, data: { role: req.user?.role, id: req.user?.id } });
  }
}

import { Request, Response } from 'express';
import { UserModel } from '../models/User.js';
import bcrypt from 'bcryptjs';
import pool from '../config/database.js';

export class AuthController {
  static async register(req: Request, res: Response) {
    try {
      const { phone, password, first_name, last_name, email } = req.body;

      if (!phone || !password || !first_name || !last_name) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message_ru: 'Заполните все обязательные поля',
            message_en: 'Fill in all required fields',
            message_uz: 'Barcha majburiy maydonlarni to\'ldiring'
          }
        });
      }

      const phoneRegex = /^\+998\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PHONE_FORMAT',
            message_ru: 'Неверный формат телефона. Используйте +998XXXXXXXXX',
            message_en: 'Invalid phone format. Use +998XXXXXXXXX',
            message_uz: 'Telefon formati noto\'g\'ri. +998XXXXXXXXX formatidan foydalaning'
          }
        });
      }

      if (password.length < 6) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PASSWORD_TOO_SHORT',
            message_ru: 'Пароль должен быть не менее 6 символов',
            message_en: 'Password must be at least 6 characters long',
            message_uz: 'Parol kamida 6 ta belgidan iborat bo\'lishi kerak'
          }
        });
      }

      const existingUser = await UserModel.findByPhone(phone);
      if (existingUser) {
        return res.status(409).json({
          success: false,
          error: {
            code: 'PHONE_EXISTS',
            message_ru: 'Аккаунт с таким номером уже существует. Войдите в систему',
            message_en: 'Account with this phone number already exists. Please log in',
            message_uz: 'Bunday raqamli hisob allaqachon mavjud. Tizimga kiring'
          }
        });
      }

      const user = await UserModel.create({
        phone,
        password,
        first_name,
        last_name,
        email
      });

      const token = UserModel.generateToken({
        id: user.id,
        phone: user.phone,
        role: user.role
      });

      return res.status(201).json({
        success: true,
        data: {
          user: {
            id: user.id,
            first_name: user.first_name,
            last_name: user.last_name,
            phone: user.phone,
            email: user.email,
            role: user.role
          },
          token
        }
      });
    } catch (error: any) {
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

  static async login(req: Request, res: Response) {
    try {
      const { phone, password } = req.body;

      if (!phone || !password) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'VALIDATION_ERROR',
            message_ru: 'Введите номер телефона и пароль',
            message_en: 'Enter phone number and password',
            message_uz: 'Telefon raqami va parolni kiriting'
          }
        });
      }

      const phoneRegex = /^\+998\d{9}$/;
      if (!phoneRegex.test(phone)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PHONE_FORMAT',
            message_ru: 'Неверный формат телефона. Используйте +998XXXXXXXXX',
            message_en: 'Invalid phone format. Use +998XXXXXXXXX',
            message_uz: 'Telefon formati noto\'g\'ri. +998XXXXXXXXX formatidan foydalaning'
          }
        });
      }

      const user = await UserModel.findByPhone(phone);

      if (!user) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'USER_NOT_FOUND',
            message_ru: 'Аккаунт не найден. Пожалуйста, пройдите регистрацию',
            message_en: 'Account not found. Please register',
            message_uz: 'Hisob topilmadi. Iltimos, ro\'yxatdan o\'ting'
          }
        });
      }

      const isMatch = await UserModel.validatePassword(password, user.password_hash);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          error: {
            code: 'INVALID_PASSWORD',
            message_ru: 'Неверный пароль',
            message_en: 'Invalid password',
            message_uz: 'Noto\'g\'ri parol'
          }
        });
      }

      const token = UserModel.generateToken({
        id: user.id,
        phone: user.phone,
        role: user.role
      });

      return res.json({
        success: true,
        data: {
          user: {
            id: user.id,
            first_name: user.first_name,
            last_name: user.last_name,
            phone: user.phone,
            email: user.email,
            role: user.role
          },
          token
        }
      });
    } catch (error: any) {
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

  static async updateProfile(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ success: false });

      const { first_name, last_name, phone } = req.body;

      if (phone !== undefined && !/^\+998\d{9}$/.test(phone)) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_PHONE_FORMAT',
            message_ru: 'Неверный формат телефона. Используйте +998XXXXXXXXX',
            message_en: 'Invalid phone format. Use +998XXXXXXXXX',
            message_uz: 'Telefon formati noto\'g\'ri. +998XXXXXXXXX formatidan foydalaning'
          }
        });
      }

      if (phone) {
        const existing = await UserModel.findByPhone(phone);
        if (existing && existing.id !== userId) {
          return res.status(409).json({
            success: false,
            error: {
              code: 'PHONE_EXISTS',
              message_ru: 'Номер телефона уже занят',
              message_en: 'Phone number already in use',
              message_uz: 'Telefon raqami allaqachon band'
            }
          });
        }
      }

      const updated = await UserModel.updateProfile(userId, { first_name, last_name, phone });
      return res.json({ success: true, data: updated });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }

  static async changePassword(req: Request, res: Response) {
    try {
      const userId = req.user?.id;
      if (!userId) return res.status(401).json({ success: false });

      const { old_password, new_password } = req.body;

      if (!old_password || !new_password || String(new_password).length < 6) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'PASSWORD_TOO_SHORT',
            message_ru: 'Пароль должен быть не менее 6 символов',
            message_en: 'Password must be at least 6 characters long',
            message_uz: 'Parol kamida 6 ta belgidan iborat bo\'lishi kerak'
          }
        });
      }

      const fullUser = await pool.query('SELECT * FROM users WHERE id = $1', [userId]);
      const userData = fullUser.rows[0];
      if (!userData) return res.status(404).json({ success: false });

      const isMatch = await UserModel.validatePassword(old_password, userData.password_hash);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVALID_OLD_PASSWORD',
            message_ru: 'Неверный старый пароль',
            message_en: 'Invalid old password',
            message_uz: 'Eski parol noto\'g\'ri'
          }
        });
      }

      const saltRounds = 10;
      const newHash = await bcrypt.hash(new_password, saltRounds);
      await UserModel.updatePassword(userId, newHash);

      return res.json({ success: true });
    } catch (error: any) {
      return res.status(500).json({ success: false, error: 'Internal server error' });
    }
  }
}

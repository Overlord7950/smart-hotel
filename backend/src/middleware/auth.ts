import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: number;
  phone: string;
  role: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export const authMiddleware = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'NO_TOKEN',
          message_ru: 'Токен авторизации не предоставлен',
          message_en: 'Authorization token not provided',
          message_uz: 'Avtorizatsiya tokeni berilmagan'
        }
      });
    }

    const token = authHeader.split(' ')[1];
    const secret = process.env.JWT_SECRET || 'default-secret';
    const decoded = jwt.verify(token, secret) as AuthUser;
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({
      success: false,
      error: {
        code: 'INVALID_TOKEN',
        message_ru: 'Недействительный токен',
        message_en: 'Invalid token',
        message_uz: 'Noto\'g\'ri token'
      }
    });
  }
};

export const roleMiddleware = (...allowedRoles: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message_ru: 'Требуется авторизация',
          message_en: 'Authorization required',
          message_uz: 'Avtorizatsiya talab qilinadi'
        }
      });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message_ru: 'Недостаточно прав',
          message_en: 'Insufficient permissions',
          message_uz: 'Ruxsat etarli emas'
        }
      });
    }

    next();
  };
};

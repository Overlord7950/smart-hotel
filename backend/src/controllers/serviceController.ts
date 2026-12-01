import { Request, Response } from 'express';
import { ServiceModel } from '../models/Service.js';

export class ServiceController {
  static async getAll(req: Request, res: Response) {
    try {
      const lang = (req.query.lang as string) || 'ru';

      const services = await ServiceModel.getAll(lang);

      return res.json({
        success: true,
        data: services,
        count: services.length
      });
    } catch (error) {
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

  static async getById(req: Request, res: Response) {
    try {
      const id = parseInt(req.params.id);
      const lang = (req.query.lang as string) || 'ru';

      const service = await ServiceModel.getById(id, lang);

      if (!service) {
        return res.status(404).json({
          success: false,
          error: {
            code: 'SERVICE_NOT_FOUND',
            message_ru: 'Услуга не найдена',
            message_en: 'Service not found',
            message_uz: 'Xizmat topilmadi'
          }
        });
      }

      return res.json({ success: true, data: service });
    } catch (error) {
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
}

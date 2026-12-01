import { Router } from 'express';
import { BookingController } from '../controllers/bookingController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/available', BookingController.getAvailableRooms);

router.post('/', authMiddleware, BookingController.create);

router.post('/walk-in', authMiddleware, roleMiddleware('admin', 'receptionist'), BookingController.walkIn);

router.get('/my', authMiddleware, BookingController.getUserBookings);

router.get('/:id', authMiddleware, BookingController.getById);

router.post('/:id/check-in', authMiddleware, roleMiddleware('admin', 'receptionist'), BookingController.checkIn);

router.post('/:id/checkout', authMiddleware, BookingController.checkout);

router.delete('/:id', authMiddleware, BookingController.cancel);

export default router;

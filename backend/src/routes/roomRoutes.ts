import { Router } from 'express';
import { RoomController } from '../controllers/roomController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

router.get('/', RoomController.getAll);

router.get('/type/:typeId', RoomController.getByType);

router.get('/:id/current-booking', authMiddleware, roleMiddleware('admin', 'receptionist'), RoomController.getCurrentBooking);

router.get('/:id', RoomController.getById);

router.put('/:id/status', authMiddleware, roleMiddleware('admin', 'receptionist'), RoomController.updateStatus);

export default router;

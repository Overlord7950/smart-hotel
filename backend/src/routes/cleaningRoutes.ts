import { Router } from 'express';
import { CleaningController } from '../controllers/cleaningController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();
const staff = roleMiddleware('admin', 'receptionist');

router.post('/', authMiddleware, CleaningController.requestByGuest);

router.get('/my', authMiddleware, CleaningController.listMine);

router.post('/:id/cancel', authMiddleware, CleaningController.cancelByGuest);

router.get('/', authMiddleware, staff, CleaningController.listForReception);

router.get('/room/:roomId', authMiddleware, staff, CleaningController.getForRoom);

router.put('/room/:roomId', authMiddleware, staff, CleaningController.scheduleForRoom);

router.patch('/:id/status', authMiddleware, staff, CleaningController.updateStatus);

export default router;

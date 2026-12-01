import { Router } from 'express';
import { AuthController } from '../controllers/authController.js';
import { AdminAuthController } from '../controllers/adminAuthController.js';
import { authMiddleware, roleMiddleware } from '../middleware/auth.js';

const router = Router();

router.post('/register', AuthController.register);
router.post('/login', AuthController.login);
router.post('/admin/login', AdminAuthController.login);
router.get('/admin/session', authMiddleware, roleMiddleware('admin', 'receptionist'), AdminAuthController.session);
router.put('/profile', authMiddleware, AuthController.updateProfile);
router.put('/change-password', authMiddleware, AuthController.changePassword);

export default router;

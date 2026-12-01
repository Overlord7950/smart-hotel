import { Router } from 'express';
import { ServiceController } from '../controllers/serviceController.js';

const router = Router();

router.get('/', ServiceController.getAll);

router.get('/:id', ServiceController.getById);

export default router;

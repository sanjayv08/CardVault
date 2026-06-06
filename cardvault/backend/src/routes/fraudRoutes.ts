import { Router } from 'express';
import { getAlerts, resolveAlert } from '../controllers/fraudController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);
router.use(authorize(Role.ADMIN, Role.ISSUER));

router.get('/alerts', getAlerts);
router.patch('/alerts/:id/resolve', resolveAlert);

export default router;

import { Router } from 'express';
import {
  getSettings,
  updateProfile,
  changePassword,
  updateFraudThreshold,
} from '../controllers/settingsController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validateRequest } from '../middlewares/validation.js';
import { updateSettingsSchema } from '../utils/validationSchemas.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getSettings);
router.patch('/profile', validateRequest(updateSettingsSchema), updateProfile);
router.patch('/change-password', changePassword);
router.put('/fraud-threshold', authorize(Role.ADMIN), updateFraudThreshold);

export default router;

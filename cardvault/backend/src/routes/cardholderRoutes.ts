import { Router } from 'express';
import {
  getCardholders,
  getCardholderById,
  createCardholder,
  updateCardholderKyc,
} from '../controllers/cardholderController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validateRequest } from '../middlewares/validation.js';
import {
  createCardholderSchema,
  updateKycSchema,
} from '../utils/validationSchemas.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', authorize(Role.ADMIN, Role.ISSUER), getCardholders);
router.post(
  '/',
  authorize(Role.ADMIN, Role.ISSUER),
  validateRequest(createCardholderSchema),
  createCardholder
);
router.get('/:id', getCardholderById);
router.patch(
  '/:id/kyc',
  authorize(Role.ADMIN),
  validateRequest(updateKycSchema),
  updateCardholderKyc
);

export default router;

import { Router } from 'express';
import {
  getCards,
  getCardById,
  issueCard,
  updateCardStatus,
  updateCardPin,
  generateVirtualCard,
} from '../controllers/cardController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validateRequest } from '../middlewares/validation.js';
import {
  issueCardSchema,
  updateCardStatusSchema,
  updateCardPinSchema,
  virtualCardSchema,
} from '../utils/validationSchemas.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getCards);
router.post(
  '/',
  authorize(Role.ADMIN, Role.ISSUER),
  validateRequest(issueCardSchema),
  issueCard
);
router.post(
  '/virtual',
  authorize(Role.CARDHOLDER),
  validateRequest(virtualCardSchema),
  generateVirtualCard
);
router.get('/:id', getCardById);
router.patch(
  '/:id/status',
  validateRequest(updateCardStatusSchema),
  updateCardStatus
);
router.patch(
  '/:id/pin',
  validateRequest(updateCardPinSchema),
  updateCardPin
);

export default router;

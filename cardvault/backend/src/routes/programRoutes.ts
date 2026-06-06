import { Router } from 'express';
import {
  getPrograms,
  getProgramById,
  createProgram,
} from '../controllers/programController.js';
import { authenticate, authorize } from '../middlewares/auth.js';
import { validateRequest } from '../middlewares/validation.js';
import { createProgramSchema } from '../utils/validationSchemas.js';
import { Role } from '@prisma/client';

const router = Router();

router.use(authenticate);

router.get('/', getPrograms);
router.post(
  '/',
  authorize(Role.ISSUER, Role.ADMIN),
  validateRequest(createProgramSchema),
  createProgram
);
router.get('/:id', getProgramById);

export default router;

import { Router } from 'express';
import {
  getTransactions,
  simulateTransaction,
  exportTransactions,
} from '../controllers/transactionController.js';
import { authenticate } from '../middlewares/auth.js';
import { validateRequest } from '../middlewares/validation.js';
import { simulateTransactionSchema } from '../utils/validationSchemas.js';

const router = Router();

// Public route to simulate external transaction/payment gateway charge
router.post('/simulate', validateRequest(simulateTransactionSchema), simulateTransaction);

// Authenticated routes
router.get('/', authenticate, getTransactions);
router.get('/export', authenticate, exportTransactions);

export default router;

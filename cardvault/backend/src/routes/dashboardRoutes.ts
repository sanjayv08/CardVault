import { Router } from 'express';
import { getStats, getChartData } from '../controllers/dashboardController.js';
import { authenticate } from '../middlewares/auth.js';

const router = Router();

router.use(authenticate);

router.get('/stats', getStats);
router.get('/chart', getChartData);

export default router;

import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity } from '../utils/helpers.js';

export const getAlerts = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const alerts = await prisma.fraudAlert.findMany({
      include: {
        card: {
          select: {
            maskedNumber: true,
            user: { select: { id: true, name: true, email: true } },
          },
        },
        transaction: {
          select: { amount: true, currency: true, merchant: true, category: true, status: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, alerts });
  } catch (error) {
    next(error);
  }
};

export const resolveAlert = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const alert = await prisma.fraudAlert.findUnique({ where: { id } });
    if (!alert) {
      throw new ApiError(404, 'Fraud alert not found.');
    }

    const updated = await prisma.fraudAlert.update({
      where: { id },
      data: { status: 'RESOLVED' },
    });

    await logActivity(user.id, 'RESOLVE_FRAUD_ALERT', `Resolved fraud alert ID: ${alert.id}`);

    return res.json({ success: true, message: 'Fraud alert marked as resolved.', alert: updated });
  } catch (error) {
    next(error);
  }
};

import { Response, NextFunction } from 'express';
import { prisma } from '../utils/prisma.js';
import { AuthRequest } from '../middlewares/auth.js';
import { ApiError } from '../middlewares/errorHandler.js';

export const getNotifications = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return res.json({ success: true, notifications });
  } catch (error) {
    next(error);
  }
};

export const markAsRead = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const user = req.user!;

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) {
      throw new ApiError(404, 'Notification not found.');
    }

    if (notification.userId !== user.id) {
      throw new ApiError(403, 'Forbidden. This notification does not belong to you.');
    }

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return res.json({ success: true, notification: updated });
  } catch (error) {
    next(error);
  }
};

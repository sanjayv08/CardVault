import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity, createNotification } from '../utils/helpers.js';

// Global memory-backed configuration
export let globalConfig = {
  fraudThreshold: 50000.0,
  emailNotifications: true,
};

export const getSettings = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const userDb = await prisma.user.findUnique({
      where: { id: user.id },
      select: { name: true, email: true, phone: true, address: true, role: true },
    });

    return res.json({
      success: true,
      profile: userDb,
      config: globalConfig,
    });
  } catch (error) {
    next(error);
  }
};

export const updateProfile = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const { name, phone, address, emailNotifications } = req.body;

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        name: name || undefined,
        phone: phone || undefined,
        address: address || undefined,
      },
    });

    if (emailNotifications !== undefined) {
      globalConfig.emailNotifications = emailNotifications;
    }

    await logActivity(user.id, 'UPDATE_PROFILE', 'User updated profile details');
    await createNotification(user.id, 'Your profile settings have been updated successfully.');

    return res.json({
      success: true,
      message: 'Profile updated successfully.',
      user: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        phone: updated.phone,
        address: updated.address,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const changePassword = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const user = req.user!;
    const { currentPassword, newPassword } = req.body;

    const userDb = await prisma.user.findUnique({ where: { id: user.id } });
    if (!userDb) {
      throw new ApiError(404, 'User not found.');
    }

    const isMatch = await bcrypt.compare(currentPassword, userDb.passwordHash);
    if (!isMatch) {
      throw new ApiError(400, 'Current password is incorrect.');
    }

    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    await logActivity(user.id, 'CHANGE_PASSWORD', 'User updated password');
    await createNotification(user.id, 'Your password was changed successfully.');

    return res.json({ success: true, message: 'Password changed successfully.' });
  } catch (error) {
    next(error);
  }
};

export const updateFraudThreshold = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { threshold } = req.body;
    const user = req.user!;

    if (user.role !== 'ADMIN') {
      throw new ApiError(403, 'Forbidden. Only administrators can update fraud settings.');
    }

    globalConfig.fraudThreshold = parseFloat(threshold);

    await logActivity(user.id, 'UPDATE_FRAUD_THRESHOLD', `Global fraud limit threshold set to ₹${threshold}`);
    
    // Broadcast notifications to all Issuers and Admins
    const staff = await prisma.user.findMany({
      where: {
        role: { in: ['ADMIN', 'ISSUER'] },
      },
    });

    for (const member of staff) {
      await createNotification(member.id, `System: Global transaction fraud alert threshold has been updated to ₹${threshold}.`);
    }

    return res.json({
      success: true,
      message: `Global fraud alert threshold updated to ₹${threshold}.`,
      config: globalConfig,
    });
  } catch (error) {
    next(error);
  }
};

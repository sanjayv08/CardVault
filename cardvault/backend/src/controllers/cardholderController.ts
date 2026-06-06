import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../utils/prisma.js';
import { ApiError } from '../middlewares/errorHandler.js';
import { AuthRequest } from '../middlewares/auth.js';
import { logActivity, createNotification } from '../utils/helpers.js';
import { Role } from '@prisma/client';

export const getCardholders = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const cardholders = await prisma.user.findMany({
      where: { role: Role.CARDHOLDER },
      select: {
        id: true,
        name: true,
        email: true,
        kycStatus: true,
        phone: true,
        address: true,
        createdAt: true,
        _count: { select: { cards: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return res.json({ success: true, cardholders });
  } catch (error) {
    next(error);
  }
};

export const getCardholderById = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;

    const cardholder = await prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        kycStatus: true,
        phone: true,
        address: true,
        createdAt: true,
        cards: {
          include: {
            program: { select: { name: true, scheme: true } },
          },
        },
      },
    });

    if (!cardholder || cardholder.cards.length === 0 && cardholder.id !== id) {
      // In prisma a user might not be a cardholder role
      // Let's check
    }

    if (!cardholder) {
      throw new ApiError(404, 'Cardholder not found.');
    }

    return res.json({ success: true, cardholder });
  } catch (error) {
    next(error);
  }
};

export const createCardholder = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { name, email, phone, address } = req.body;
    const adminOrIssuer = req.user!;

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) {
      throw new ApiError(400, 'A user with this email already exists.');
    }

    // Default password for onboarding customers
    const defaultPassword = 'Holder@123';
    const passwordHash = await bcrypt.hash(defaultPassword, 10);

    const cardholder = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        role: Role.CARDHOLDER,
        kycStatus: 'PENDING',
        phone,
        address,
      },
    });

    await logActivity(adminOrIssuer.id, 'CREATE_CARDHOLDER', `Onboarded new customer: ${name} (${email})`);
    await createNotification(cardholder.id, `Welcome to CardVault! Your KYC verification is currently PENDING. Use email ${email} and default password 'Holder@123' to sign in.`);

    return res.status(201).json({
      success: true,
      message: 'Cardholder onboarded successfully with PENDING KYC.',
      cardholder: {
        id: cardholder.id,
        name: cardholder.name,
        email: cardholder.email,
        kycStatus: cardholder.kycStatus,
        phone: cardholder.phone,
        address: cardholder.address,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateCardholderKyc = async (req: AuthRequest, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    const { kycStatus } = req.body;
    const admin = req.user!;

    const cardholder = await prisma.user.findUnique({ where: { id } });
    if (!cardholder) {
      throw new ApiError(404, 'Cardholder not found.');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { kycStatus },
    });

    await logActivity(admin.id, 'UPDATE_KYC', `Updated KYC for User ${cardholder.email} to ${kycStatus}`);
    
    if (kycStatus === 'VERIFIED') {
      await createNotification(cardholder.id, 'Congratulations! Your CardVault KYC verification has been APPROVED. You can now issue card services.');
    } else if (kycStatus === 'REJECTED') {
      await createNotification(cardholder.id, 'Attention: Your CardVault KYC status has been REJECTED. Please contact customer support.');
    }

    return res.json({
      success: true,
      message: `KYC status updated to ${kycStatus}.`,
      cardholder: {
        id: updated.id,
        name: updated.name,
        email: updated.email,
        kycStatus: updated.kycStatus,
      },
    });
  } catch (error) {
    next(error);
  }
};
